import {test} from 'node:test';
import assert from 'node:assert/strict';
import {start, assess, queue, decide, repliesCSV, auditCSV, workDay} from './library.mjs';

const initial = start();
const row = (state,id) => queue(state).find(r => r.id === id);
const approval = (state,id) => {
  const {owner,version,proposed} = row(state,id).entry;
  return {owner,version,text:proposed,confirmed:true,due:'2027-03-21'};
};
const review = approval(initial,'Q01');

test('classifies questions by source, scope, revision and due date', () => {
  assert.deepEqual(queue(initial).map(q => q.finding),
    ['Policy changed','Ready','Review due','Internal only','Policy changed','Ready','No source','Ready']);
  const current = row(initial,'Q02').entry;
  assert.equal(assess({...current,owner:''}).canReview,false);
  assert.equal(assess({...current,proposed:'Changed wording'}).status,'review');
  assert.equal(assess({...current,shareable:false}).canReview,false);
  assert.equal(assess({...current,evidence:''}).status,'review');
});

test('assigning either question routes the shared answer and preserves history', () => {
  const routed = decide(initial,'Q05','assign');
  assert.equal(row(routed,'Q01').status,'assigned');
  assert.equal(routed.log.at(-1).ids,'Q01, Q05');
  assert.equal(routed.log.at(-1).approvedVersion,2);
  assert.throws(() => decide(routed,'Q01','assign'));
  const recalled = decide(routed,'Q01','recall');
  assert.equal(row(recalled,'Q05').status,'review');
  assert.equal(recalled.log.length,initial.log.length+2);
  assert.equal(row(initial,'Q05').status,'review');
});

test('ownership, exact wording, current version and confirmation are required', () => {
  for (const invalid of [{owner:'Other'},{version:2},{confirmed:false},{text:'Another answer'}]) {
    assert.throws(() => decide(initial,'Q01','approve',{...review,...invalid}),/Check the current/);
  }
  assert.throws(() => decide(initial,'Q99','assign'),/Choose/);
});

test('blocks expired or malformed review dates and permits the next day', () => {
  for (const due of [workDay,'2026-12-20','2027-02-29','2026-13-01','22/12/2026','',undefined]) {
    assert.throws(() => decide(initial,'Q01','approve',{...review,due}),/date/);
  }
  const state = decide(initial,'Q03','approve',{...approval(initial,'Q03'),due:'2026-12-22'});
  assert.equal(row(state,'Q03').status,'ready');
});

test('owner approval replaces both old answers, withdrawal removes both', () => {
  const routed = decide(initial,'Q01','assign');
  const state = decide(routed,'Q05','approve',review);
  assert.equal(queue(state).filter(r=>r.status==='ready').length,5);
  assert.equal(repliesCSV(state).match(/every quarter/g).length,2);
  assert.doesNotMatch(repliesCSV(state),/once a year|policy|owner/i);
  assert.match(auditCSV(state),/"Q01, Q05","Owner approved","Identity team","Access policy v3","3","2027-03-21"/);
  assert.throws(() => decide(state,'Q01','approve',review));
  const after = decide(state,'Q01','withdraw');
  assert.equal(repliesCSV(after),repliesCSV(initial));
  assert.equal(row(after,'Q05').finding,'Unapproved');
  assert.match(auditCSV(after),/Approval withdrawn/);
  assert.deepEqual(start(),initial);
});

test('restricted and missing sources stay blocked even when assigned', () => {
  for (const id of ['Q04','Q07']) {
    const routed = decide(initial,id,'assign');
    for (const state of [initial,routed]) {
      assert.throws(() => decide(state,id,'approve',approval(state,id)),/unavailable/);
      assert.doesNotMatch(repliesCSV(state),/Q0[13457]|internal reviewers/);
    }
  }
});

test('exports only ready answers and supports an empty queue of approvals', () => {
  let state = initial;
  assert.equal(repliesCSV(state).trim().split('\r\n').length,4);
  for (const id of ['Q02','Q06','Q08']) state=decide(state,id,'withdraw');
  assert.equal(repliesCSV(state),'"ID","Question","Answer"\r\n');
  assert.equal(auditCSV(state).trim().split('\r\n').length,11);
});
