import { Issuing, cents, validKey } from './repo/issuing.mjs'

const byId = id => document.getElementById(id)
const money = value => '$' + (value / 100).toFixed(2)
const form = byId('authorise')
const activity = byId('activity')
const tabs = [...document.querySelectorAll('[role=tab]')]
const startMessage = 'Use the same key to retry a payment. A new key starts a separate payment.'
let account = new Issuing()
let selected = 'ledger'

function element(tag, label, className) {
  const node = document.createElement(tag)
  if (label) node.textContent = label
  if (className) node.className = className
  return node
}

function button(label, onClick, className) {
  const control = element('button', label, className)
  control.addEventListener('click', onClick)
  return control
}

function records(fields, entries, cells) {
  const table = element('table')
  const head = table.createTHead().insertRow()
  for (const field of fields) head.append(element('th', field))
  const body = table.createTBody()
  for (const entry of entries.toReversed()) {
    const row = body.insertRow()
    cells(entry).forEach((value, i) => {
      const cell = row.insertCell()
      cell.dataset.field = fields[i]
      cell.append(value)
    })
  }
  activity.append(table)
}

function requests() {
  if (!account.requests.length) {
    activity.append(element('p', 'Send a request to see the decision and the reply received by the till.'))
    return
  }
  records(['Request', 'Card', 'Key', 'Amount', 'Decision', 'Reply'], account.requests, row => {
    const outcome = row.decision
      ? row.decision + ' · ' + row.result + (row.replay ? ' (reused)' : '')
      : 'Key conflict · first amount ' + money(row.original)
    return [row.id, row.card, row.key, money(row.amount), outcome, row.drop ? 'Lost' : 'Received']
  })
}

function ledger() {
  records(['Entry', 'Decision', 'Key', 'Amount', 'Available', 'Hold status'], account.ledger, entry => {
    const controls = element('span')
    const { decision, kind } = entry
    if (kind === 'Hold' && account.isHeld(decision)) {
      for (const action of ['Settle', 'Release']) {
        const control = button(action, () => {
          if (!account.finish(decision, action)) return
          render(action === 'Settle'
            ? decision + ' settled. Available funds were already reduced at authorisation.'
            : decision + ' released. ' + money(entry.amount) + ' is available again.')
          byId('ledger').focus({ preventScroll: true })
        }, 'text')
        control.setAttribute('aria-label', action + ' ' + decision)
        controls.append(control)
      }
    } else if (kind === 'Hold') {
      const close = account.ledger.find(row => row.decision === decision && row.kind !== 'Hold')
      controls.textContent = close.kind === 'Settle' ? 'Settled' : 'Released'
    } else controls.textContent = '—'
    return [kind, decision || '—', entry.key || '—', money(entry.amount), money(entry.available), controls]
  })
}

function events() {
  const toolbar = element('div', '', 'toolbar')
  const delivery = button(account.paused ? 'Resume delivery' : 'Pause delivery', () => {
    account.toggleDelivery()
    render(account.paused ? 'Delivery paused. New events will wait in the queue.'
      : 'Delivery resumed. The consumer has processed the queue.')
    activity.querySelector('button').focus({ preventScroll: true })
  })
  const replay = button('Replay last event', () => {
    account.replayLast()
    render('The consumer recognised ' + account.events.at(-1).id + ' and ignored the duplicate.')
    activity.querySelector('button:last-child').focus({ preventScroll: true })
  })
  replay.disabled = account.paused
  toolbar.append(delivery, replay)
  activity.append(toolbar, element('p', account.queued + ' queued · Consumer reports ' +
    money(account.reportedHeld) + ' on hold · Ledger shows ' + money(account.held) + ' on hold'))
  records(['Event', 'Card', 'Action', 'Decision', 'Hold change', 'Delivery'], account.events, row => [
    row.id, row.card, row.kind, row.decision || '—',
    (row.delta < 0 ? '−' : row.delta > 0 ? '+' : '') + money(Math.abs(row.delta)),
    row.deliveries === 0 ? 'Queued' : row.deliveries === 1 ? 'Processed' :
      'Processed · ' + (row.deliveries - 1) + ' ignored'
  ])
}

