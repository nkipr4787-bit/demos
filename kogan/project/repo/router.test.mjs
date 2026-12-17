import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluate, record} from './router.mjs';

const base = {task:'returns', data:'public', minimum:4, requests:25000, input:800, output:120};
const run = changes => evaluate({...base,...changes});

test('compares actual replies against expected actions for each task', () => {
  assert.deepEqual(run({}).rows.map(m => m.passes), [3,4,5]);
  assert.deepEqual(run({task:'guides'}).rows.map(m => m.passes), [4,5,4]);
});
test('uses the cheapest passing route and respects a stricter target', () => {
  assert.equal(run({}).choice.id,'B2');
  assert.equal(run({minimum:5}).choice.id,'C3');
  assert.equal(run({task:'guides'}).choice.id,'A1');
});
test('order access overrides price', () => {
  const result = run({data:'orders',minimum:3});
  assert.equal(result.choice.id,'C3');
  assert.equal(result.rows[0].reason,'No access');
});
test('counts both input and output and scales with volume', () => {
  assert.equal(run({}).choice.cost,1780000000);
  assert.equal(run({requests:50000}).choice.cost,3560000000);
});
test('rejects invalid workloads and unexpected policy keys', () => {
  for (const change of [{requests:0},{minimum:0},{minimum:6},{input:1.1},{output:NaN},{input:100001},{data:'unknown'},{task:'constructor'}])
    assert.throws(() => run(change));
});
test('audit preserves route, settings, time and exclusions after edits', () => {
  const config = {...base};
  const entry = record(config,new Date(0));
  config.minimum = 5;
  assert.equal(entry.settings.minimum,4);
  assert.equal(entry.model,'B2');
  assert.equal(entry.time,'1970-01-01T00:00:00.000Z');
  assert.equal(entry.rows[0].reason,'Below target');
});
test('records a hold if the only passing provider lacks access', () => {
  const decision = record({...base,task:'guides',minimum:5,data:'orders'});
  assert.equal(decision.model,null);
  assert.deepEqual(decision.rows.map(r => r.reason),['No access','No access','Below target']);
});
