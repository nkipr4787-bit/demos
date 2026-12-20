import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {checkOrders, matches, metrics, changeApi, repair, incidents, csv} from './monitor.mjs';

const orders = JSON.parse(readFileSync(new URL('../orders.json',import.meta.url)));
const start = checkOrders(orders);
const select = key => start.filter(row => matches(row,key)).map(row => row.id);

test('checks have separate denominators and report all stages affected by a failed request', () => {
  assert.deepEqual(metrics(start), [[8,10],[7,10],[6,8],[7,10]]);
  assert.deepEqual(select('gtm'), ['1051','1054']);
  assert.deepEqual(select('ga4'), ['1050','1051','1055']);
  assert.deepEqual(select('api'), ['1048','1051']);
  assert.deepEqual(select('bq'), ['1051','1053','1057']);
  assert.deepEqual(select('ok'), ['1049','1052','1056']);
  for (const r of start) assert.equal(r.ga4_check === 'matched',r.checks.ga4);
});

test('ID mismatch, paired sends and a cross-window collision are distinct', () => {
  assert.equal(start[0].finding, 'Split event ID');
  const fixed = changeApi(orders[0], ' P-1048 ');
  assert.equal(checkOrders([fixed])[0].ok, true);
  const collision = checkOrders([changeApi(fixed, 'P-1056'), ...orders.slice(1)]);
  assert.equal(collision[0].other, '1056');
  assert.equal(collision[8].other, '1048');
  assert.equal(collision[8].finding, 'ID reused');
  assert.equal(metrics(collision)[2][0], 5);
  assert.equal(orders[0].api,'R-1048');
});

test('invalid IDs, withheld advertising and undelivered orders cannot trigger a send', () => {
  for (const input of [' ', '=SUM(B1)', '<b>', 'a'.repeat(25)]) {
    assert.throws(() => changeApi(orders[0],input));
  }
  for (const i of [1,3,7]) assert.throws(() => changeApi(orders[i], 'P-999'));
  assert.deepEqual(select('consent'), ['1049','1055']);
  assert.equal(repair(orders[7]).api,null);
  const lost = {...orders[3],ads:0};
  assert.equal(repair(lost).api,null);
  assert.equal(checkOrders([repair(lost)])[0].ok,true);
});

test('repairs are local and repeatable with no extra requests or warehouse rows', () => {
  const repaired = orders.map(repair);
  assert.deepEqual(repaired.map(repair), repaired);
  assert.deepEqual(metrics(checkOrders(repaired)), [[10,10],[10,10],[8,8],[10,10]]);
  assert.deepEqual(metrics(start), [[8,10],[7,10],[6,8],[7,10]]);
  assert.equal(repaired[2].ga4_cents,8950);
  assert.equal(repaired[7].ga4_cents,9900);
  assert.equal(repaired[6].server,'P-1054');
  assert.equal(repaired[5].bq,1);
  assert.equal(repaired[9].bq,1);
});

test('one failed request has one incident, retained after recovery', () => {
  const log = incidents(orders, start);
  assert.deepEqual(log.map(r => r.id),['1051','1053','1057']);
  assert.ok(log.every(r => r.open));
  const current = checkOrders(orders.map(repair));
  assert.ok(incidents(orders, current).every(r => !r.open));
  assert.equal(incidents(orders,current.filter(r => r.time.startsWith('10'))).length,2);
});

test('export includes current IDs, raw cents in dollars and the applicable window', () => {
  const output = csv(start.slice(0,5)).trim().split('\r\n');
  assert.equal(output.length,6);
  assert.match(output[1],/"R-1048".*"Split event ID"/);
  assert.match(output[2],/"Withheld","",""/);
  assert.match(output[3],/"89.50","2","179.00"/);
  assert.doesNotMatch(csv(checkOrders(orders.map(repair))),/R-1048/);
});
