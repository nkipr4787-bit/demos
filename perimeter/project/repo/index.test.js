'use strict'

const { test } = require('node:test')
const assert = require('node:assert/strict')
const { cents, keyParts, createLedger, replay } = require('./index.js')
const cases = require('./cases.json')
const { first } = cases[0]

test('a lost response followed by a retry reuses the existing bill', () => {
  const post = createLedger(keyParts.revised)
  const sent = post(first)
  for (let i = 0; i < 20; i++) {
    const retry = post({ ...first, invoice: ' inv-0847 ', amount: '1284.5' })
    assert.equal(retry.ref, sent.ref)
    assert.equal(retry.action, 'reused')
    assert.equal(retry.size, 1)
  }
})

test('the number-only suggestion blocks a valid second supplier', () => {
  const { proposed, revised } = replay(cases[0])
  assert.equal(proposed.another.action, 'collision')
  assert.equal(proposed.another.size, 1)
  assert.equal(revised.another.size, 2)
  assert.notEqual(revised.start.ref, revised.another.ref)
})

test('organisation and invoice are independent parts of the key', () => {
  const post = createLedger(keyParts.revised)
  post(first)
  assert.equal(post({ ...first, org: 'Coburg' }).size, 2)
  assert.equal(post({ ...first, invoice: 'INV-847' }).size, 3)
})

test('changed amount is held and never overwrites the accepted bill', () => {
  const post = createLedger(keyParts.revised)
  post(first)
  assert.equal(post({ ...first, amount: '1284.51' }).action, 'conflict')
  assert.equal(post(first).action, 'reused')
})

test('invalid amounts or blank IDs do not allocate a reference', () => {
  const post = createLedger(keyParts.revised)
  for (const amount of ['', '-1', '0', '3.005', '1e2', 'NaN', '1,020']) {
    assert.equal(post({ ...first, amount }).action, 'invalid')
  }
  assert.equal(post({ ...first, org: '  ' }).size, 0)
  assert.equal(post(first).ref, 'B7001')
  assert.equal(cents('1.10'), 110)
})

test('separator characters cannot merge keys', () => {
  const post = createLedger(keyParts.revised)
  post({ ...first, org: 'A|B', supplier: 'C' })
  assert.equal(post({ ...first, org: 'A', supplier: 'B|C' }).size, 2)
})

test('all sample releases match the review checklist', () => {
  const failed = cases.filter(row => !replay(row).revised.passed)
  assert.deepEqual(failed.map(row => row.id), ['PK-409', 'S-0018', '00438'])
  for (const row of cases) {
    const { proposed } = replay(row)
    assert.equal(proposed.another.action === 'collision', row.first.invoice === row.next.invoice)
  }
})
