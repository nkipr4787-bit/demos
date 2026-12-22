import test from 'node:test'
import assert from 'node:assert/strict'
import { Detector, HISTORY, Monitor, PERIOD, packet, verify } from './signal.mjs'

function constant(session, sequence, amplitude) {
  return { session, sequence, values: new Int16Array(PERIOD).fill(amplitude) }
}

test('signed readings give an RMS amplitude and one selection at the threshold', () => {
  const d = new Detector()
  d.connect()
  d.receive(constant(1, 1, 0))
  const values = Int16Array.from({ length: PERIOD }, (_, i) => i % 2 ? -40 : 40)
  const result = d.receive({ session: 1, sequence: 2, values })
  assert.deepEqual(result, { level: 40, selected: true, clipped: false })
  assert.equal(d.count, 1)
})

test('a held or fluctuating signal has to fall to the release level', () => {
  const d = new Detector()
  d.connect()
  const levels = [6, 39, 40, 51, 38, 45, 27, 50, 26, 41]
  const events = levels.map((v, i) => d.receive(constant(1, i + 1, v)).selected)
  assert.deepEqual(events, [false, false, true, false, false, false, false, false, false, true])
  assert.equal(d.count, 2)
})

test('a duplicate or late packet cannot affect the current state', () => {
  const d = new Detector()
  d.connect()
  d.receive(packet(1, 4, 7))
  for (const seq of [4, 2]) assert.ok(d.receive(packet(1, seq, 70)).ignored)
  assert.equal(d.count, 0)
  assert.ok(d.receive(packet(1, 5, 70)).selected)
})

test('old packets cannot advance the new sequence or rearm a held signal', () => {
  const d = new Detector()
  d.connect()
  d.receive(packet(1, 1, 6))
  const high = packet(1, 96, 60)
  d.receive(high)
  d.disconnect()
  assert.equal(d.receive(high).ignored, 'Disconnected')
  d.connect()
  assert.equal(d.receive(packet(1, 97, 6)).ignored, 'Previous connection')
  assert.equal(d.receive(packet(2, 1, 70)).selected, false)
  d.receive(packet(2, 2, 6))
  assert.equal(d.receive(high).ignored, 'Previous connection')
  assert.equal(d.lastSequence, 2)
  assert.ok(d.receive(packet(2, 3, 60)).selected)
  assert.equal(d.count, 2)
})

test('clipping at either rail blocks selections until a clean rest', () => {
  for (const rail of [-160, 160]) {
    const d = new Detector()
    d.connect()
    d.receive(constant(1, 1, 5))
    const result = d.receive(constant(1, 2, rail))
    assert.ok(result.clipped)
    assert.equal(result.selected, false)
    assert.equal(d.receive(constant(1, 3, 70)).selected, false)
    d.receive(constant(1, 4, 5))
    assert.ok(d.receive(constant(1, 5, 70)).selected)
  }
})

test('changing the threshold cannot select a held signal', () => {
  const m = new Monitor()
  const initial = m.detector.count
  m.setThreshold(20)
  m.send(49)
  assert.equal(m.detector.count, initial)
  m.burst()
  assert.equal(m.detector.count, initial + 1)
  m.setThreshold(80)
  m.send(4)
  m.send(45)
  assert.equal(m.detector.count, initial + 1)
})

test('a disconnect stops packets and reconnecting never repeats a selection', () => {
  const m = new Monitor()
  for (let i = 0; i < 4; i++) {
    const initial = m.detector.count
    m.toggleConnection()
    const tick = m.tick
    m.step()
    m.burst()
    m.toggleNoise()
    assert.equal(m.tick, tick)
    assert.equal(m.points.at(-1), null)
    assert.equal(m.toggleConnection().ignored, 'Previous connection')
    assert.equal(m.detector.count, initial)
    assert.match(m.events[0].message, /old packet ignored/)
    m.burst()
    assert.equal(m.detector.count, initial + 1)
  }
})

test('history stays bounded and noise cannot create events above the threshold', () => {
  const m = new Monitor()
  assert.equal(HISTORY * PERIOD, 8000)
  assert.equal(m.points.filter(p => p.selected).length, m.detector.count)
  const initial = m.detector.count
  m.toggleNoise()
  for (let i = 0; i < 500; i++) m.step()
  assert.equal(m.detector.count, initial)
  assert.ok(m.points.every(p => p.clipped))
  m.toggleNoise()
  for (let i = 0; i < 500; i++) m.step()
  assert.ok(m.detector.count > initial)
  assert.equal(m.points.length, HISTORY)
  assert.equal(m.events.length, 4)
})

test('the checklist detects both regressions at every available threshold', () => {
  for (let threshold = 15; threshold <= 80; threshold += 5) {
    const results = verify(threshold)
    assert.deepEqual(results.map(r => r.before), [0, 1, 1, 0, 1])
    assert.deepEqual(results.map(r => r.after), [0, 0, 0, 0, 1])
    assert.ok(results.every(r => r.after === r.expected))
  }
})
