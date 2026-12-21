import test from 'node:test';
import assert from 'node:assert/strict';
import {createLedger, cents, wattHours} from './ledger.js';

const reading = {meter:'731', end:'08:00', wh:wattHours('1.2')};

test('a new delivery ID and repeated replays leave the charge unchanged', () => {
  const ledger = createLedger();
  const first = ledger.submit(reading);
  const retry = ledger.submit({...reading, wh:wattHours('1.200')});
  assert.equal(first.after, 36);
  assert.equal(retry.outcome, 'Duplicate');
  assert.equal(retry.original, first.id);
  const replay = ledger.replay(retry.id);
  assert.equal(replay.source, retry.id);
  assert.equal(replay.before, replay.after);
  assert.deepEqual(ledger.totals('731'), {wh:1200, cost:36, duplicates:2, active:0});
});
test('out-of-order intervals and separate meters bill independently', () => {
  const ledger = createLedger();
  ledger.submit({...reading, end:'08:30'});
  ledger.submit(reading);
  ledger.submit({...reading, meter:'842'});
  assert.equal(ledger.totals('731').cost,72);
  assert.equal(ledger.totals('842').cost,36);
});
test('conflicts share an alert across retries and an investigation never rebills', () => {
  const ledger = createLedger();
  const first = ledger.submit(reading);
  const held = ledger.submit({...reading, wh:1800});
  const retry = ledger.replay(held.id);
  assert.equal(ledger.openAlert('731'),held.id);
  assert.equal(ledger.totals('731').active,1);
  assert.equal(ledger.inspect(retry.id).original.id,first.id);
  ledger.review(retry.id);
  assert.equal(ledger.inspect(held.id).alert.state,'Acknowledged');
  ledger.review(held.id);
  assert.equal(ledger.inspect(retry.id).alert.state,'Resolved');
  ledger.replay(held.id);
  assert.throws(() => ledger.review(held.id));
  assert.equal(ledger.openAlert('731'),undefined);
  assert.equal(ledger.totals('731').cost,36);
});
test('integer units handle zero, half cents and malformed readings', () => {
  const ledger = createLedger();
  assert.equal(cents(wattHours('0.05')),2);
  assert.equal(cents(wattHours('0.049')),1);
  assert.equal(ledger.submit({...reading, wh:0}).after,0);
  for (const value of ['-1', '1.2345', 'NaN', '', '4e2']) assert.throws(() => wattHours(value));
  for (const input of [{wh:-1},{wh:0.1},{end:'07:15'},{meter:'0'}]) {
    assert.throws(() => ledger.submit({...reading,...input}));
  }
  assert.equal(ledger.history('731').length,1);
});
