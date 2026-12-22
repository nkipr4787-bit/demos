import { test } from 'node:test';
import assert from 'node:assert/strict';
import { accept, activate, matches, newTrial, scoreText } from '../src/lib/match.ts';
import { fixtures } from '../src/lib/fixtures.ts';

function event(id, sequence) {
  const entries = fixtures[id];
  return { id, sequence, ...entries[sequence - 1], final: sequence === entries.length };
}

function play(id) {
  let state = null;
  return fixtures[id].map((_, i) => (state = accept(event(id, i + 1), id, state)));
}

test('missing scores stay blank and confirmed zeros remain visible', () => {
  const [opening, level, firstGoal, delayed] = play('101');
  assert.equal(scoreText(opening), 'Waiting');
  assert.equal(scoreText(level), '0–0');
  assert.equal(level.goal, null);
  assert.equal(scoreText(firstGoal), '1–0');
  assert.equal(scoreText(delayed), '1–0');
  assert.equal(delayed.confirmed.minute, 22);
  assert.equal(delayed.goal, null);
});

test('both matches finish and every change is attributed to the right side', () => {
  assert.deepEqual(Object.keys(fixtures), matches.map(m => m.id));
  const first = play('101');
  const second = play('102');
  assert.deepEqual(first.map(m => m.goal), [null, null, 'home', null, 'away', 'home', null]);
  assert.deepEqual(second.map(m => m.goal), [null, 'away', null, 'home', null]);
  assert.equal(scoreText(first.at(-1)), '2–1');
  assert.equal(scoreText(second.at(-1)), '1–1');
  for (const game of [first, second]) {
    const last = game.at(-1);
    assert.equal(last.data.final, true);
    assert.throws(() => accept({ ...last.data, sequence: game.length + 1 }, last.data.id, last));
  }
});

test('out-of-order, repeated or unrelated records cannot replace a score', () => {
  const before = play('101')[2];
  for (const invalid of [
    event('101', 2), event('101', 3), event('101', 5), event('102', 4),
    { ...event('101', 4), minute: 5 }
  ]) assert.throws(() => accept(invalid, '101', before));
  assert.equal(scoreText(before), '1–0');
});

test('partial scores, malformed statistics and bad percentages are rejected', () => {
  const good = event('101', 1);
  for (const update of [
    { score: [0, null] }, { score: [0] }, { score: ['0', 0] }, { score: [0, -1] },
    { score: [0.4, 1] }, { score: undefined }, { chances: [3, 4, 91] },
    { onTarget: [3, 2] }, { possession: [35, 45] }, { final: true }, { minute: -1 }
  ]) assert.throws(() => accept({ ...good, ...update }, '101', null));
  assert.throws(() => accept(null, '101', null));
});

test('a correction cannot trigger a fresh goal', () => {
  const before = play('101')[2];
  const corrected = accept({ ...event('101', 4), score: [0, 0] }, '101', before);
  assert.equal(corrected.goal, null);
  assert.equal(scoreText(corrected), '0–0');
});

test('A counts only confirmed requests, B enables alerts in one action', () => {
  const pending = activate('A', newTrial());
  assert.deepEqual(pending, { stage: 'confirm', starts: 1, completions: 0 });
  const active = activate('A', pending);
  assert.deepEqual(active, { stage: 'on', starts: 1, completions: 1 });
  assert.deepEqual(activate('B', newTrial()), active);
  assert.deepEqual(activate('A', active), { stage: 'off', starts: 1, completions: 1 });
  const retry = activate('A', { ...pending, stage: 'off' });
  assert.deepEqual(retry, { stage: 'confirm', starts: 2, completions: 0 });
});