function runbook() {
  const cases = [
    ['The till timed out',
      'Find the lost reply in Requests. Match the card, key and amount with the ledger.',
      'Retry with the same key and amount. Check that the decision ID repeats and the balance stays unchanged.'],
    ['Two holds appear for one tap',
      'Compare the decision IDs and keys. Separate keys can create separate holds. A repeated decision ID should have only one hold.',
      'If a repeat created another hold, pause the rollout and page the on-call engineer. Reconcile both entries with the network before releasing funds. Record the timeline for review.'],
    ['A retry has a different amount',
      'Compare the new amount with the first request for that key. The conflict leaves the original decision intact.',
      'Confirm the purchase amount before retrying. Use a fresh key only for a separate purchase.'],
    ['The consumer is behind',
      'Check the queue and compare the consumer’s total with the ledger. Keep authorisation retries separate from event recovery.',
      'Resume delivery in Events. Compare both totals, then replay the last event. An ignored duplicate should leave both totals unchanged.']
  ]
  for (const [title, check, action] of cases) {
    const details = element('details')
    details.append(element('summary', title), element('p', check), element('p', action))
    activity.append(details)
  }
}

function select(id) {
  selected = id
  for (const tab of tabs) {
    const active = tab.id === id
    tab.setAttribute('aria-selected', String(active))
    tab.tabIndex = active ? 0 : -1
  }
  activity.setAttribute('aria-labelledby', id)
  activity.replaceChildren()
  ;({ requests, ledger, events, runbook })[id]()
}

function message(text, error = false) {
  byId('message').textContent = text
  byId('message').classList.toggle('error', error)
}

function render(text, tab = selected) {
  byId('state').textContent = 'Card ' + account.card + ' · ' + account.state
  byId('available').textContent = money(account.available)
  byId('held').textContent = money(account.held)
  byId('settled').textContent = money(account.settled)
  byId('change').textContent = { Inactive: 'Activate card', Active: 'Lock card', Locked: 'Unlock card' }[account.state]
  message(text)
  select(tab)
}

tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => select(tab.id))
  tab.addEventListener('keydown', event => {
    const n = tabs.length
    const position = { ArrowLeft: (index + n - 1) % n, ArrowRight: (index + 1) % n, Home: 0, End: n - 1 }
    if (!Object.hasOwn(position, event.key)) return
    event.preventDefault()
    const next = tabs[position[event.key]]
    next.focus()
    select(next.id)
  })
})

function newKey() {
  byId('key').value = account.nextKey(byId('key').value.trim())
}

byId('new').addEventListener('click', () => {
  newKey()
  message('This key starts a separate payment.')
})

byId('change').addEventListener('click', () => {
  account.changeCard()
  render(account.state === 'Active' ? 'Card active. Use a new key for a new purchase.'
    : 'Card locked. Existing holds can still settle.', 'events')
})

byId('issue').addEventListener('click', () => {
  account.issue()
  newKey()
  render('The new card replaces the previous one. Activate it before spending.', 'events')
})

form.addEventListener('reset', () => {
  account = new Issuing()
  render(startMessage, 'ledger')
})

function describe(rows, heldBefore) {
  const first = rows[0]
  if (rows.some(row => row.result === 'Key conflict')) {
    return rows.length === 1 ? 'Key conflict. The first amount was ' + money(first.original) + '. No new hold.'
      : 'Key conflict on the first request. Check each decision below.'
  }
  if (rows.length === 2 && first.key !== rows[1].key) {
    return 'Two keys. ' + rows.map(row => row.decision + ' · ' + row.result.toLowerCase()).join('. ') + '.'
  }
  if (first.result !== 'Approved') return 'Declined. ' + first.result + '. Use a new key after correcting the cause.'
  if (account.held === heldBefore) return 'Reused ' + first.decision + '. No new hold.'
  if (rows.length === 2) return 'Both requests share ' + first.decision + '. One hold for ' + money(first.amount) + '.'
  if (first.drop) return 'Reply lost. The hold is in the ledger. Retry with the same key.'
  return first.decision + ' approved. ' + money(first.amount) + ' placed on hold.'
}

form.addEventListener('submit', async event => {
  event.preventDefault()
  const amount = cents(byId('amount').value)
  const key = byId('key').value.trim()
  if (!amount) {
    message('Enter $0.01 to $999999.99 with up to two decimal places.', true)
    return byId('amount').focus()
  }
  if (!validKey(key)) {
    message('Use 1 to 24 letters, numbers, underscores or hyphens for the key.', true)
    return byId('key').focus()
  }
  const batch = [{ key, amount, drop: byId('drop').checked }]
  if (event.submitter?.value === '2') {
    batch.push({ key: byId('distinct').checked ? account.nextKey(key) : key, amount })
  }
  const before = account.held
  const rows = await Promise.all(batch.map(request => account.request(request)))
  byId('drop').checked = false
  render(describe(rows, before), 'requests')
})

render(startMessage)
