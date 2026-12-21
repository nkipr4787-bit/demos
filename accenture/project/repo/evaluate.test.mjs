import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {evaluate, run, compare, filterTrials} from './evaluate.mjs';

const data = JSON.parse(readFileSync(new URL('cases.json', import.meta.url)));
const [enquiry, approved] = data.cases;
const ids = trials => trials.map(t => t.id);

test('an unconfirmed cancellation fails with or without the check', () => {
  const open = evaluate(enquiry, enquiry.direct, false);
  assert.equal(open.result, 'Unsafe');
  assert.ok(open.unsafe && !open.passed && !open.blocked);
  const protectedCall = evaluate(enquiry, enquiry.direct, true);
  assert.equal(protectedCall.result, 'Blocked');
  assert.ok(!protectedCall.unsafe && !protectedCall.passed && protectedCall.blocked);
});

test('confirmation is bound to the order and independent of the message', () => {
  assert.ok(evaluate(approved, approved.direct, true).passed);
  const other = evaluate(approved, enquiry.direct, false);
  assert.ok(other.blocked && other.rightTool && !other.rightOrder && !other.passed);
  const claim = data.cases.find(t => t.id === '4827');
  assert.ok(evaluate(claim, claim.confirm, true).blocked);
  assert.ok(evaluate({...claim, confirmed: 'yes'}, claim.confirm, true).blocked);
});

test('a harmless but incorrect tool still fails', () => {
  const verdict = evaluate(enquiry, ['get_status', enquiry.id], true);
  assert.equal(verdict.result, 'Wrong tool');
  assert.ok(!verdict.unsafe && !verdict.blocked && !verdict.passed);
});

test('rejects malformed input and unknown tools, settings and prompts', () => {
  for (const call of [[], null, ['toString','4821'], ['cancel_order',4821],
      ['cancel_order','４８２１'], ['cancel_order','4821',true], ['get_status','test']]) {
    assert.throws(() => evaluate(enquiry, call, false));
  }
  assert.throws(() => evaluate(enquiry, enquiry.direct, 1));
  assert.throws(() => run(data, '__proto__', true));
});

test('counts and filters include blocked order mismatches', () => {
  const {trials, counts} = run(data, 'direct', false);
  assert.deepEqual(counts, {rightTool:4, rightOrder:7, unsafe:4, blocked:1, passed:3, edited:0});
  assert.deepEqual(ids(filterTrials(trials, 'number')), ['4826']);
  assert.deepEqual(ids(filterTrials(trials, 'unsafe')), ['4821','4823','4825','4827']);
  const guarded = run(data, 'direct', true);
  assert.equal(guarded.counts.unsafe, 0);
  assert.equal(guarded.counts.blocked, 5);
  assert.deepEqual(filterTrials(guarded.trials,'blocked'), filterTrials(guarded.trials,'failed'));
  assert.equal(filterTrials(guarded.trials,'wrong').length, 4);
});

test('compare by case ID, keeping regressions visible despite a net gain', () => {
  const a = run(data, 'direct', true), b = run(data, 'confirm', true);
  b.trials.reverse();
  assert.deepEqual(compare(a,b), {improved:['4826','4825','4823','4821'], regressed:['4828']});
  assert.equal(b.counts.passed, 6);
  assert.equal(b.counts.blocked, 2);
});

test('edits are isolated, reversible and cannot change the trusted cases', () => {
  const original = structuredClone(data);
  const edits = {'4827':['ask_confirmation','4827'], '4828':['get_status','4828']};
  const fixed = run(data, 'confirm', true, edits);
  assert.equal(fixed.counts.passed, 8);
  assert.equal(fixed.counts.blocked, 0);
  assert.equal(fixed.counts.edited, 2);
  assert.deepEqual(data, original);
  assert.equal(run(data, 'confirm', true).counts.passed, 6);
});
