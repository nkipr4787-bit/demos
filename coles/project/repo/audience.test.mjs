import test from 'node:test'
import assert from 'node:assert/strict'
import data from '../shoppers.json' with { type: 'json' }
import {
  readShoppers, initial, empty, estimate, explainZero, validate, publish
} from './audience.ts'

const records = readShoppers(data)
const draft = estimate(records, initial)
const row = { id: 'S01', state: 'VIC', optIn: true, purchases: [[0,'Coffee',500], [29,'Coffee',500]] }

test('the opening figures reconcile with the working records', () => {
  assert.deepEqual(draft.totals, {
    total: 360, local: 360, buyers: 251, matched: 144, eligible: 126, control: 13, reach: 113,
    priorBuyers: 104, priorCents: 426200, priorRate: 100 * 104 / 126, averageCents: 3383
  })
  assert.ok(validate(initial, draft.totals, []).every(c => !c.issue))
})

test('reach and control are disjoint, opted in and stable across input order', () => {
  const ids = new Set([...draft.comparison, ...draft.audience])
  assert.equal(ids.size, draft.totals.eligible)
  assert.equal(draft.comparison.length, 13)
  assert.equal(draft.audience.length, 113)
  for (const shopper of records) {
    if (!shopper.optIn) assert.ok(!ids.has(shopper.id))
  }
  assert.deepEqual(estimate(records.toReversed(), initial), draft)
})

test('category, state, frequency and consent all apply to the same shopper', () => {
  const shoppers = [
    row, { ...row, id:'S02', optIn:false }, { ...row, id:'S03', state:'NSW' },
    { ...row, id:'S04', purchases:[[0,'Pasta',200],[0,'Coffee',500]] },
    { ...row, id:'S05', purchases:[[0,'Cereal',200]] }
  ]
  const result = estimate(shoppers, { ...initial, state:'VIC' })
  assert.deepEqual(result.audience, ['S01'])
  const { local, buyers, matched, eligible } = result.totals
  assert.deepEqual([local, buyers, matched, eligible], [4,3,2,1])
})

test('the prior period starts exactly at the cutoff and includes zero spenders', () => {
  const other = { ...row, id:'S02', purchases:[
    ...row.purchases, [30,'Coffee',150], [59,'Coffee',200], [60,'Coffee',900], [36,'Pasta',100]
  ]}
  const { totals } = estimate([row, other], initial)
  assert.equal(totals.priorRate, 50)
  assert.equal(totals.averageCents, 175)
  const zero = estimate([row], initial).totals
  assert.equal(zero.priorRate, 0)
  assert.equal(zero.averageCents, 0)
})

test('a valid empty result has zero reach and no measurement denominator', () => {
  const result = estimate(records, empty)
  assert.equal(result.totals.reach, 0)
  assert.equal(result.totals.averageCents, null)
  assert.equal(result.totals.priorRate, null)
  assert.match(explainZero(result.totals), /minimum/)
  assert.throws(() => publish(empty, records, result, []))
})

test('an empty audience points to the first rule that removed everyone', () => {
  assert.match(explainZero(estimate([row], { ...initial, state:'ACT' }).totals), /state/)
  assert.match(explainZero(estimate([row], { ...initial, category:'Pasta' }).totals), /category/)
  assert.match(explainZero(estimate([{...row, optIn:false}], initial).totals), /opted in/)
})

test('empty feeds, repeated IDs, unknown states and malformed fields fail closed', () => {
  for (const data of [null, [], [row,row], [null], [{...row, state:'?'}],
    [{...row, optIn:'false'}], [{...row, purchases:[[0,'Coffee',-1]]}],
    [{...row, purchases:[[90,'Coffee',15]]}], [{...row, purchases:[[0,'Tea',15]]}]]) {
    assert.throws(() => readShoppers(data))
  }
})

test('publication requires a unique non-empty name and both size thresholds', () => {
  const ok = (rules, reach, control, names=[]) =>
    validate(rules, { ...draft.totals, reach, control }, names).every(c => !c.issue)
  assert.equal(ok(initial, 20, 5), true)
  assert.equal(ok(initial, 19, 6), false)
  assert.equal(ok(initial, 21, 4), false)
  assert.equal(ok({ ...initial, name:'  ' }, 20, 5), false)
  assert.equal(ok({ ...initial, name:' COFFEE buyers ' }, 20, 5, [initial.name]), false)
})

test('a four-person control group blocks publishing until the allocation changes', () => {
  const vic = { ...initial, state:'VIC' }
  const current = estimate(records, vic)
  assert.deepEqual([current.totals.reach, current.totals.control], [36,4])
  assert.throws(() => publish(vic, records, current, []))
  const updated = { ...vic, control:15 }
  const saved = publish(updated, records, estimate(records,updated), [])
  assert.deepEqual([saved.audience.length, saved.comparison.length], [34,6])
})

test('publication rejects missing checks, changed rules, stale membership and duplicate names', () => {
  assert.throws(() => publish(initial, records, null, []))
  assert.throws(() => publish({ ...initial, name:'Renamed' }, records, draft, []))
  assert.throws(() => publish(initial, records, { ...draft, audience:[] }, []))
  assert.throws(() => publish(initial, records, draft, [initial.name]))
  const snapshot = publish(initial, records, draft, [])
  assert.deepEqual(snapshot, draft)
  assert.notEqual(snapshot.rules, initial)
  assert.notEqual(snapshot.audience, draft.audience)
})
