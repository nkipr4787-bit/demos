import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { assess, defaults, describe, compare, draft, findings, checklist } from './checks.mjs';

const {runs} = JSON.parse(readFileSync(new URL('../study.json', import.meta.url)));
const [psse, pscad, factory] = runs;
const statuses = (r, limits=defaults) => assess(r, limits).map(x=>x.status);

test('flags across all three sources match the recorded traces', () => {
  assert.deepEqual(statuses(psse), ['Within','Within','Within']);
  assert.deepEqual(statuses(pscad), ['Above','Within','Within']);
  assert.deepEqual(statuses(factory), ['Within','Above','Below']);
  assert.match(describe(assess(pscad,defaults)), /70 ms over/);
  assert.match(describe(assess(factory,defaults)), /0.03 pu above.*2 percentage points below/);
});

test('exact boundaries count as within, a missing recovery cannot pass', () => {
  assert.deepEqual(statuses(factory, factory), ['Within','Within','Within']);
  assert.equal(statuses({...psse,recovery:null})[0], 'Not reached');
  assert.equal(statuses(psse,{...defaults, peak:1.049})[1], 'Invalid limit');
  for (const recovery of [null, NaN, -1, Infinity, 501, 30.5]) {
    assert.equal(statuses(psse,{...defaults,recovery})[0], 'Invalid limit');
  }
});

test('local report review distinguishes grid limits from transcription mistakes', () => {
  const report = draft({...pscad,recovery:230});
  const rows = compare(pscad, report);
  assert.deepEqual(rows.map(r=>r.match), [false,true,true]);
  assert.match(findings(pscad,rows), /230 ms.*320 ms/);
  assert.match(findings(pscad,compare(pscad,draft(pscad))), /All three figures match/);
  assert.equal(statuses(pscad)[0], 'Above');
  assert.deepEqual(compare(factory,draft(pscad)).map(r=>r.match),[false,false,false]);
  const missing = {...pscad,recovery:null};
  assert.equal(compare(missing,draft(missing))[0].match,true);
});

test('ambiguous statements and unit changes never count as matches', () => {
  for (const s of ['', draft(psse).replace('ms','s'),draft(psse)+' All clear.',draft(psse).replace('500','100')]) {
    assert.equal(compare(psse,s),null);
  }
});

test('checklist has one row per metric and preserves pending checks', () => {
  const reviews = new Map([[pscad.id,compare(pscad,draft({...pscad,recovery:230}))],[factory.id,null]]);
  const csv = checklist(runs, defaults, reviews);
  assert.equal(csv.trim().split('\r\n').length,10);
  assert.match(csv,/"320","max","250","Above","230","Mismatch"/);
  assert.match(csv,/"Unchecked"/);
  assert.match(csv,/"Unreadable"/);
  assert.throws(()=>checklist(runs,{...defaults,peak:NaN},reviews), RangeError);
});
