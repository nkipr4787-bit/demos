import test from 'node:test'
import assert from 'node:assert/strict'
import { checkRelease } from './release.mjs'

const good = { testsPassed: 48, testsTotal: 48, scan: 'clean', approvals: 1, authorApproved: false,
  buildCommit: 'a4f19c2', reviewedCommit: 'a4f19c2', changeRecord: 'CHG-0142' }

test('a fully checked change can be released', () => {
  assert.equal(checkRelease(good).ready, true)
})
test('a failing test holds the release', () => {
  assert.deepEqual(checkRelease({ ...good, testsPassed: 47 }).failed.map(c => c.name), ['Tests'])
})
test('a build from a different commit holds the release', () => {
  assert.deepEqual(checkRelease({ ...good, buildCommit: 'b7d02e8' }).failed.map(c => c.name), ['Build matches review'])
})
test('self approval does not count', () => {
  assert.equal(checkRelease({ ...good, authorApproved: true }).ready, false)
})
test('no tests run is not a pass', () => {
  assert.equal(checkRelease({ ...good, testsPassed: 0, testsTotal: 0 }).ready, false)
})
test('every failed check is listed', () => {
  const r = checkRelease({ ...good, scan: 'open findings', changeRecord: ' ' })
  assert.deepEqual(r.failed.map(c => c.name), ['Security scan', 'Change record'])
})
