import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import initSqlJs from './vendor/sql-wasm.js';
import { createApi, csv, conditions, fields, requestFor } from './refunds.mjs';
import { runTests } from './checks.mjs';

const SQL = await initSqlJs();
const schema = readFileSync(new URL('schema.sql', import.meta.url), 'utf8');
const boundary = { order_id: 1042, days: 30, completed: 8, certificate: false };
function setup(t) {
  const api = createApi(SQL, schema);
  t.after(() => api.close());
  const send = body => api.handle(requestFor('refund-checks', body));
  const list = async (query = '') => (await api.handle(requestFor('refund-checks' + query))).json();
  return { ...api, send, list };
}

test('four purchases include an order at the boundary', async t => {
  const { handle } = setup(t);
  const orders = await (await handle(requestFor('purchases'))).json();
  assert.equal(orders.length, 4);
  assert.deepEqual(fields(orders[0]), boundary);
});

test('day 30 and exactly 80% are within the limit', async t => {
  const { send, list } = setup(t);
  const result = await send(boundary);
  assert.equal(result.status, 201);
  const saved = await result.json();
  assert.equal(saved.outcome, 'within');
  assert.equal(saved.total, 10);
  assert.equal(new Date(saved.checked_at).toISOString(), saved.checked_at);
  assert.deepEqual(await list(), [saved]);
});

test('one extra lesson changes the decision and keeps the earlier row', async t => {
  const { send, list } = setup(t);
  await send(boundary);
  await send({ ...boundary, completed: 9 });
  assert.deepEqual((await list()).map(r => [r.id, r.completed, r.outcome]),
    [[2, 9, 'outside'], [1, 8, 'within']]);
});

test('each exclusion works independently and all failures can be shown together', async t => {
  const { send } = setup(t);
  for (const change of [{ days: 31 }, { certificate: true }, { completed: 9 }]) {
    assert.equal((await (await send({ ...boundary, ...change })).json()).outcome, 'outside');
  }
  const result = await send({ ...boundary, days: 31, certificate: true, completed: 10 });
  assert.deepEqual(conditions(await result.json()).map(r => r.pass), [false, false, false]);
});

test('completion uses exact counts even where the percentage rounds to 80', () => {
  for (const completed of [7999, 8000, 8001]) {
    const checks = conditions({ ...boundary, completed, total: 10000 });
    assert.equal(checks[1].pass, completed <= 8000);
  }
});

test('invalid input, missing orders and client-supplied totals never change the log', async t => {
  const { send, list } = setup(t);
  const invalid = [{ completed: -1 }, { completed: 2.5 }, { completed: 11 }, { days: -1 },
    { days: 1.5 }, { days: '8' }, { days: 36501 }, { days: null }, { certificate: 'false' },
    { certificate: undefined }, { total: 99 }, { outcome: 'within' }, { order_id: '1042' }];
  for (const change of invalid) {
    assert.equal((await send({ ...boundary, ...change })).status, 422);
  }
  assert.equal((await send(null)).status, 422);
  assert.equal((await send({ ...boundary, order_id: 9999 })).status, 404);
  assert.deepEqual(await list(), []);
});

test('rejects bad JSON, unexpected content, unknown routes and methods', async t => {
  const { handle, list } = setup(t);
  const url = requestFor('refund-checks').url;
  assert.equal((await handle(new Request(url, { method: 'POST', body: '{',
    headers: { 'Content-Type': 'application/json' } }))).status, 400);
  assert.equal((await handle(new Request(url, { method: 'POST', body: 'plain' }))).status, 415);
  assert.equal((await handle(new Request(url, { method: 'DELETE' }))).status, 405);
  assert.equal((await handle(requestFor('unknown'))).status, 404);
  assert.equal((await handle(requestFor('refund-checks?outcome=unknown'))).status, 400);
  assert.deepEqual(await list(), []);
});

test('filter and CSV include only matching rows in reverse insertion order', async t => {
  const { send, list } = setup(t);
  await send(boundary);
  await send({ ...boundary, days: 32 });
  await send({ ...boundary, certificate: true });
  const rows = await list('?outcome=outside');
  assert.deepEqual(rows.map(r => r.id), [3, 2]);
  const lines = csv(rows).trim().split('\r\n');
  assert.equal(lines.length, 3);
  assert.match(lines[1], /^3,1042,30,8,10,true,outside,/);
  assert.match(lines[2], /^2,1042,32,8,10,false,outside,/);
  assert.equal((await list('?outcome=within')).length, 1);
});

test('interactive suite checks real responses in its own database', async t => {
  const { send, list } = setup(t);
  await send(boundary);
  const before = await list();
  const results = await runTests(SQL, schema);
  assert.equal(results.length, 8);
  assert.deepEqual(results.filter(r => !r.pass), []);
  assert.deepEqual(await list(), before);
});

test('the same handler accepts an HTTP POST and serves the saved row over HTTP', async t => {
  const { handle } = setup(t);
  const server = createServer(async (req, res) => {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const result = await handle(new Request(new URL(req.url, 'http://localhost'), {
      method: req.method, headers: req.headers, body: chunks.length ? Buffer.concat(chunks) : undefined
    }));
    res.writeHead(result.status, Object.fromEntries(result.headers));
    res.end(await result.text());
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const url = 'http://127.0.0.1:' + server.address().port + '/api/refund-checks';
  const response = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(boundary) });
  assert.equal(response.status, 201);
  const data = await response.json();
  assert.equal(data.outcome, 'within');
  assert.deepEqual(await (await fetch(url)).json(), [data]);
});
