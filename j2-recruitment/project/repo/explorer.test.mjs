import {test} from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {cents, createLimits, queries, request} from './explorer.mjs'
import {drafts, runChecks} from './review.mjs'

const admin = {role: 'Administrator', customer: 'A'}
const reviewer = {...admin, role: 'Reviewer'}
const other = {...admin, customer: 'B'}
const input = {customer: 'A', operation: 'check', value: '200.01'}
const change = {customer: 'A', operation: 'change', value: '250.00'}
const read = {customer: 'A', operation: 'read'}
const unreachable = {
  read() { assert.fail('Blocked request tried to read a limit') },
  change() { assert.fail('Blocked request tried to write a limit') }
}

test('decimal text becomes whole cents without binary rounding', () => {
  for (const [value, expected] of [['0.01', 1], ['0.29', 29], ['1.7', 170],
    ['200', 20000], ['200.01', 20001], ['999999.99', 99999999]]) {
    assert.equal(cents(value), expected)
  }
})

test('the API rejects out-of-range and ambiguous amounts before data access', () => {
  for (const value of ['0', '', '0.00', '1.', '1.001', ' 1', '2e2', '1,000', '-1', '1000000',
    '4\n', '$20', null, undefined, 200, true, []]) {
    for (const operation of ['change', 'check']) {
      const trace = request(unreachable, admin, {...input, operation, value})
      assert.equal(trace.status, 400)
      assert.equal(trace.query, undefined)
    }
  }
})

test('invalid customer and operation never reach the service', () => {
  for (const bad of [{customer: 'C'}, {operation: 'delete'}]) {
    assert.equal(request(unreachable, admin, {...input, ...bad}).status, 400)
  }
})

test('sign-in and per-customer authorisation apply to every operation', () => {
  for (const operation of [read, input, change]) {
    assert.equal(request(unreachable, null, operation).status, 401)
    for (const user of [other, {...admin, role: 'Unknown'}]) {
      const trace = request(unreachable, user, operation)
      assert.equal(trace.status, 403)
      assert.deepEqual(Object.keys(trace.body), ['error'])
      assert.equal(trace.query, undefined)
    }
  }
  assert.equal(request(unreachable, reviewer, {...change, role: 'Administrator'}).status, 403)
})

test('reviewers can read limits and check refunds at either side of the boundary', () => {
  const store = createLimits()
  assert.deepEqual(request(store, reviewer, read).body, {limitCents: 20000})
  for (const [value, review] of [['199.99', 'Standard'], ['200', 'Standard'], ['200.01', 'Senior']]) {
    const trace = request(store, reviewer, {...input, value})
    assert.equal(trace.status, 200)
    assert.equal(trace.query, 'read')
    assert.deepEqual(trace.body, {review})
  }
})

test('raising A’s limit changes A’s routing only, even on repeat submissions', () => {
  const store = createLimits()
  for (let i = 0; i < 2; i++) {
    const update = request(store, admin, change)
    assert.equal(update.query, 'change')
    assert.deepEqual(update.params, {customer: 'A', limit: 25000})
    assert.equal(request(store, admin, input).body.review, 'Standard')
    assert.equal(request(store, admin, {...input, value: '250.01'}).body.review, 'Senior')
    assert.equal(request(store, other, {...input, customer: 'B'}).body.review, 'Senior')
    assert.deepEqual(request(store, other, {...read, customer: 'B'}).body, {limitCents: 20000})
  }
  assert.equal(request(createLimits(), admin, read).body.limitCents, 20000)
})

test('the displayed SQL and bound parameters select and update exactly one customer', () => {
  const db = new DatabaseSync(':memory:')
  try {
    db.exec(`CREATE TABLE ApprovalLimits (CustomerId TEXT PRIMARY KEY, LimitCents INTEGER NOT NULL);
      INSERT INTO ApprovalLimits VALUES ('A',20000), ('B',20000);`)
    const store = createLimits()
    const trace = request(store, other, {...change, customer: 'B'})
    assert.equal(db.prepare(queries[trace.query].sql).run(trace.params).changes, 1)
    for (const user of [admin, other]) {
      const lookup = request(store, user, {...read, customer: user.customer})
      const rows = db.prepare(queries[lookup.query].sql).all(lookup.params)
      assert.equal(rows.length, 1)
      assert.equal(rows[0].LimitCents, lookup.body.limitCents)
    }
  } finally {
    db.close()
  }
})

test('each draft runs independently and only the revision passes every check', () => {
  const failures = draft => runChecks(draft).filter(check => !check.pass).map(check => check.name)
  assert.deepEqual(failures(drafts[0]), ['At $200.00'])
  assert.deepEqual(failures(drafts[1]), ['A at $200.01'])
  assert.deepEqual(failures(drafts[2]), [])
  assert.equal(runChecks(drafts[2]).length, 8)
  assert.deepEqual(failures(drafts[0]), ['At $200.00'])
})
