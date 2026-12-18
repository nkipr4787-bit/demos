import test from 'node:test';
import assert from 'node:assert/strict';
import {cases, review} from './statements.mjs';

test('overlap counts once, preserves both references and requests only missing dates', () => {
  const result = review(cases[0]);
  assert.equal(result.covered, 17);
  assert.equal(result.total, 20);
  assert.deepEqual(result.segments.map(s => s.refs), ['S1', 'S1, S2', 'S2', '', 'S3']);
  assert.match(result.draft, /13.*15 Aug 2026/);
  assert.doesNotMatch(result.draft, /S1|10 Aug|20 Aug/);
});

test('unverified evidence holds a draft and an unrelated account cannot fill the gap', () => {
  const file = structuredClone(cases[1]);
  assert.equal(review(file).covered, 15);
  assert.equal(review(file).pending, true);
  assert.equal(review(file).draft, '');
  file.statements[1].state = 'exclude';
  assert.match(review(file).draft, /16.*31 Oct/);
  file.statements[1].state = 'confirmed';
  assert.equal(review(file).covered, 31);
  assert.equal(review(file).draft, '');
});

test('adjacent statements clip to requested dates, no repeat request', () => {
  const result = review(cases[2]);
  assert.equal(result.covered, 30);
  assert.equal(result.draft, '');
  assert.equal(result.pending, false);
});

test('only unresolved days block a draft', () => {
  const file = structuredClone(cases[0]);
  file.statements.push({...file.statements[0], id:'S9', state:'check'});
  assert.equal(review(file).draft, review(cases[0]).draft);
});

test('separate gaps, end points and leap day are inclusive', () => {
  const result = review({...cases[2], from:'2026-10-27', to:'2026-12-01'});
  assert.equal(result.covered, result.total - 2);
  assert.match(result.draft, /27 Oct 2026\n• 1 Dec 2026/);
  const leap = review({...cases[0], from:'2024-02-29', to:'2024-02-29'});
  assert.equal(leap.total, 1);
  assert.match(leap.draft, /29 Feb 2024/);
});

test('rejects reversed, impossible, empty or unbounded dates', () => {
  for (const from of ['2026-08-21', '2026-02-29', '', '2023-12-01']) {
    assert.throws(() => review({...cases[0], from}));
  }
});
