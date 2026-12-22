import test from 'node:test';
import assert from 'node:assert/strict';
import { arrange, blocks, checkPage, contrast, renderBlocks, templates } from './builder.mjs';

const build = overrides => renderBlocks({
  items: templates.monthly, variant: 'A', data: 'zero', open: false, ...overrides
});

test('each template renders a heading and a named action and contains unique blocks', () => {
  for (const items of Object.values(templates)) {
    assert.equal(new Set(items).size, items.length);
    assert.ok(items.every(key => Object.hasOwn(blocks, key)));
    assert.match(build({ items }), /^<h3>Your contributions<\/h3>/);
    assert.match(build({ items }), /View history/);
  }
});

test('add, remove and reorder without modifying a template or wrapping at the ends', () => {
  const initial = templates.monthly;
  const next = arrange(initial, 'remove', 'total');
  const moved = arrange(next, 'up', 'history');
  assert.deepEqual(moved, ['title', 'history', 'split']);
  assert.deepEqual(arrange(moved, 'down', 'history'), next);
  assert.deepEqual(arrange(next, 'add', 'chart'), [...next, 'chart']);
  assert.deepEqual(initial, ['title', 'total', 'split', 'history']);
  for (const [action, key] of [['up', 'title'], ['down', 'history'], ['up', 'chart'],
    ['add', 'history'], ['add', 'unknown'], ['remove', 'help']]) {
    assert.deepEqual(arrange(initial, action, key), initial);
  }
  assert.equal(build({items: []}), '');
});

test('a loaded zero survives formatting and a paid month sums both sources', () => {
  assert.equal(build().match(/\$0/g).length, 3);
  const paid = build({ data: 'paid' });
  assert.match(paid, /<strong>\$360<\/strong>/);
  assert.match(paid, /Employer<\/dt><dd>\$320/);
  assert.match(paid, /Personal<\/dt><dd>\$40/);
});

test('a failed summary renders one recovery action without any fabricated amount', () => {
  for (const items of [...Object.values(templates), Object.keys(blocks), ['split'], ['chart']]) {
    const error = build({items, data: 'error'});
    assert.equal(error.match(/Try again/g).length, 1);
    assert.doesNotMatch(error, /\$/);
    assert.match(error, /couldn’t load/);
  }
  assert.doesNotMatch(build({ data: 'zero' }), /Try again/);
});

test('both variants open the same earlier contributions and differ only in button text', () => {
  const a = build({open: true});
  const b = build({variant: 'B', open: true});
  assert.equal(a.replace('View history', 'View contribution history'), b);
  assert.match(b, /aria-expanded="true"/);
  assert.match(a, /Oct 2026<\/dt><dd>\$320/);
  assert.doesNotMatch(build(), /Oct 2026/);
});

test('the annual chart includes the selected month and preserves earlier totals', () => {
  const items = templates.annual;
  const year = build({items});
  assert.equal(year.match(/<tr>/g).length, 12);
  assert.match(year, /Nov<\/th>.*width:0%.*\$0/);
  assert.match(build({items,data: 'paid'}), /Nov<\/th>.*width:90%.*\$360/);
  assert.match(year, /Oct<\/th>.*width:80%.*\$320/);
});

test('contrast uses relative luminance for opaque sRGB colours', () => {
  assert.equal(contrast([0,0,0], [255,255,255]), 21);
  assert.equal(contrast([40,50,60], [40,50,60]), 1);
  assert.equal(contrast([255,255,255], [41,79,237]).toFixed(2), '6.11');
});

test('check thresholds are inclusive and failures are independent', () => {
  const values = {heading: true, ratio: 4.5, buttons: [{named: true, width: 44, height: 44}],
    bytes: 2048, elements: 60, time: 16};
  const scores = changes => Object.values(checkPage({...values,...changes})).map(rows => rows.map(row => row[1]));
  const pass = [true,true,true];
  assert.deepEqual(scores(), [pass,pass]);
  assert.deepEqual(scores({ heading: false, ratio: 4.49 }), [[false,false,true],pass]);
  for (const button of [{named: false}, {width: 43}, {height: 43}]) {
    assert.deepEqual(scores({buttons:[{...values.buttons[0], ...button}]}), [[true,true,false],pass]);
  }
  assert.deepEqual(scores({bytes: 2049, elements: 61, time: 16.1}), [pass,[false,false,false]]);
});
