import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCents, createFlow, checks } from './payments.mjs';

test('whole cents only, with lower and upper limits', () => {
  for (const [input, expected] of [['0.01', 1], ['1.1', 110], [' 9999.99 ', 999999]]) {
    assert.equal(parseCents(input), expected);
  }
  for (const value of ['', '0', '0.00', '10000', '1.001', '-10', '1e2', 'NaN', 'Infinity', '2,50']) {
    assert.equal(parseCents(value), null);
  }
});

test('invalid submissions never reserve a key', () => {
  const f = createFlow();
  for (const id of [' ', '-2', '1234567890123', 'a b', 'a<3']) {
    assert.equal(f.submit(id, '20').field, 'payment');
  }
  assert.equal(f.submit('A', '0').field, 'amount');
  assert.deepEqual(f.payments(), []);
  assert.equal(f.submit('A', '0.10').api, 201);
});

test('API retries use the same payment, event and ledger entry', () => {
  const f = createFlow();
  const original = f.submit(' pay-1 ', '48', 'after');
  const duplicate = f.submit('PAY-1', '48.00', 'before');
  assert.equal(original.outcome, 'lost');
  assert.equal(duplicate.api, 200);
  assert.equal(duplicate.entry, original.entry);
  assert.equal(duplicate.eventId, original.eventId);
  assert.equal(f.retry('PAY-1').added, 0);
  assert.deepEqual(f.totals(), { queued: 0, entries: 1, duplicates: 2, total: 4800 });
});

test('reusing a key with a different amount cannot change a pending or posted charge', () => {
  const f = createFlow();
  const start = f.submit('P1', '0.11', 'before');
  assert.equal(f.submit('P1', '20').api, 409);
  assert.equal(f.payments()[0], start);
  assert.equal(f.totals().queued, 1);
  assert.equal(f.retry('P1').added, 11);
  assert.equal(f.submit('P1', '0.12').api, 409);
  assert.equal(f.totals().total, 11);
});

test('two stalled deliveries converge on one posting despite a later lost response', () => {
  const f = createFlow();
  const first = f.submit('P1', '42', 'before');
  assert.equal(f.submit('P1', '42', 'before').eventId, first.eventId);
  assert.deepEqual(f.totals(), { queued: 1, entries: 0, duplicates: 0, total: 0 });
  assert.equal(f.submit('P1', '42', 'after').outcome, 'lost');
  assert.equal(f.retry('P1').outcome, 'duplicate');
  assert.deepEqual(f.totals(), { queued: 0, entries: 1, duplicates: 1, total: 4200 });
});

test('out-of-order delivery, repeated consumer calls and independent payment IDs', () => {
  const f = createFlow();
  const first = f.submit('P1', '12.12', 'before');
  const second = f.submit('P2', '12.12');
  assert.notEqual(first.eventId, second.eventId);
  assert.equal(f.replay('P2').api, null);
  assert.equal(f.totals().queued, 1);
  const posted = f.replay('P1');
  assert.notEqual(posted.entry, second.entry);
  assert.equal(posted.eventId, first.eventId);
  for (let i = 0; i < 100; i++) assert.equal(f.replay('P1').added, 0);
  assert.deepEqual(f.totals(), { queued: 0, entries: 2, duplicates: 101, total: 2424 });
  assert.throws(() => f.replay('UNKNOWN'), /Unknown payment/);
  assert.throws(() => f.retry('UNKNOWN'), /Unknown payment/);
});

test('release checks cover independent flows without touching the active ledger', () => {
  const f = createFlow();
  f.submit('P-1', '29', 'before');
  for (const check of checks) assert.equal(check.run(createFlow()), true, check.title);
  assert.deepEqual(f.totals(), { queued: 1, entries: 0, duplicates: 0, total: 0 });
});
