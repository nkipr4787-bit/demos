import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bookingService, sessions } from './bookings.mjs';

const request = { request: 'R1', child: '01', session: 'monPM' };

test('losing a reply and retrying returns the original booking and event', () => {
  const service = bookingService();
  const first = service.book(request);
  const retry = service.book({ ...request });
  assert.equal(first.outcome, 'created');
  assert.equal(retry.outcome, 'retry');
  assert.deepEqual(retry.booking, first.booking);
  assert.deepEqual(service.snapshot(), { attempts: 2, bookings: [first.booking], confirmations: [] });
});
test('different request references for the same place still yield one booking', () => {
  const service = bookingService();
  const first = service.book(request);
  const tap = { ...request, request: 'R2' };
  assert.equal(service.book(tap).outcome, 'existing');
  assert.equal(service.book(tap).booking, first.booking);
  assert.equal(service.snapshot().bookings.length, 1);
});
test('changing the details under a used reference leaves the original record intact', () => {
  const service = bookingService();
  service.book(request);
  const before = service.snapshot();
  for (const change of [{ child: '02' }, { session: 'tuePM' }]) {
    assert.throws(() => service.book({ ...request, ...change }), /different booking/);
  }
  assert.deepEqual(service.snapshot(), before);
});
test('replayed events issue only one confirmation per child and session, in any order', () => {
  const service = bookingService();
  let id = 0;
  for (const child of ['01', '02']) {
    for (const session of Object.keys(sessions)) {
      service.book({ request: 'R' + ++id, child, session });
    }
  }
  const records = service.snapshot().bookings;
  assert.equal(records.length, 6);
  for (const record of records.reverse()) assert.equal(service.deliver(record.event), true);
  for (const record of records) assert.equal(service.deliver(record.event), false);
  assert.deepEqual(service.snapshot().confirmations, records);
});
test('unknown events and invalid booking details have no side effects', () => {
  const service = bookingService();
  assert.throws(() => service.deliver('E1'), /Unknown/);
  for (const invalid of [{ child: '' }, { request: '' }, { session: 'toString' }]) {
    assert.throws(() => service.book({ ...request, ...invalid }), /Invalid/);
  }
  assert.deepEqual(service.snapshot(), { attempts: 0, bookings: [], confirmations: [] });
});
