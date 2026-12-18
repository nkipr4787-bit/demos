import test from 'node:test';
import assert from 'node:assert/strict';
import {start, execute, nextAction, restoreAccess, totals, time} from './collection.mjs';

test('a quiet source has a current reply, a timeout keeps the old time', () => {
  const run = start('timeout');
  assert.deepEqual(totals(run), {waiting:1, newAlerts:2, skipped:0});
  assert.equal(run.sources[0].lastReply, 540);
  assert.equal(run.sources[1].lastReply, 480);
  assert.equal(nextAction(run.sources[1]), 'Retry');
  execute(run, 'B', 'timeout');
  assert.equal(run.sources[1].lastReply, 480);
  execute(run, 'B', 'empty');
  assert.equal(run.sources[1].lastReply, 542);
  assert.equal(totals(run).waiting, 0);
});

test('deduplicates across sources and when a successful job is replayed', () => {
  const run = start('timeout');
  execute(run, 'B', 'records');
  assert.deepEqual(run.log.at(-1).added, ['R13']);
  assert.deepEqual(run.log.at(-1).skipped, ['R12']);
  execute(run, 'B', 'timeout');
  assert.equal(run.log.at(-1).action, 'Replay');
  assert.deepEqual(run.log.at(-1).skipped, ['R12','R13']);
  assert.deepEqual(totals(run), {waiting:0, newAlerts:3, skipped:3});
});

test('missed jobs can be started and earlier alerts stay excluded', () => {
  const run = start('missed');
  assert.equal(nextAction(run.sources[0]), 'Start');
  execute(run, 'A', 'records');
  assert.deepEqual(run.log.at(-1).skipped, ['R10']);
  assert.deepEqual(run.log.at(-1).added, ['R11']);
});

test('access failure blocks execution until restored, restoration is logged', () => {
  const run = start('denied');
  assert.throws(() => execute(run, 'B', 'records'), /access/);
  assert.equal(run.log.length, 3);
  restoreAccess(run, 'B');
  assert.equal(run.log.at(-1).action, 'Read access restored');
  assert.equal(totals(run).waiting, 2);
  assert.throws(() => restoreAccess(run, 'B'));
  execute(run, 'B', 'records');
  assert.equal(totals(run).waiting, 1);
});

test('starting a new run clears local changes and quiet is a success', () => {
  const run = start('timeout');
  execute(run, 'B', 'records');
  assert.equal(start('timeout').seen.has('R13'), false);
  assert.deepEqual(totals(start('quiet')), {waiting:0, newAlerts:0, skipped:0});
});

test('bad inputs leave the log and clock unchanged', () => {
  const run = start('timeout');
  assert.throws(() => start('other'));
  assert.throws(() => execute(run, 'Z', 'records'));
  assert.throws(() => execute(run, 'B', 'unknown'));
  assert.equal(run.log.length, 3);
  assert.equal(time(run.minute), '09:00');
  assert.equal(time(1441), '+1d 00:01');
});
