// Each notification carries 40 signed microvolt readings at 1 kHz.
// Session and sequence numbers belong to this simulated transport.
export const PERIOD = 40
export const HISTORY = 8000 / PERIOD
const RAIL = 160

export function packet(session, sequence, amplitude, clipped = false) {
  const values = new Int16Array(PERIOD)
  let seed = sequence + 12345 * session
  for (let i = 0; i < values.length; i++) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    const carrier = (seed / 2 ** 32 - 0.5) * Math.sqrt(12)
    values[i] = clipped && i % 4 === 0 ? RAIL : Math.round(amplitude * carrier)
  }
  return { session, sequence, values }
}

export class Detector {
  constructor(threshold = 40, guardReconnect = true) {
    this.threshold = threshold
    this.guardReconnect = guardReconnect
    this.session = 0
    this.count = 0
    this.connected = false
  }

  connect() {
    this.connected = true
    this.session++
    this.lastSequence = 0
    this.armed = !this.guardReconnect
  }

  disconnect() {
    this.connected = false
  }

  receive({ session, sequence, values }) {
    if (!this.connected) return { ignored: 'Disconnected' }
    if (this.guardReconnect && session !== this.session) return { ignored: 'Previous connection' }
    if (sequence <= this.lastSequence) return { ignored: 'Repeated or late packet' }
    this.lastSequence = sequence

    const power = values.reduce((sum, value) => sum + value * value, 0) / values.length
    const level = Math.sqrt(power)
    const clipped = values.some(value => Math.abs(value) >= RAIL)
    // A sustained contraction must return to rest before another selection.
    // A clipped packet cannot count or establish rest.
    if (clipped) this.armed = false
    else if (level <= this.threshold * 0.65) this.armed = true
    const selected = this.armed && level >= this.threshold
    if (selected) {
      this.count++
      this.armed = false
    }
    return { level, clipped, selected }
  }
}

export class Monitor {
  constructor() {
    this.detector = new Detector()
    this.points = []
    this.events = []
    this.tick = 0
    this.sequence = 0
    this.phase = 0
    this.noisy = false
    this.detector.connect()
    this.record('Sensor connected')
    for (let i = 0; i < HISTORY; i++) this.step()
  }

  record(message) {
    this.events.unshift({ time: this.tick * PERIOD, message })
    this.events.length = Math.min(4, this.events.length)
  }

  append(point) {
    this.points.push(point)
    if (this.points.length > HISTORY) this.points.shift()
  }

  step() {
    if (!this.detector.connected) return
    const phase = this.phase++ % 65
    const peak = [62, 35, 76, 54][Math.floor((this.phase - 1) / 65) % 4]
    const envelope = Math.max(0, 1 - Math.abs(phase - 32) / 13)
    this.send(5 + Math.sin(this.tick) + peak * envelope)
  }

  send(amplitude) {
    if (!this.detector.connected) return
    this.tick++
    this.latest = packet(this.detector.session, ++this.sequence, amplitude, this.noisy)
    const point = this.detector.receive(this.latest)
    this.append(point)
    if (point.selected) {
      this.lastSelection = this.latest
      this.record('Selection ' + this.detector.count + ' at ' + Math.round(point.level) +
        ' µV (threshold ' + this.detector.threshold + ' µV)')
    }
  }

  burst() {
    if (!this.detector.connected || this.noisy) return
    // A complete burst includes a quiet interval on either side.
    this.phase = 0
    const count = this.detector.count
    for (const amplitude of [5, 7, 17, 35, 58, 74, 80, 69, 55, 28, 14, 6]) this.send(amplitude)
    if (this.detector.count === count) this.record('Burst stayed below threshold')
  }

  toggleNoise() {
    if (!this.detector.connected) return
    this.noisy = !this.noisy
    this.send(5)
    this.record(this.noisy ? 'Clipping blocked selections' : 'Signal clear again')
  }

  setThreshold(value) {
    this.detector.threshold = value
    this.detector.armed = false
  }

  toggleConnection() {
    if (this.detector.connected) {
      this.detector.disconnect()
      this.noisy = false
      this.tick++
      this.append(null)
      this.record('Sensor disconnected')
      return
    }
    this.detector.connect()
    this.sequence = 0
    this.phase = 0
    const replay = this.detector.receive(this.lastSelection ?? this.latest)
    this.lastSelection = null
    this.send(5)
    this.record(replay.ignored ? 'Reconnected · old packet ignored' : 'Reconnected · packet accepted')
    return replay
  }
}

// Replay each case independently against both versions of the detector.
// Only the new version checks the session and requires rest on connection.
export const cases = [
  { label: 'Ignore input while disconnected', expected: 0, input: 'offline' },
  { label: 'Ignore the old session’s packet', expected: 0, input: 'replay' },
  { label: 'Wait for a held signal to fall', expected: 0, input: 'held' },
  { label: 'Reject a clipped signal', expected: 0, input: 'noise' },
  { label: 'Count the next burst once', expected: 1, input: 'fresh' }
]

function exercise(threshold, guard, input) {
  const detector = new Detector(threshold, guard)
  detector.connect()
  const active = packet(1, 2, 85)
  detector.receive(packet(1, 1, 5))
  detector.receive(active)
  const initial = detector.count
  detector.disconnect()
  if (input !== 'offline') detector.connect()
  if (input === 'offline') {
    detector.receive(packet(1, 3, 5))
    detector.receive(packet(1, 4, 85))
  }
  if (input === 'replay') {
    detector.receive(packet(2, 1, 5))
    detector.receive(active)
  }
  if (input === 'held') detector.receive(packet(2, 1, 85))
  if (input === 'noise' || input === 'fresh') {
    detector.receive(packet(2, 1, 5))
    for (let sequence = 2; sequence <= 5; sequence++) {
      detector.receive(packet(2, sequence, 85, input === 'noise'))
    }
  }
  return detector.count - initial
}

export function verify(threshold) {
  return cases.map(test => ({
    ...test,
    before: exercise(threshold, false, test.input),
    after: exercise(threshold, true, test.input)
  }))
}
