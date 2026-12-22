import test from 'node:test'
import assert from 'node:assert/strict'
import { checkPreflight } from './preflight.mjs'

const good = { fix: '3D', satellites: 12, battery: 86, wind: 11, linkAge: 1, planLoaded: true }

test('all readings in range clears the launch', () => {
  assert.equal(checkPreflight(good).ready, true)
})
test('low battery holds the launch and names the reading', () => {
  const r = checkPreflight({ ...good, battery: 24 })
  assert.equal(r.ready, false)
  assert.deepEqual(r.failed.map(c => c.name), ['Battery'])
})
test('a dropped control link holds the launch', () => {
  assert.deepEqual(checkPreflight({ ...good, linkAge: 9 }).failed.map(c => c.name), ['Control link'])
})
test('limits are inclusive', () => {
  assert.equal(checkPreflight({ ...good, satellites: 8, battery: 30, wind: 25, linkAge: 3 }).ready, true)
  assert.equal(checkPreflight({ ...good, satellites: 7 }).ready, false)
})
test('several faults are all reported', () => {
  const r = checkPreflight({ ...good, fix: '2D', planLoaded: false })
  assert.deepEqual(r.failed.map(c => c.name), ['GPS fix', 'Flight plan'])
})
