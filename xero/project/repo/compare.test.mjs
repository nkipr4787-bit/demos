import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compare, replies } from './compare.mjs';

const limits = { maxMs: 700, budgetCents: 300 };
test('a matching score can hide a missed duplicate', () => {
  const run = compare(replies.B, limits);
  assert.equal(run.before.correct, 5);
  assert.equal(run.after.correct, 5);
  assert.equal(run.pass, false);
  assert.match(run.reasons[0], /B03/);
  assert.deepEqual(run.rows.filter(r => r.changed).map(r => r.id), ['B02', 'B03']);
  assert.equal(run.after.audPerThousand, 1.5);
});
test('exact budget and time boundaries pass', () => {
  const run = compare(replies.C, { maxMs: 640, budgetCents: 250 });
  assert.equal(run.pass, true);
  assert.deepEqual(run.after, { correct: 6, slowest: 640, audPerThousand: 2.5 });
});
test('latency and fractional cost overruns are both reported', () => {
  const run = compare(replies.C.replace('2300', '2301'), { maxMs: 639, budgetCents: 250 });
  assert.equal(run.reasons.length, 2);
  assert.equal(run.pass, false);
});
test('join by ID even when replies arrive in reverse order', () => {
  const run = compare(replies.C.split('\n').reverse().join('\r\n'), limits);
  assert.equal(run.after.correct, 6);
  assert.equal(run.rows[0].candidate.ms, 350);
});
test('extra false alarms also prevent a release', () => {
  const run = compare(replies.A.replace('B04,draft', 'B04,flag'), limits);
  assert.match(run.reasons[0], /Fewer/);
});
test('reject incomplete, repeated, unknown or malformed replies', () => {
  for (const change of [['B01','B02'], ['B01','Q01'], ['flag','pay'], ['350','-1'],
    ['350','1e2'], ['350',''], ['2300','3.2'], ['B01,flag,350,2300\n','']]) {
    assert.throws(() => compare(replies.C.replace(...change), limits));
  }
  assert.throws(() => compare(replies.C, { ...limits, maxMs: NaN }));
});
