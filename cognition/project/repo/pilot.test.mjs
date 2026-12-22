import test from 'node:test'
import assert from 'node:assert/strict'
import {tickets, tasks, initial, verify, effort, handoff} from './pilot.mjs'

const outcomes = [
  [2, 1, 1],
  ['2026-01-10', '2026-01-11', '2026-07-11'],
  [[4,5], [3,4], [1,2]]
]

for (const [i, ticket] of tickets.entries()) {
  test(ticket.id + ' reproduces the bug and preserves both other behaviours', () => {
    const trace = verify(ticket, 0)
    assert.equal(trace.ready, true)
    assert.deepEqual(trace.rows.map(r => r.before.pass), [false, true, true])
    assert.deepEqual(trace.rows.map(r => r.after.pass), [true, true, true])
    assert.deepEqual(trace.rows[0].before.actual, outcomes[i][0])
    assert.deepEqual(trace.rows[0].after.actual, outcomes[i][1])
  })

  test(ticket.id + ' catches a change that fixes only the reported case', () => {
    const trace = verify(ticket, 1)
    assert.equal(trace.ready, false)
    assert.equal(trace.reproduced, true)
    assert.equal(trace.rows[0].after.pass, true)
    assert.equal(trace.rows[1].before.pass, true)
    assert.equal(trace.rows[1].after.pass, false)
    assert.deepEqual(trace.rows[1].after.actual, outcomes[i][2])
  })
}

test('a passing test on both versions cannot establish a fix', () => {
  const ticket = tickets[0]
  const trace = verify({...ticket, before:ticket.changes[0].run}, 0)
  assert.equal(trace.ready, false)
  assert.equal(trace.reproduced, false)
})

test('all ownership combinations include retained labour and the right review cost', () => {
  const ticket = tickets[0]
  for (let mask = 0; mask <= 7; mask++) {
    const state = initial(ticket)
    state.owners = tasks.map((_, i) => mask & (1 << i) ? 'Devin' : 'Engineer')
    const delegated = (mask & 1 ? 10 : 0) + (mask & 2 ? 20 : 0) + (mask & 4 ? 30 : 0)
    const total = effort(state)
    assert.equal(total.manual, 70)
    assert.equal(total.pilot, mask ? 60 - delegated + 5 + 12 : 70)
    assert.equal(total.saved, total.manual - total.pilot)
    assert.equal(handoff(ticket, state).includes('Leave the implementation unchanged.'), !!mask && !(mask & 4))
  }
})

test('review and rework can erase the saving or cause a net loss', () => {
  const state = initial(tickets[0])
  assert.equal(effort(state).saved, 23)
  state.rework = 23
  assert.equal(effort(state).saved, 0)
  state.review = 19
  assert.equal(effort(state).saved, -7)
  state.minutes[0] = 17
  assert.equal(effort(state).saved, 0)
})

test('bad input never produces a time estimate', () => {
  const state = initial(tickets[0])
  for (const invalid of [NaN, Infinity, -1, 1.5, 1000]) {
    assert.equal(effort({...state, review:invalid}), null)
    assert.equal(effort({...state, minutes:[10, invalid, 30]}), null)
  }
})

test('changing assignments and times leaves initial values intact', () => {
  const ticket = tickets[0], state = initial(ticket)
  state.owners[2] = 'Devin'
  state.minutes[0] = 0
  assert.equal(initial(ticket).minutes[0], 10)
  assert.equal(initial(ticket).owners[2], 'Engineer')
  assert.ok(handoff(ticket, state).includes('Review the change'))
})
