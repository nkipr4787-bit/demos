import test from 'node:test';
import assert from 'node:assert/strict';
import {spaces, interval, reserve, openCase, repair, verify, summary} from './bookings.mjs';

const original={code:'R04',start:600,end:630,key:'M-104'};
const passed = s => verify(s).map(check=>check.pass);

test('a repeated request returns the original booking only for the same payload',()=>{
  const rows=[];
  const first=reserve(rows,original,'BK-104');
  assert.equal(first.status,201);
  assert.deepEqual(reserve(rows,original,'BK-105'),{row:first.row,status:200});
  assert.equal(reserve(rows,{...original,code:'R08'},'BK-106').status,409);
  assert.deepEqual(rows,[first.row]);
});

test('partial overlaps and enclosures clash, adjacent slots and other spaces do not',()=>{
  for (const [start,end,code,status] of [
    [595,601,'R04',409],[629,640,'R04',409],[600,630,'R04',409],
    [610,620,'R04',409],[580,680,'R04',409],[600,630,'R08',201],
    [580,600,'R04',201],[630,660,'R04',201],[610,610,'R04',400],
    [604,603,'R04',400],[-20,100,'R04',400],[1300,1500,'R04',400]
  ]){
    const rows=[{...original,id:'BK-104'}];
    assert.equal(reserve(rows,{start,end,code,key:'P-104'},'BK-105').status,status);
    assert.equal(rows.length,status===201?2:1);
  }
});

test('acknowledgement is accepted up to and including the deadline',()=>{
  for (const delay of [20,480,499,500,501,520,2000]){
    const s=openCase(spaces[0],'delay',delay);
    assert.deepEqual(passed(s),[true,delay<=500,delay<=500]);
    assert.equal(s.delivery.ms,delay);
    assert.equal(s.events.find(e=>e.service==='Panel').ms,delay);
  }
});

for(const space of spaces){
  test(space.name+' rejects a competing panel write and refreshes from the original row',()=>{
    const s=openCase(space,'conflict');
    assert.equal(s.events.at(-1).action,'409 Conflict');
    assert.ok(s.events.at(-1).detail.includes(s.rejected));
    assert.deepEqual(passed(s),[true,false,false]);
    assert.match(summary(s).note,/second request/);
    repair(s);
    assert.equal(s.checks,null);
    assert.equal(s.rejected,null);
    assert.deepEqual(s.panel,s.mobile);
    assert.ok(s.events.some(e=>e.detail.startsWith('GET /bookings/')));
    assert.deepEqual(passed(s),[true,true,true]);
    assert.match(summary(s).note,/only one reservation/);
  });
  test(space.name+' replay reuses the same delivery and leaves one confirmed reservation',()=>{
    const s=openCase(space,'delay');
    const {event,booking}=s.delivery;
    assert.match(summary(s).note,/panel is behind/);
    assert.equal(s.panel,null);
    assert.deepEqual(passed(s),[true,false,false]);
    repair(s);
    assert.equal(s.delivery.event,event);
    assert.equal(s.panel.id,booking);
    assert.equal(s.delivery.attempts,2);
    assert.match(summary(s).note,/I’m checking/);
    const count=s.events.length;
    repair(s);
    assert.equal(s.events.length,count);
    assert.equal(s.rows.length,1);
    assert.deepEqual(passed(s),[true,true,true]);
    assert.equal(summary(s).title,'Booking verified');
    assert.ok(summary(s).note.includes(space.name));
    assert.ok(s.events.find(e=>e.service==='Node.js').detail.includes(interval(space)));
  });
}
test('verification reads records independently and catches later drift',()=>{
  const s=openCase(spaces[0]);
  assert.deepEqual(passed(s),[true,true,true]);
  s.rows.push({...s.rows[0],id:'BK-900'});
  assert.deepEqual(passed(s),[false,true,true]);
  assert.match(summary(s).note,/still checking/);
  s.rows.pop();
  s.panel.end+=5;
  assert.deepEqual(passed(s),[true,false,true]);
  s.delivery.booking='BK-900';
  assert.deepEqual(passed(s),[true,false,false]);
  s.rows.length=0;
  assert.deepEqual(passed(s),[false,false,false]);
});

test('independent sessions for the same room share no writes',()=>{
  const s=openCase(spaces[0],'conflict');
  const other=openCase(spaces[0],'delay');
  repair(s);
  assert.equal(other.panel,null);
  assert.equal(other.delivery.attempts,1);
});
