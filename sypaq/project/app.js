import { checkPreflight } from './repo/preflight.mjs'

const $ = id => document.getElementById(id)
const ids = ['fix', 'satellites', 'battery', 'wind', 'linkAge']
const presets = {
  ready: { fix: '3D', satellites: 12, battery: 86, wind: 11, linkAge: 1, planLoaded: true },
  battery: { fix: '3D', satellites: 12, battery: 24, wind: 11, linkAge: 1, planLoaded: true },
  link: { fix: '3D', satellites: 11, battery: 74, wind: 9, linkAge: 8, planLoaded: true },
  gps: { fix: '2D', satellites: 5, battery: 80, wind: 12, linkAge: 1, planLoaded: true },
}
let runs = 0

function read() {
  const r = Object.fromEntries(ids.map(id => [id, $(id).value]))
  r.planLoaded = $('planLoaded').checked
  return r
}
function clear() {
  $('verdict').className = 'verdict'
  $('state').textContent = 'Not checked yet'
  $('reason').textContent = 'Readings changed. Run the checks again.'
  $('checks').innerHTML = '<tr><td colspan="3">Run the checks to see each result.</td></tr>'
}
function run() {
  const { checks, failed, ready } = checkPreflight(read())
  $('verdict').className = 'verdict ' + (ready ? 'ok' : 'hold')
  $('state').textContent = ready ? 'Cleared to launch' : 'Launch held'
  $('reason').textContent = ready ? 'Every check passed.' : 'Failed: ' + failed.map(c => c.name).join(', ') + '.'
  $('checks').innerHTML = checks.map(c =>
    `<tr><td>${c.name}</td><td>${c.detail}</td><td class="${c.ok ? 'pass' : 'hold'}">${c.ok ? 'Pass' : 'Hold'}</td></tr>`).join('')
  runs += 1
  const li = document.createElement('li')
  li.textContent = `Check ${runs}: ${ready ? 'cleared to launch' : 'held, ' + failed.map(c => c.name.toLowerCase()).join(', ')}`
  $('log').prepend(li)
}
$('run').addEventListener('click', run)
for (const id of [...ids, 'planLoaded']) $(id).addEventListener('input', clear)
for (const b of document.querySelectorAll('[data-preset]')) b.addEventListener('click', () => {
  const p = presets[b.dataset.preset]
  for (const id of ids) $(id).value = p[id]
  $('planLoaded').checked = p.planLoaded
  run()
})
run()
