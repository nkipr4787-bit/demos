import assert from 'node:assert/strict'
import {test} from 'node:test'
import {cents,money,extract,decide,suite,compare} from './harness.mjs'

const rule={limit:20000,inclusive:false}
test('decimal amounts never round to the nearest dollar',()=>{
  for(const n of [1,29,100,19999,20000,20001,99999999]) assert.equal(cents(money(n).slice(1)),n)
  assert.equal(cents('20.5'),2050)
  for (const invalid of ['','4.099','-1.00','12e1','NaN','1.','Infinity']) assert.equal(cents(invalid),null)
})
test('a cent changes who should review the message',()=>{
  const [at,over,below]=suite(rule).map(t=>compare(t,rule))
  assert.equal(at.v2.actual.policy,'R1')
  assert.equal(below.v2.actual.policy,'R1')
  assert.equal(over.v1.actual.policy,'R1')
  assert.equal(over.v1.pass,false)
  assert.equal(over.v2.actual.policy,'R2')
  assert.equal(over.v2.pass,true)
})
test('custom thresholds regenerate independent expectations including equality',()=>{
  for (const limit of [2,12345,20000,99999999]) for(const inclusive of [true,false]){
    const r={limit,inclusive}
    const tests=suite(r).map(t=>compare(t,r))
    assert.equal(tests[0].v2.actual.policy,inclusive?'R2':'R1')
    assert.equal(tests[1].v2.actual.amount_cents,limit+1)
    assert.ok(tests.every(t=>t.v2.pass))
  }
})
test('V2 asks for clarification on ambiguous or invalid amounts',()=>{
  for (const value of ['$1 or $2','-$10','$0.00','$29.123','USD $250','$140 to 230','AUD 0','', '$25k']){
    const fields=extract('Please refund '+value,'v2')
    assert.equal(fields.amount_cents,null,value)
    assert.equal(decide(fields,rule),'R3')
  }
  assert.equal(extract('Please refund AUD 19.29.','v2').amount_cents,1929)
  assert.equal(extract('Please refund AUD $1,000.23.','v2').amount_cents,100023)
  assert.equal(extract('Please refund $50 and $-90.','v2').amount_cents,null)
})
test('a changed extraction fails even if the reviewer stays the same',()=>{
  const test={message:'Refund $4.76',amount:476,route:'R1'}
  const {v1,v2}=compare(test,rule)
  assert.equal(v1.actual.policy,v2.actual.policy)
  assert.ok(!v1.pass && v2.pass)
  assert.equal(compare({...test,route:'R2'},rule).v2.pass,false)
})
