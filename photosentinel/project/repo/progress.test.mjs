import { test } from 'node:test';
import assert from 'node:assert/strict';
import { captures, classify, review, finding, saveNote, acknowledge } from './progress.mjs';

test('calendar and targets keep the two endpoints independent of the local time zone', () => {
  assert.equal(captures.length, 13);
  assert.match(captures[4].date, /1 Oct 2026/);
  assert.equal(captures[4].target, 2);
  assert.equal(captures[8].target, 4);
  assert.equal(captures.at(-1).target, 6);
});
test('reference matching uses pixel distances and abstains on an unfamiliar view', () => {
  const refs = [{ grid: [88, 114], floors: 2 }, { grid: [28, 36], floors: 3 }];
  assert.equal(classify([29, 43], refs), 3);
  assert.equal(classify([82, 117], refs), 2);
  assert.equal(classify([235, 228], refs), null);
});
test('an unchanged wing below plan gets a finding', () => {
  const [west, east] = review(4, 8, [2, 2], [4, 2]);
  assert.equal(west.status, 'On plan');
  assert.equal(east.status, 'Review');
  assert.match(finding(east), /East wing still shows 2 floors. The plan calls for 4/);
});
test('no flag when the schedule calls for the same number of floors', () => {
  assert.ok(review(3, 4, [2, 2], [2, 2]).every(x => x.status === 'On plan'));
});
test('movement can still be below plan and the wing can catch up', () => {
  assert.equal(review(4, 9, [2, 2], [5, 3])[1].status, 'Review');
  assert.equal(review(9, 12, [5, 3], [6, 6])[1].status, 'On plan');
});
test('missing and regressing readings need review before comparison', () => {
  assert.ok(review(4, 8, [2, 2], [1, null]).every(x => x.status === 'Check view'));
});
test('reject missing dates, reversed dates and blank notes', () => {
  assert.throws(() => review(5, 3, [], []), RangeError);
  assert.throws(() => saveNote('x', 1, 1, 'new'), RangeError);
  assert.throws(() => saveNote('x', -1, 4, 'new'), RangeError);
  assert.throws(() => saveNote('x', 0, 12, '   '), /Enter/);
});
test('retry only acknowledges the original batch and preserves both date links', () => {
  const notes = [saveNote('a', 4, 8, '  Check east.  '), saveNote('b', 7, 11, 'Crane moved.')];
  const sent = acknowledge(notes, ['a', 'a']);
  assert.deepEqual(sent[0], { id:'a', start:4, end:8, text:'Check east.', synced:true });
  assert.equal(sent[1].synced, false);
  assert.equal(notes[0].synced, false);
  assert.deepEqual(acknowledge(sent, ['a']), sent);
  assert.deepEqual(acknowledge(sent, ['unknown']), sent);
});
