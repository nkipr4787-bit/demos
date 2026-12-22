import { Monitor, PERIOD, HISTORY, cases, verify } from './repo/signal.mjs'

const byId = id => document.getElementById(id)
const canvas = byId('trace')
const ctx = canvas.getContext('2d')
const style = getComputedStyle(document.documentElement)
const colour = name => style.getPropertyValue('--' + name).trim()
const [blue, orange, brown, grey, line] = ['accent', 'orange', 'alert', 'muted', 'line'].map(colour)
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
let monitor, paused, timer, lastEvent

function plot() {
  const { clientWidth: w, clientHeight: h } = canvas
  const left = 50, right = w - 17, bottom = h - 28
  const x = i => left + i / (HISTORY - 1) * (right - left)
  const maximum = monitor.points.some(p => p?.level > 100) ? 120 : 100
  const y = v => bottom - v * (bottom - 13) / maximum
  ctx.clearRect(0, 0, w, h)
  ctx.font = '12px Inter, sans-serif'
  ctx.fillStyle = grey
  ctx.strokeStyle = line
  ctx.lineWidth = 1
  ctx.textAlign = 'right'
  ctx.beginPath()
  for (let v = 0; v <= maximum; v += maximum / 4) {
    ctx.fillText(v === maximum ? v + ' µV' : v, left - 7, y(v) + 4)
    ctx.moveTo(left, y(v))
    ctx.lineTo(right, y(v))
  }
  ctx.textAlign = 'center'
  for (const sec of [8, 6, 4, 2, 0]) {
    const at = right - (right - left) * sec / 8
    ctx.fillText(sec ? '−' + sec + ' s' : 'Now', at, h - 6)
    ctx.moveTo(at, y(maximum))
    ctx.lineTo(at, bottom)
  }
  ctx.stroke()

  ctx.beginPath()
  ctx.strokeStyle = brown
  ctx.lineWidth = 1.6
  ctx.setLineDash([6, 5])
  ctx.moveTo(left, y(monitor.detector.threshold))
  ctx.lineTo(right, y(monitor.detector.threshold))
  ctx.stroke()
  ctx.setLineDash([])

  ctx.lineJoin = 'round'
  ctx.lineWidth = 2.5
  ctx.beginPath()
  let drawing = false
  for (const [i, point] of monitor.points.entries()) {
    if (!point) {
      drawing = false
      continue
    }
    if (!drawing) ctx.moveTo(x(i), y(point.level))
    else ctx.lineTo(x(i), y(point.level))
    drawing = true
  }
  ctx.strokeStyle = blue
  ctx.stroke()
  for (const [i, point] of monitor.points.entries()) {
    if (!point?.selected) continue
    ctx.beginPath()
    ctx.arc(x(i), y(point.level), 5, 0, Math.PI * 2)
    ctx.fillStyle = orange
    ctx.fill()
    ctx.strokeStyle = brown
    ctx.lineWidth = 1.5
    ctx.stroke()
  }
}

function drawStream() {
  const last = monitor.points.at(-1)
  byId('amplitude').textContent = last ? Math.round(last.level) + ' µV' : '—'
  if (lastEvent !== monitor.events[0]) {
    lastEvent = monitor.events[0]
    byId('count').textContent = monitor.detector.count
    byId('events').replaceChildren(...monitor.events.map(({ time, message }) => {
      const row = document.createElement('li')
      const stamp = document.createElement('time')
      stamp.dateTime = 'PT' + time / 1000 + 'S'
      stamp.textContent = (time / 1000).toFixed(2) + ' s'
      row.append(stamp, message)
      return row
    }))
  }
  plot()
}

