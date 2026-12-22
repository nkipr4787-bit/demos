import {createLimits, request, queries} from './repo/explorer.mjs'
import {drafts, runChecks} from './repo/review.mjs'

const byId = id => document.getElementById(id)
const set = (id, text) => { byId(id).textContent = text }
const money = new Intl.NumberFormat('en-AU', {style: 'currency', currency: 'AUD'})
const dollars = cents => money.format(cents / 100)
const boxes = [...document.querySelectorAll('#checklist input')]
const errors = {400: 'Invalid input', 401: 'Sign in', 403: 'Forbidden'}
let store, amounts, operation, checks

function session(customer) {
  const role = byId('role').value
  if (role === 'guest') return null
  if (role === 'outside') return {customer: customer === 'A' ? 'B' : 'A', role: 'Administrator'}
  return {customer, role}
}

function selectOperation() {
  operation = byId('operation').value
  byId('amountField').hidden = operation === 'read'
  byId('amount').value = amounts[operation] ?? ''
  set('amountLabel', operation === 'change' ? 'New limit (AUD)' : 'Refund (AUD)')
}

function route({operation, customer, value}) {
  const path = '/api/customers/' + customer
  if (operation === 'read') return 'GET ' + path + '/limit'
  if (operation === 'change') return 'PUT ' + path + '/limit\n' + JSON.stringify({limit: value})
  return 'POST ' + path + '/refund-review\n' + JSON.stringify({amount: value})
}

function showTrace(trace) {
  const {operation, customer, status, amount, user, body, query, params, limit} = trace
  const result = errors[status] ?? (body.review ? body.review + ' review'
    : operation === 'read' ? dollars(limit) : 'Limit saved')
  const http = status === 200 ? '200 OK' : String(status)
  set('status', http)
  if (query === 'change') set(customer === 'A' ? 'aLimit' : 'bLimit', dollars(amount))
  set('result', result)
  set('traceTitle', 'Request trace')
  set('response', http + ' · ' + result)
  byId('response').className = status === 200 ? 'pass' : 'issue'
  set('route', route(trace))
  set('body', JSON.stringify(body, null, 2))

  const validated = status === 200 || status === 403
  const identity = user ? user.role + ' for ' + user.customer : ''
  const validInput = !validated ? '' : amount === null ? 'Customer ' + customer + ' is valid.'
    : dollars(amount) + ' converts to ' + amount.toLocaleString('en-AU') + ' cents.'
  set('validation', validated ? 'Validation passed. ' + validInput
    : status === 401 ? 'No active session. Validation skipped.' : 'Validation failed. ' + body.error)
  set('authorisation', !validated ? 'Authorisation skipped. The API stopped the request.'
    : identity + ' · ' + (status === 403 ? 'Authorisation denied. ' + body.error : 'Authorisation passed.'))
  const comparison = amount > limit ? 'exceeds' : amount === limit ? 'equals' : 'is below'
  set('rule', body.review ? dollars(amount) + ' ' + comparison + ' the ' + dollars(limit) + ' limit. '
    + (body.review === 'Senior' ? 'It needs senior review.' : 'It needs standard review.') : '')
  set('access', !query ? 'No query ran. Both limits are unchanged.'
    : query === 'read' ? 'Read the ' + dollars(limit) + ' limit for customer ' + customer + '.'
    : 'Saved ' + dollars(amount) + ' for customer ' + customer + ' only.')
  byId('query').hidden = !query
  const bindings = query ? "-- @customer = '" + params.customer + "'"
    + (query === 'change' ? ', @limit = ' + params.limit : '') : ''
  set('sql', query ? queries[query].sql + '\n\n' + bindings : '')
  set('ef', queries[query]?.ef ?? '')
  set('plan', queries[query]?.plan ?? '')
}

function runRequest(event) {
  event?.preventDefault()
  const customer = byId('customer').value
  showTrace(request(store, session(customer), {operation, customer, value: byId('amount').value}))
  if (event && matchMedia('(max-width: 920px)').matches) {
    byId('trace').focus({preventScroll: true})
    byId('trace').scrollIntoView({block: 'start'})
  }
}

function updateVerdict() {
  const remaining = boxes.filter(box => !box.checked).length
  const failure = checks?.find(row => !row.pass)
  const ready = checks && !failure && !remaining
  byId('verdict').className = ready ? 'pass' : failure ? 'issue' : 'note'
  set('verdict', failure ? 'Request changes. ' + (drafts[byId('draft').value].feedback ?? failure.name + ' failed.')
    : !checks ? 'Run the tests before signing off.'
    : remaining ? 'Tests passed. Review ' + remaining + (remaining === 1 ? ' more item.' : ' more items.')
    : 'Review complete. The change is ready for sign-off.')
}

function selectDraft() {
  const draft = drafts[byId('draft').value]
  set('code', 'return ' + draft.condition + '\n    ? Review.Senior\n    : Review.Standard;')
  boxes.forEach(box => { box.checked = false })
  byId('tests').hidden = true
  byId('rows').replaceChildren()
  checks = null
  set('score', '')
  updateVerdict()
}

function testDraft() {
  checks = runChecks(drafts[byId('draft').value])
  const passed = checks.filter(test => test.pass).length
  set('score', passed + ' of ' + checks.length + ' passed')
  byId('score').className = passed === checks.length ? 'pass' : 'issue'
  byId('rows').replaceChildren()
  for (const check of checks) {
    const row = byId('rows').insertRow()
    row.insertCell().textContent = check.name
    row.insertCell().textContent = check.expected
    const actual = row.insertCell()
    actual.textContent = check.actual + (check.pass ? ' · Pass' : ' · Fail')
    actual.className = check.pass ? 'pass' : 'issue'
  }
  byId('tests').hidden = false
  byId('tests').open = passed < checks.length
  updateVerdict()
}

function reset() {
  store = createLimits()
  set('aLimit', dollars(store.read('A')))
  set('bLimit', dollars(store.read('B')))
  amounts = {check: '200.01', change: '250.00'}
  byId('request').reset()
  byId('draft').selectedIndex = 0
  document.querySelectorAll('details').forEach(section => { section.open = false })
  selectOperation()
  runRequest()
  selectDraft()
}

byId('request').addEventListener('input', () => set('traceTitle', 'Last request trace'))
byId('operation').addEventListener('change', selectOperation)
byId('amount').addEventListener('input', event => { amounts[operation] = event.target.value })
byId('request').addEventListener('submit', runRequest)
byId('back').addEventListener('click', () => {
  byId('operation').focus({preventScroll: true})
  byId('request').scrollIntoView({block: 'start'})
})
byId('draft').addEventListener('change', selectDraft)
byId('checklist').addEventListener('change', updateVerdict)
byId('run').addEventListener('click', testDraft)
byId('reset').addEventListener('click', reset)
reset()
