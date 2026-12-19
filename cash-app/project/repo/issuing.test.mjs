import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Issuing, cents, opening, validKey } from './issuing.mjs'

const tap = { amount: 2400, key: 'tap-001' }

function reconciles(a) {
  assert.equal(a.available + a.held + a.settled, opening)
  assert.ok(Math.min(a.available, a.held, a.settled) >= 0)
  assert.equal(a.ledger.at(-1).available, a.available)
  if (!a.queued) assert.equal(a.reportedHeld, a.held)
}

test('amount and key validation rejects invalid requests before reserving a key', async () => {
  for (const invalid of ['0', '0.00', '-24', '24.005', '5e2', '2.', '1000000', '', '1,20']) {
    assert.equal(cents(invalid), null)
  }
  assert.equal(cents('0.01'), 1)
  assert.equal(cents('0.29'), 29)
  assert.equal(cents('24.5'), 2450)
  assert.equal(cents('999999.99'), 99999999)
  const a = new Issuing()
  for (const key of ['', ' ', 'bad key', 'a'.repeat(25), 'a/b']) {
    assert.equal(validKey(key), false)
    await assert.rejects(a.request({ ...tap, key }), RangeError)
  }
  for (const amount of [0, NaN, 0.5, -10, 100000000]) {
    await assert.rejects(a.request({ ...tap, amount }), RangeError)
  }
  assert.equal(a.requests.length, 0)
  assert.equal(a.nextKey(), tap.key)
})

test('in-flight retries join a single authorisation and emit one hold', async () => {
  const a = new Issuing()
  const pending = Array.from({ length: 50 }, () => a.request(tap))
  assert.equal(a.requests.length, 50)
  assert.equal(a.held, 0)
  const results = await Promise.all(pending)
  assert.equal(new Set(results.map(row => row.decision)).size, 1)
  assert.equal(results.filter(row => row.replay).length, 49)
  assert.equal(a.held, 2400)
  assert.equal(a.available, 7600)
  assert.equal(a.ledger.length, 2)
  assert.equal(a.events.filter(e => e.kind === 'Hold').length, 1)
  reconciles(a)
})

test('a lost reply leaves a durable decision for the session', async () => {
  const a = new Issuing()
  const lost = await a.request({ ...tap, drop: true })
  const retry = await a.request(tap)
  assert.ok(lost.drop && !retry.drop)
  assert.equal(lost.decision, retry.decision)
  assert.equal(a.held, 2400)
  assert.equal(a.ledger.length, 2)
  reconciles(a)
})

test('changed amounts conflict during and after the original request', async () => {
  const a = new Issuing()
  const changed = { ...tap, amount: tap.amount + 1 }
  const [first, conflict] = await Promise.all([a.request(tap), a.request(changed)])
  assert.equal(first.result, 'Approved')
  assert.equal(conflict.result, 'Key conflict')
  assert.equal(conflict.original, 2400)
  assert.equal((await a.request(changed)).result, 'Key conflict')
  assert.equal((await a.request(tap)).decision, first.decision)
  assert.equal(a.events.length, 3)
  reconciles(a)
})

test('two distinct purchases cannot race past the available balance', async () => {
  const a = new Issuing()
  const second = { key: a.nextKey(tap.key), amount: 7601 }
  const [ok, declined] = await Promise.all([a.request(tap), a.request(second)])
  assert.equal(ok.result, 'Approved')
  assert.equal(declined.result, 'Insufficient funds')
  assert.notEqual(ok.decision, declined.decision)
  a.finish(ok.decision, 'Release')
  assert.equal((await a.request(second)).result, 'Insufficient funds')
  assert.equal((await a.request({ amount: opening, key: a.nextKey() })).result, 'Approved')
  assert.equal(a.available, 0)
  reconciles(a)
})

test('settlement and release are mutually exclusive and cannot be repeated', async () => {
  const a = new Issuing()
  const [one, two] = await Promise.all([a.request(tap), a.request({ ...tap, key: 'tap-002' })])
  assert.equal(a.held, 4800)
  assert.equal(a.finish(one.decision, 'Settle'), true)
  assert.equal(a.available, 5200)
  assert.equal(a.finish(one.decision, 'Release'), false)
  assert.equal(a.finish(two.decision, 'Release'), true)
  assert.equal(a.finish(two.decision, 'Release'), false)
  assert.equal(a.finish(two.decision, 'Settle'), false)
  assert.equal((await a.request(tap)).replay, true)
  assert.equal((await a.request({ ...tap, key: 'tap-002' })).replay, true)
  assert.deepEqual([a.available, a.held, a.settled], [7600, 0, 2400])
  reconciles(a)
})

test('keys are scoped to the card and existing holds survive replacement and locking', async () => {
  const a = new Issuing()
  const first = await a.request(tap)
  a.changeCard()
  assert.equal((await a.request({ ...tap, key: 'locked' })).result, 'Card locked')
  assert.equal((await a.request(tap)).decision, first.decision)
  a.changeCard()
  assert.equal(a.state, 'Active')
  a.issue()
  assert.equal((await a.request({ ...tap, key: 'early' })).result, 'Card inactive')
  a.changeCard()
  const next = await a.request(tap)
  assert.equal(next.result, 'Approved')
  assert.notEqual(next.decision, first.decision)
  assert.equal(a.held, 4800)
  a.finish(first.decision, 'Release')
  assert.equal(a.events.at(-1).card, 1)
  assert.equal(a.held, 2400)
  reconciles(a)
})

test('queued events reconcile in order and replay has no second effect', async () => {
  const a = new Issuing()
  a.toggleDelivery()
  const first = await a.request(tap)
  await a.request({ key: 'next', amount: 1 })
  a.finish(first.decision, 'Settle')
  assert.equal(a.queued, 3)
  assert.equal(a.held, 1)
  assert.equal(a.reportedHeld, 0)
  a.toggleDelivery()
  assert.equal(a.queued, 0)
  a.replayLast()
  a.replayLast()
  assert.equal(a.events.at(-1).deliveries, 3)
  assert.equal(a.processed.size, a.events.length)
  assert.equal(a.ledger.length, 4)
  reconciles(a)
})
