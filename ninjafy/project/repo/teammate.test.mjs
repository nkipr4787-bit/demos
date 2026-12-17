import {test} from 'node:test';
import assert from 'node:assert/strict';
import {onboard} from './teammate.mjs';

const start = settings => onboard({outcome:'post',files:'read',ledger:'write',...settings});

test('separates differences, matching totals and missing evidence', () => {
  const run = start();
  assert.deepEqual(run.tickets().map(t => t.issue),['difference','approval','missing']);
  assert.equal(run.posted().size,0);
});
test('requires specific approval and permits a single local posting', () => {
  const run = start();
  run.resolve('INV-042','approve');
  assert.equal(run.posted().get('INV-042'),31560);
  assert.throws(() => run.resolve('INV-042','approve'));
});
test('mismatched and incomplete invoices can only go to Finance', () => {
  const run = start();
  for (const id of ['INV-041','INV-043']) {
    assert.throws(() => run.resolve(id,'approve'));
    run.resolve(id,'assign');
    assert.equal(run.tickets().find(t => t.id===id).status,'finance');
  }
  assert.equal(run.posted().size,0);
});
test('a read-only ledger prevents approval and requests an administrator', () => {
  const run = start({ledger:'read'});
  assert.throws(() => run.resolve('INV-042','approve'));
  run.resolve('INV-042','assign');
  assert.equal(run.tickets()[1].status,'admin');
});
test('a disconnected tool hides all amounts', () => {
  for (const setup of [{ledger:'off'},{files:'off'}]) {
    const run = start(setup);
    assert.ok(run.tickets().every(t => t.issue==='access' && !('entered' in t) && !('supplier' in t)));
    assert.throws(() => run.resolve('INV-042','approve'));
  }
});
test('comparison ends without a write even if a write scope exists', () => {
  const run = start({outcome:'compare'});
  assert.equal(run.tickets()[1].status,'checked');
  assert.throws(() => run.resolve('INV-042','approve'));
});
test('rejects forged decisions, unknown scopes and edits to snapshots', () => {
  const run = start();
  run.tickets()[0].issue = 'approval';
  assert.throws(() => run.resolve('INV-041','approve'));
  assert.throws(() => run.resolve('INV-042','post'));
  assert.throws(() => run.resolve('INV-000','assign'));
  assert.throws(() => start({files:'write'}));
});
