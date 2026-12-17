import {test} from 'node:test';
import assert from 'node:assert/strict';
import {startRoll} from './roll.mjs';

test('only unexplained absences enter the queue', () => {
  const roll = startRoll();
  assert.deepEqual(roll.queue(),['S-102']);
  const rows = roll.rows();
  rows[0].mark = 'absent';
  rows[1].mark = 'explained';
  roll.save(rows);
  assert.deepEqual(roll.queue(),['S-101']);
});
test('saving a late correction clears the draft and records the change', () => {
  const roll = startRoll();
  const rows = roll.rows();
  Object.assign(rows[1],{mark:'late',time:'09:14'});
  assert.equal(roll.save(rows,new Date(0)),1);
  assert.deepEqual(roll.queue(),[]);
  assert.deepEqual(roll.log(),[{at:'1970-01-01T00:00:00.000Z',id:'S-102',before:'absent',previousTime:'',mark:'late',time:'09:14'}]);
});
test('arrival times must fall within the morning session', () => {
  for (const time of ['','09:00','08:59','12:00','10:96','9:12','noon']) {
    const roll = startRoll();
    const rows = roll.rows();
    Object.assign(rows[0],{mark:'late',time});
    assert.throws(() => roll.save(rows),/arrival/);
  }
});
test('accepts both valid edge minutes', () => {
  const roll = startRoll();
  const rows = roll.rows();
  for (const time of ['09:01','11:59']) {
    Object.assign(rows[0],{mark:'late',time});
    assert.equal(roll.save(rows),1);
  }
  assert.equal(roll.log()[0].previousTime,'09:01');
});
test('invalid partial edits leave the original queue and history intact', () => {
  const roll = startRoll();
  for (const edit of [{mark:'unknown'},{time:'09:15'},{id:'other'},{id:'S-102'}]) {
    const rows = roll.rows();
    rows[1].mark = 'present';
    Object.assign(rows[3],edit);
    assert.throws(() => roll.save(rows));
    assert.deepEqual(roll.queue(),['S-102']);
    assert.deepEqual(roll.log(),[]);
  }
  assert.throws(() => roll.save(roll.rows().slice(1)));
});
test('reordering and repeat saves cannot duplicate messages or history', () => {
  const roll = startRoll();
  const rows = roll.rows().reverse();
  rows[0].mark = 'absent';
  roll.save(rows);
  assert.equal(roll.save(rows),0);
  rows[0].mark = 'present';
  assert.deepEqual(roll.queue(),['S-104','S-102']);
  assert.equal(roll.log().length,1);
});
