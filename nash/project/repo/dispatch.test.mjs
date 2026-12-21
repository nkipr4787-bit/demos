import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createBoard, advance, current, feed, filterOrders, pending, reconcile, replay} from './dispatch.mjs'

test('carrier and store filters intersect',()=>{
  const b=createBoard()
  assert.deepEqual(filterOrders(b,'','mismatch').map(o=>o.id),[4821,4823,4827])
  assert.deepEqual(filterOrders(b,'01','Awaiting pickup').map(o=>o.id),[4821])
  assert.equal(filterOrders(b,'02','mismatch').length,0)
  assert.equal(filterOrders(b,'','matched').length,5)
})
test('replaying the same event twice advances the store only once',()=>{
  const o=createBoard().orders[0]
  const payload=structuredClone(o.events[1].body)
  replay(o,1)
  assert.equal(pending(o),0)
  assert.match(replay(o,1),/Already applied/)
  replay(o,0)
  assert.equal(o.ack,1)
  assert.deepEqual(o.events[1].body,payload)
  assert.deepEqual(o.events[1].attempts,[503,200,200])
})
test('reconciliation fills the sequence gap without reapplying accepted scans',()=>{
  const o=createBoard().orders[2]
  assert.match(replay(o,2),/Sequence gap/)
  assert.equal(o.ack,0)
  reconcile(o)
  reconcile(o)
  assert.deepEqual(o.events.map(e=>e.attempts),[[200],[503,200],[409,409,200]])
  assert.equal(o.ack,2)
  assert.throws(()=>replay(o,3))
  o.events[2].body.order_id=99
  assert.throws(()=>replay(o,2))
})
test('a shift ends with unique IDs and can be fully reconciled',()=>{
  const b=createBoard()
  for (let i=0;i<feed.length;i++) {
    const {order,event,status}=advance(b)
    assert.equal(status===200,pending(order)===0)
    assert.equal(event.body.sequence,current(order))
    assert.ok(current(order)<=3)
  }
  assert.equal(advance(b),null)
  const ids=b.orders.flatMap(o=>o.events.map(e=>e.body.event_id))
  assert.equal(new Set(ids).size,ids.length)
  b.orders.forEach(reconcile)
  assert.ok(b.orders.every(o=>o.ack===3))
  assert.equal(createBoard().orders[0].ack,0)
})
