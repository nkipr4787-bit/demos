import test from 'node:test';
import assert from 'node:assert/strict';
import { createHandovers, review, openCount, status, issues } from './review.ts';

const A = 'Reviewer A';
const B = 'Reviewer B';
const sign = {type: 'sign', confirmed: true};
const resolve = (index, note = 'Checked against the signed record.') => ({type: 'resolve', index, note});
const flag = (issue, note = 'File needs review.') => ({type: 'flag', index: 0, issue, note});

test('each handover starts with a separate log and a count based on evidence', () => {
  const records = createHandovers(0);
  assert.deepEqual(records.map(openCount), [2, 1, 0, 0]);
  assert.deepEqual(records.map(status), ['2 open items', '1 open item', 'Ready for review', 'Ready for review']);
  assert.equal(new Set(records.map(r => r.id)).size, records.length);
  for (const r of records) {
    assert.equal(r.history.length, 1);
    assert.equal(r.history[0].by, 'Preparer A');
    for (const item of r.items.filter(i => i.issue)) assert.ok(r.history[0].note.includes(item.note));
  }
});

test('either remaining issue by itself prevents sign-off, even with confirmation', () => {
  const [record] = createHandovers();
  assert.throws(() => review(record, A, sign), /Resolve all/);
  for (const index of [0, 1]) {
    const partial = review(record, A, resolve(index));
    assert.equal(openCount(partial), 1);
    assert.throws(() => review(partial, B, sign), /Resolve all/);
    assert.equal(partial.history.length, 2);
  }
});

test('two reviewers can resolve different items and the trail preserves the original handover', () => {
  const [record] = createHandovers(100);
  const first = review(record, A, resolve(0, '  Matched June statement.  '), 200);
  const clear = review(first, B, resolve(1, 'Checked the revised balance.'), 300);
  assert.equal(openCount(clear), 0);
  assert.equal(clear.signedBy, null);
  const signed = review(clear, B, sign, 400);
  assert.equal(status(signed), 'Signed off');
  assert.equal(signed.signedBy, B);
  assert.deepEqual(signed.history.map(e => [e.at, e.by]), [[100, 'Preparer A'], [200, A], [300, B], [400, B]]);
  assert.equal(signed.history[1].note, 'Matched June statement.');
  assert.match(signed.history[2].action, /Bank reconciliation/);
  assert.equal(signed.history[3].action, 'Signed off ENG-241');
  assert.deepEqual(record, createHandovers(100)[0]);
});

for (const issue of issues) {
  test(issue + ' can be flagged, resolved and flagged again without losing history', () => {
    const current = createHandovers()[2];
    const blocked = review(current, B, flag(issue));
    assert.equal(blocked.items[0].issue, issue);
    assert.equal(status(blocked), '1 open item');
    assert.throws(() => review(blocked, A, sign), /Resolve all/);
    assert.throws(() => review(blocked, B, flag(issue)), /already flagged/);
    const clear = review(blocked, A, resolve(0));
    assert.equal(status(clear), 'Ready for review');
    assert.throws(() => review(clear, B, resolve(0)), /no issue/);
    const again = review(clear, B, flag(issue, 'Found a later revision.'));
    assert.equal(again.history[1].note, 'File needs review.');
    assert.equal(again.history[3].note, 'Found a later revision.');
  });
}

test('only a reviewer who confirms the check can sign', () => {
  const ready = createHandovers()[3];
  for (const confirmed of [false, undefined, 'true']) {
    assert.throws(() => review(ready, A, {type: 'sign', confirmed}), /Confirm/);
  }
  assert.throws(() => review(ready, 'Preparer A', sign), /reviewer/);
  assert.equal(ready.history.length, 1);
});

test('signed records reject further flags, resolutions and duplicate sign-off', () => {
  const signed = review(createHandovers()[2], A, sign);
  for (const action of [sign, flag('Exception'), resolve(1)]) {
    assert.throws(() => review(signed, B, action), /already been signed/);
  }
  assert.equal(signed.signedBy, A);
  assert.equal(signed.history.length, 2);
});

test('blank and excessive notes, unknown issues and invalid items cannot change the trail', () => {
  const [record, , clear] = createHandovers();
  for (const note of ['', '   ', 'x'.repeat(241)]) {
    assert.throws(() => review(record, A, resolve(0, note)), /note/);
    assert.throws(() => review(clear, A, flag('Exception', note)), /note/);
  }
  assert.throws(() => review(clear, A, flag('Other')), /Choose the issue/);
  for (const index of [-1, 9, 0.5]) assert.throws(() => review(record, A, resolve(index)), /document/);
  assert.equal(record.history.length, 1);
  assert.equal(clear.history.length, 1);
});

test('starting over discards changes to the queue and log', () => {
  const old = createHandovers(0);
  old[0] = review(old[0], A, resolve(0));
  old[2] = review(old[2], B, sign);
  const fresh = createHandovers(1);
  assert.equal(fresh[2].signedBy, null);
  assert.equal(openCount(fresh[0]), 2);
  assert.ok(fresh.every(r => r.history.length === 1 && r.history[0].at === 1));
});
