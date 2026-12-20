import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {analyse, money, variance, summaryCSV} from './monitor.mjs';

const [stores, venues, group] = JSON.parse(readFileSync(new URL('../runs.json', import.meta.url)));
const decisions = r => r.metrics.map(m => m.state);
const checkStates = r => r.checks.map(c => c.state);

test('equal daily totals cannot hide offsetting store errors', () => {
  const r = analyse(stores);
  assert.equal(r.pos, 1248000);
  assert.equal(r.loaded, r.pos);
  assert.deepEqual(r.locations.map(l => l.difference), [0, 86000, 0, -86000]);
  assert.deepEqual(checkStates(r), ['Failed', 'Failed', 'Passed']);
  assert.deepEqual(decisions(r), ['Hold', 'Hold', 'Hold']);
  assert.match(r.alert, /2047 loaded twice at Store 02/);
  assert.match(r.alert, /Store 04 is missing/);
});

test('reloading a store replaces its partition without mutating original invoices', () => {
  const reload = new Set(['Store 02']);
  assert.equal(analyse(stores, reload).loaded, 1162000);
  assert.equal(analyse(stores, reload).ready, false);
  const other = analyse(stores, new Set(['Store 04']));
  assert.deepEqual(decisions(other), ['Hold', 'Hold', 'Ready']);
  assert.equal(other.loaded, 1334000);
  reload.add('Store 04');
  const fixed = analyse(stores, reload);
  assert.equal(fixed.ready, true);
  assert.deepEqual(fixed.metrics.map(m => m.value), ['$12,480', 11, 4]);
  assert.equal(analyse(stores).ready, false);
});

test('wrong venue key blocks only the dimensional measure', () => {
  const report = analyse(venues);
  assert.equal(report.loaded, 266000);
  assert.deepEqual(decisions(report), ['Ready', 'Ready', 'Hold']);
  assert.deepEqual(report.checks[2].failures, ['Venue 02']);
  assert.equal(analyse(venues, new Set(['Venue 02'])).ready, true);
});

test('skipping any required check never clears publication', () => {
  assert.equal(analyse(group).ready, true);
  for (const id of ['key', 'coverage', 'invoice']) {
    const r = analyse(group, new Set(), new Set([id]));
    assert.equal(r.ready, false);
    assert.ok(checkStates(r).includes('Skipped'));
    assert.match(r.alert, /skipped/);
  }
  const r = analyse(stores, new Set(), new Set(['coverage', 'invoice']));
  assert.deepEqual(decisions(r), ['Hold', 'Hold', 'Hold']);
  assert.ok(!r.alert.includes('2047'));
});

test('partial loss, wrong cents and a missing key fail independently', () => {
  const run = structuredClone(group);
  const [a, b] = run.locations[0].invoices;
  a.copies = a.loadedCents = 0;
  a.loadedKey = null;
  b.loadedCents += 1;
  b.loadedKey = null;
  assert.deepEqual(checkStates(analyse(run)), ['Failed', 'Failed', 'Failed']);
});

test('zero amounts are not absent invoices and cents are retained', () => {
  const run = structuredClone(group);
  const zero = run.locations[0].invoices[0];
  zero.cents = zero.loadedCents = 0;
  assert.equal(analyse(run).ready, true);
  assert.equal(money(69050), '$690.50');
  assert.equal(variance(-1), '−$0.01');
});

test('export includes each location, selections, controls and measure outcomes', () => {
  const csv = summaryCSV([analyse(stores, new Set(['Store 02'])), analyse(venues), analyse(group)]);
  assert.equal(csv.trim().split('\r\n').length, 13);
  assert.match(csv, /"Store 02","3240.00","3240.00","0.00","Yes"/);
  assert.match(csv, /"Store 04","860.00","0.00","-860.00","No"/);
  assert.match(csv, /"Venue 02".+"Ready","Ready","Hold","Hold"/);
  assert.match(csv, /"Store 05".+"Ready","Ready","Ready","Ready"/);
});
