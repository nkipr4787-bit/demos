import {tickets, tasks, initial, verify, effort, handoff} from './repo/pilot.mjs'

const el = id => document.getElementById(id)
const text = (id, value) => { el(id).textContent = value }
const fields = ['usualReview', 'brief', 'review', 'rework']
let records, ticket, state

function cell(row, value, heading = false) {
  const node = document.createElement(heading ? 'th' : 'td')
  if (heading) node.scope = 'row'
  if (value instanceof Node) node.append(value)
  else node.textContent = value
  row.append(node)
  return node
}

function showEffort() {
  const count = state.owners.filter(owner => owner === 'Devin').length
  text('count', count + ' of ' + tasks.length)
  for (const name of fields.slice(1)) el(name).disabled = !count
  const total = effort(state)
  const accepted = state.decision === 'accept'
  const held = state.decision === 'reject' || (state.trace && !state.trace.ready)
  const isLoss = total?.saved < 0
  text('netLabel', isLoss ? 'Est. extra time' : accepted ? 'Net time saved' : 'Potential saving')
  for (const name of ['manual', 'pilot', 'saved']) {
    text(name, total ? Math.abs(total[name]) + ' min' : '—')
  }
  el('math').classList.toggle('fail', !total)
  if (!total) {
    text('math', 'Enter whole minutes from 0 to 999 in each active field.')
    return
  }
  if (!count) {
    text('math', 'The engineer keeps all three tasks and the usual review. No time saved.')
    return
  }
  if (held && !isLoss) {
    text('saved', 'On hold')
    text('math', 'No saving credited. Include rework and check the revised fix.')
    return
  }
  const net = isLoss ? -total.saved + ' min extra' :
    total.saved + (accepted ? ' min saved' : ' min if accepted')
  text('math', total.manual + ' min − ' + total.pilot + ' min = ' + net + '.')
}

function showBrief() {
  text('briefText', handoff(ticket, state))
  el('copy').hidden = !state.owners.includes('Devin')
  text('copied', '')
}

function amount(value) {
  if (Array.isArray(value)) return value.length ? value.join(', ') : 'None'
  if (ticket.unit === 'date') {
    return new Date(value + 'T00:00:00Z').toLocaleDateString('en-AU', {
      day:'numeric', month:'short', timeZone:'UTC'
    })
  }
  return String(value)
}

function showTrace() {
  const trace = state.trace
  el('checks').replaceChildren()
  ticket.checks.forEach(({name, expected}, i) => {
    const row = el('checks').insertRow()
    const label = cell(row, name, true)
    const target = document.createElement('small')
    target.textContent = 'Expect ' + amount(expected)
    label.append(target)
    for (const phase of ['before', 'after']) {
      if (!trace) {
        cell(row, '—')
        continue
      }
      const {actual, pass} = trace.rows[i][phase]
      const result = cell(row, amount(actual))
      const status = document.createElement('small')
      status.className = pass ? 'pass' : 'fail'
      status.textContent = pass ? 'Pass' : 'Fail'
      result.append(status)
    }
  })
  el('result').className = trace ? (trace.ready ? 'pass' : 'fail') : ''
  let feedback = 'Run both versions to check the fix.'
  if (trace) {
    if (!trace.reproduced) feedback = 'The test missed the original bug. Revise the test.'
    else if (!trace.passed) feedback = 'Hold the fix. ' + trace.rows.filter(r => !r.after.pass).map(r => r.name).join(', ') + ' failed after the change.'
    else feedback = 'Bug reproduced. All checks pass after the fix.'
  }
  text('result', feedback)
  el('decision').hidden = !trace?.ready || state.decision === 'reject'
  text('verdict', {
    accept: 'Fix accepted for this pilot. Merge stays with the engineer.',
    reject: 'Changes requested. Add any rework time and rerun the checks.'
  }[state.decision] || '')
  showEffort()
}

function invalidate() {
  state.trace = null
  state.decision = ''
  showTrace()
}

function showTicket() {
  ticket = tickets[el('ticket').selectedIndex]
  state = records[ticket.id]
  for (const field of ['title', 'report']) text(field, ticket[field])
  text('reviewNote', ticket.review)
  text('unit', 'Check · ' + ticket.unit)
  text('oldCode', formatCode(ticket.before))
  text('newCode', formatCode(ticket.changes[state.change].run))
  text('inputs', ticket.checks.map(c => c.name + '\n' + JSON.stringify(c.input)).join('\n\n'))
  el('change').replaceChildren(...ticket.changes.map((change, i) => new Option(change.label, i)))
  el('change').selectedIndex = state.change
  el('tasks').replaceChildren()
  tasks.forEach((task, i) => {
    const row = el('tasks').insertRow()
    const owner = document.createElement('select')
    owner.setAttribute('aria-label', 'Owner · ' + task)
    owner.append(new Option('Devin'), new Option('Engineer'))
    owner.value = state.owners[i]
    owner.onchange = () => {
      state.owners[i] = owner.value
      invalidate()
      showBrief()
    }
    const minutes = document.createElement('input')
    Object.assign(minutes, {type:'number', min:'0', max:'999', required:true, inputMode:'numeric'})
    minutes.setAttribute('aria-label', 'Usual minutes · ' + task)
    minutes.value = Number.isNaN(state.minutes[i]) ? '' : state.minutes[i]
    minutes.oninput = () => {
      state.minutes[i] = minutes.valueAsNumber
      showEffort()
    }
    cell(row, task, true)
    cell(row, owner)
    cell(row, minutes)
  })
  for (const name of fields) {
    el(name).value = Number.isNaN(state[name]) ? '' : state[name]
    el(name).oninput = () => {
      state[name] = el(name).valueAsNumber
      showEffort()
    }
  }
  showBrief()
  showTrace()
}

// Display the functions that will actually run, with their module indentation removed.
function formatCode(fn) {
  const code = fn.toString()
  const indent = code.match(/\n( +)\}$/)?.[1]
  return indent ? code.replaceAll('\n' + indent, '\n') : code
}

el('change').onchange = () => {
  state.change = el('change').selectedIndex
  text('newCode', formatCode(ticket.changes[state.change].run))
  invalidate()
}
el('run').onclick = () => {
  state.trace = verify(ticket, state.change)
  state.decision = ''
  showTrace()
}
el('approve').onclick = () => decide('accept')
el('reject').onclick = () => decide('reject')
function decide(decision) {
  if (!state.trace?.ready) return
  state.decision = decision
  showTrace()
}

el('copy').onclick = async () => {
  const brief = el('briefText')
  try {
    await navigator.clipboard.writeText(brief.textContent)
    text('copied', 'Brief copied.')
  } catch {
    window.getSelection().selectAllChildren(brief)
    text('copied', 'Brief selected. Use Copy to save it.')
  }
}

function reset() {
  records = Object.fromEntries(tickets.map(t => [t.id, initial(t)]))
  el('ticket').selectedIndex = 0
  for (const details of document.querySelectorAll('details')) details.open = false
  showTicket()
}
el('ticket').append(...tickets.map(t => new Option(t.id + ' · ' + t.name, t.id)))
el('ticket').onchange = showTicket
el('reset').onclick = reset
reset()