function render(message) {
  const online = monitor.detector.connected
  byId('state').textContent = online ? 'Connected' : 'Disconnected'
  byId('state').classList.toggle('warning', !online)
  byId('quality').textContent = !online ? 'No signal' : monitor.points.at(-1).clipped ? 'Clipped' : 'Clear'
  byId('quality').classList.toggle('warning', monitor.noisy || !online)
  byId('connection').textContent = online ? 'Disconnect' : 'Reconnect'
  byId('pause').textContent = paused ? 'Resume' : 'Pause'
  byId('noise').textContent = monitor.noisy ? 'Clear noise' : 'Add noise'
  byId('burst').disabled = !online || monitor.noisy
  byId('noise').disabled = byId('pause').disabled = !online
  byId('threshold').value = monitor.detector.threshold
  byId('threshold').setAttribute('aria-valuetext', monitor.detector.threshold + ' microvolts')
  byId('limit').value = monitor.detector.threshold + ' µV'
  byId('feedback').textContent = message
  drawStream()
  clearInterval(timer)
  if (!paused && online) {
    timer = setInterval(() => {
      if (document.hidden) return
      monitor.step()
      drawStream()
    }, PERIOD)
  }
}

function checklist(results) {
  const rows = results || cases
  byId('checks').replaceChildren(...rows.map(test => {
    const row = document.createElement('tr')
    const title = document.createElement('th')
    title.scope = 'row'
    title.textContent = test.label
    row.append(title)
    for (const key of ['before', 'after']) {
      const value = row.insertCell()
      value.textContent = '—'
      if (!results) continue
      const pass = test[key] === test.expected
      value.className = pass ? 'pass' : 'fail'
      value.textContent = (pass ? 'Pass' : 'Fail') + ' · ' + test[key]
    }
    return row
  }))
  const summary = byId('summary')
  if (!results) {
    summary.textContent = 'Run both versions at ' + monitor.detector.threshold + ' µV to compare how many selections each test adds.'
    return
  }
  const passed = key => results.filter(r => r[key] === r.expected).length
  summary.textContent = 'At ' + monitor.detector.threshold + ' µV, ' + passed('before') + ' of ' + results.length +
    ' checks passed before the change and ' + passed('after') + ' after. Each result shows selections added.'
}

const guide = 'Orange dots mark selections. The dashed line shows the threshold.'
function reset() {
  monitor = new Monitor()
  paused = reducedMotion.matches
  checklist()
  render(paused ? 'Stream paused. Resume or send a burst.' : guide)
}

byId('reset').onclick = reset
byId('connection').onclick = () => {
  const count = monitor.detector.count
  const replay = monitor.toggleConnection()
  if (!replay) return render('Disconnected. Reconnect to replay an old packet.')
  render(replay.ignored && count === monitor.detector.count ?
    'Old packet ignored. The count stayed at ' + count + '. Send a new burst.' :
    'The monitor accepted an old packet.')
}
byId('pause').onclick = () => {
  paused = !paused
  render(paused ? 'Stream paused. Resume or send a burst.' : guide)
}
byId('noise').onclick = () => {
  monitor.toggleNoise()
  render(monitor.noisy ? 'The signal is clipped. Clear noise to resume selections.' : 'Signal clear. The next burst can count.')
}
byId('burst').onclick = () => {
  monitor.burst()
  render(monitor.events[0].message + '.')
}
byId('threshold').oninput = event => {
  monitor.setThreshold(event.target.valueAsNumber)
  checklist()
  render('The new threshold applies to future selections.')
}
byId('run').onclick = () => checklist(verify(monitor.detector.threshold))
reducedMotion.addEventListener('change', event => {
  if (event.matches && !paused) {
    paused = true
    render('Stream paused.')
  }
})
new ResizeObserver(() => {
  const scale = window.devicePixelRatio || 1
  canvas.width = Math.round(canvas.clientWidth * scale)
  canvas.height = Math.round(canvas.clientHeight * scale)
  ctx.setTransform(scale, 0, 0, scale, 0, 0)
  plot()
}).observe(canvas)
reset()
document.fonts.ready.then(plot)
