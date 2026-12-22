import { checkRelease } from './repo/release.mjs'

const $ = id => document.getElementById(id)
const TOTAL = 48
const presets = {
  ready: { testsPassed: 48, scan: 'clean', approvals: 1, authorApproved: false, buildCommit: 'a4f19c2', changeRecord: 'CHG-0142' },
  tests: { testsPassed: 47, scan: 'clean', approvals: 1, authorApproved: false, buildCommit: 'a4f19c2', changeRecord: 'CHG-0142' },
  commit: { testsPassed: 48, scan: 'clean', approvals: 2, authorApproved: false, buildCommit: 'b7d02e8', changeRecord: 'CHG-0142' },
  self: { testsPassed: 48, scan: 'clean', approvals: 1, authorApproved: true, buildCommit: 'a4f19c2', changeRecord: 'CHG-0142' },
}
let runs = 0
function read() {
  return { testsPassed: $('testsPassed').value, testsTotal: TOTAL, scan: $('scan').value, approvals: $('approvals').value,
    authorApproved: $('authorApproved').checked, buildCommit: $('buildCommit').value, reviewedCommit: 'a4f19c2', changeRecord: $('changeRecord').value }
}
function clear() {
  $('verdict').className = 'verdict'
  $('state').textContent = 'Not checked yet'
  $('reason').textContent = 'Details changed. Check the release again.'
  $('checks').innerHTML = '<tr><td colspan="3">Check the release to see each result.</td></tr>'
}
function run() {
  const { checks, failed, ready } = checkRelease(read())
  $('verdict').className = 'verdict ' + (ready ? 'ok' : 'hold')
  $('state').textContent = ready ? 'Ready to release' : 'Release held'
  $('reason').textContent = ready ? 'Every check passed.' : 'Failed: ' + failed.map(c => c.name).join(', ') + '.'
  $('checks').innerHTML = checks.map(c =>
    `<tr><td>${c.name}</td><td>${c.detail}</td><td class="${c.ok ? 'pass' : 'hold'}">${c.ok ? 'Pass' : 'Hold'}</td></tr>`).join('')
  runs += 1
  const li = document.createElement('li')
  li.textContent = `Check ${runs}: ${ready ? 'ready to release' : 'held, ' + failed.map(c => c.name.toLowerCase()).join(', ')}`
  $('log').prepend(li)
}
$('run').addEventListener('click', run)
for (const id of ['testsPassed', 'scan', 'approvals', 'authorApproved', 'buildCommit', 'changeRecord']) $(id).addEventListener('input', clear)
for (const b of document.querySelectorAll('[data-preset]')) b.addEventListener('click', () => {
  const p = presets[b.dataset.preset]
  $('testsPassed').value = p.testsPassed; $('scan').value = p.scan; $('approvals').value = p.approvals
  $('authorApproved').checked = p.authorApproved; $('buildCommit').value = p.buildCommit; $('changeRecord').value = p.changeRecord
  run()
})
run()
