// One account, one current card. All monetary values are integer cents.
export const opening = 10000

export function cents(input) {
  const parts = /^(\d{1,6})(?:\.(\d{1,2}))?$/.exec(input.trim())
  if (!parts) return null
  return Number(parts[1]) * 100 + Number((parts[2] || '').padEnd(2, '0')) || null
}

export function validKey(key) {
  return typeof key === 'string' && /^[A-Za-z0-9_-]{1,24}$/.test(key)
}

function id(prefix, n) {
  return prefix + String(n).padStart(3, '0')
}

export class Issuing {
  card = 0
  available = opening
  held = 0
  settled = 0
  requests = []
  ledger = [{ kind: 'Opening balance', amount: opening, available: opening }]
  events = []
  paused = false
  processed = new Set()
  reportedHeld = 0
  #keys = new Map()
  #active = new Map()
  #sequence = 0

  constructor() {
    this.issue()
    this.changeCard()
  }

  issue() {
    this.card++
    this.state = 'Inactive'
    this.#emit('Card issued')
  }

  changeCard() {
    const action = { Inactive: 'activated', Active: 'locked', Locked: 'unlocked' }
    const verb = action[this.state]
    this.state = this.state === 'Active' ? 'Locked' : 'Active'
    this.#emit('Card ' + verb)
  }

  nextKey(except) {
    let n = 1
    while (this.#keys.has(this.card + '/' + id('tap-', n)) || id('tap-', n) === except) n++
    return id('tap-', n)
  }

  async request({ key, amount, drop = false }) {
    if (!validKey(key) || !Number.isSafeInteger(amount) || amount < 1 || amount > 99999999) {
      throw new RangeError('Invalid key or amount')
    }

    const card = this.card
    const scope = card + '/' + key
    const existing = this.#keys.get(scope)
    const row = { id: id('R', this.requests.length + 1), card, key, amount, drop }
    this.requests.push(row)
    if (existing && existing.amount !== amount) {
      row.result = 'Key conflict'
      row.original = existing.amount
      return row
    }

    // Reserve the key before yielding. In-flight retries join the same promise.
    // The balance check, posting and event append never yield to another request.
    if (!existing) {
      const pending = Promise.resolve().then(() => this.#decide(card, key, amount))
      this.#keys.set(scope, { amount, pending })
    }
    row.replay = Boolean(existing)
    const decision = await this.#keys.get(scope).pending
    Object.assign(row, decision)
    return row
  }

  #decide(card, key, amount) {
    const reason = card !== this.card ? 'Card replaced'
      : this.state !== 'Active' ? 'Card ' + this.state.toLowerCase()
      : amount > this.available ? 'Insufficient funds' : ''
    const decision = id('A', ++this.#sequence)
    const entry = { card, key, amount, decision }
    if (reason) {
      this.#emit('Declined', entry)
      return { decision, result: reason }
    }
    this.#active.set(decision, entry)
    this.#post('Hold', entry)
    return { decision, result: 'Approved' }
  }

  isHeld(decision) {
    return this.#active.has(decision)
  }

  finish(decision, kind) {
    if (!this.isHeld(decision) || !['Settle', 'Release'].includes(kind)) return false
    const entry = this.#active.get(decision)
    this.#active.delete(decision)
    this.#post(kind, entry)
    return true
  }

  #post(kind, entry) {
    const delta = kind === 'Hold' ? entry.amount : -entry.amount
    this.held += delta
    if (kind === 'Settle') this.settled += entry.amount
    else this.available -= delta
    this.ledger.push({ ...entry, kind, available: this.available })
    this.#emit(kind, entry, delta)
  }

  #emit(kind, entry = {}, delta = 0) {
    const event = { id: id('E', this.events.length + 1), kind, card: this.card, ...entry, delta, deliveries: 0 }
    this.events.push(event)
    if (!this.paused) this.#deliver(event)
  }

  #deliver(event) {
    event.deliveries++
    if (this.processed.has(event.id)) return
    this.processed.add(event.id)
    this.reportedHeld += event.delta
  }

  replayLast() {
    if (!this.paused) this.#deliver(this.events.at(-1))
  }

  toggleDelivery() {
    this.paused = !this.paused
    if (!this.paused) {
      for (const event of this.events) if (!event.deliveries) this.#deliver(event)
    }
  }

  get queued() {
    return this.events.length - this.processed.size
  }
}
