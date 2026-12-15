'use strict'

const { test } = require('node:test')
const assert = require('node:assert/strict')
const { compare } = require('./index.js')
const cases = require('./cases.json')
const { profile, extract } = cases[0]
const withExtract = changes => compare(profile, { ...extract, ...changes })

test('Marlowe Looms moves from 20% to 45% without mutating its profile', () => {
  const original = structuredClone(profile)
  const result = compare(profile, extract)
  assert.equal(result.kind, 'change')
  assert.equal(result.delta, 25)
  assert.deepEqual(profile, original)
})

test('share splits preserve the fraction and need no request', () => {
  assert.equal(withExtract({ held: 400, issued: 2000 }).kind, 'match')
  assert.equal(withExtract({ held: 200, issued: 2000 }).delta, -10)
})

test('new holders and exits are valid observations', () => {
  assert.equal(withExtract({ held: 0 }).delta, -20)
  assert.equal(compare({ ...profile, held: 0 }, extract).delta, 45)
})

test('invalid integers or impossible totals require review', () => {
  for (const held of ['', null, -1, 1001, 0.5, '1e2', 'x', '1234567890123']) {
    assert.equal(withExtract({ held }).kind, 'hold')
  }
  assert.equal(withExtract({ issued: 0, held: 0 }).kind, 'hold')
  assert.equal(compare({ ...profile, issued: '' }, extract).kind, 'hold')
})

test('both identity references must match', () => {
  for (const field of ['entity', 'holder']) {
    assert.equal(withExtract({ [field]: 'other' }).kind, 'hold')
    assert.equal(compare({ ...profile, [field]: '' }, { ...extract, [field]: '' }).kind, 'hold')
  }
})

test('reject equal, older, malformed and impossible dates', () => {
  for (const date of [profile.date, '2025-04-01', '2026-12-32', '2027-02-29', '', '1/2/27']) {
    assert.equal(withExtract({ date }).kind, 'hold')
  }
})

test('a rounding tie cannot hide a small change', () => {
  const a = { ...profile, held: 999999999997, issued: 999999999998 }
  const b = { ...extract, held: 999999999998, issued: 999999999999 }
  assert.equal(compare(a, b).kind, 'change')
  assert.ok(compare(a, b).delta > 0)
})

test('all 18 fixtures follow the expected review path', () => {
  const results = cases.map(row => compare(row.profile, row.extract).kind)
  assert.deepEqual(results, [
    'change','change','match','hold','hold','change',
    'change','hold','change','change','match','change',
    'hold','hold','match','change','change','hold'
  ])
})
