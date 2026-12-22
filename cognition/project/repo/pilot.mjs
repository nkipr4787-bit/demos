// Each ticket runs the same assertions against the original and either change.
// The first check reproduces the report. The others protect existing behaviour.
export const tickets = [
  {
    id: 'RF-142', name: 'Duplicate refund',
    title: 'A retry issues two refunds',
    report: 'A $40 refund times out. The app retries request R8. The customer should receive $40 once.',
    review: 'Check that two different requests for $40 still produce two refunds.',
    minutes: [10, 20, 30], owners: ['Devin', 'Devin', 'Engineer'],
    before: requests => requests.length,
    changes: [
      {
        label: 'Count each request ID once',
        run: requests => new Set(requests.map(r => r.id)).size
      },
      {
        label: 'Count each amount once',
        run: requests => new Set(requests.map(r => r.amount)).size
      }
    ],
    checks: [
      {name: 'Retry R8', input: [{id:'R8',amount:40},{id:'R8',amount:40}], expected: 1},
      {name: 'R8 and R9, both $40', input: [{id:'R8',amount:40},{id:'R9',amount:40}], expected: 2},
      {name: 'No requests', input: [], expected: 0}
    ],
    unit: 'refunds'
  },
  {
    id: 'BK-307', name: 'Sydney booking date',
    title: 'A booking appears a day early',
    report: 'A Sydney booking for 12.15 am on 11 January appears on 10 January. The calendar groups bookings by UTC date.',
    review: 'Check the Sydney date in winter, when the offset is ten hours.',
    minutes: [15, 25, 20], owners: ['Engineer', 'Devin', 'Devin'],
    before: utc => utc.slice(0, 10),
    changes: [
      {
        label: 'Use Sydney’s time zone',
        run: utc => new Intl.DateTimeFormat('sv-SE', {
          timeZone: 'Australia/Sydney'
        }).format(new Date(utc))
      },
      {
        label: 'Always add 11 hours',
        run: utc => new Date(Date.parse(utc) + 11 * 3600000).toISOString().slice(0, 10)
      }
    ],
    checks: [
      {name:'Summer midnight', input:'2026-01-10T13:15:00Z', expected:'2026-01-11'},
      {name:'Winter evening', input:'2026-07-10T13:15:00Z', expected:'2026-07-10'},
      {name:'Daytime booking', input:'2026-04-14T03:00:00Z', expected:'2026-04-14'}
    ],
    unit: 'date'
  },
  {
    id: 'SR-805', name: 'Missing search result',
    title: 'Page two skips a result',
    report: 'A search returns five matches. At two per page, the next page starts at result 4. It should show results 3 and 4.',
    review: 'Check that changing the page size keeps every result in order.',
    minutes: [5, 15, 15], owners: ['Devin', 'Devin', 'Devin'],
    before: ({rows, page, size}) => {
      const start = (page - 1) * (size + 1)
      return rows.slice(start, start + size)
    },
    changes: [
      {
        label: 'Use the selected page size',
        run: ({rows, page, size}) => {
          const start = (page - 1) * size
          return rows.slice(start, start + size)
        }
      },
      {
        label: 'Advance two rows per page',
        run: ({rows, page}) => rows.slice((page - 1) * 2, page * 2)
      }
    ],
    checks: [
      {name: 'Second page', input:{rows:[1,2,3,4,5], page:2, size:2}, expected:[3,4]},
      {name: 'Three per page', input:{rows:[1,2,3,4,5], page:1, size:3}, expected:[1,2,3]},
      {name: 'No matches', input:{rows:[], page:1, size:2}, expected:[]}
    ],
    unit: 'result IDs'
  }
]

export const tasks = ['Reproduce the bug', 'Write the regression test', 'Prepare the fix']

export function verify(ticket, change) {
  const run = ticket.changes[change].run
  const rows = ticket.checks.map(({name, input, expected}) => {
    function check(fn) {
      const actual = fn(structuredClone(input))
      return {actual, pass: JSON.stringify(actual) === JSON.stringify(expected)}
    }
    return {name, expected, before:check(ticket.before), after:check(run)}
  })
  const reproduced = !rows[0].before.pass
  const passed = rows.every(row => row.after.pass)
  return {rows, reproduced, passed, ready: reproduced && passed}
}

export function initial(ticket) {
  return {
    owners: [...ticket.owners], minutes: [...ticket.minutes],
    usualReview: 10, brief: 5, review: 12, rework: 0,
    change: 0, trace: null, decision: ''
  }
}

export function effort(state) {
  const {owners, minutes, usualReview, brief, review, rework} = state
  const valid = n => Number.isInteger(n) && n >= 0 && n <= 999
  const count = owners.filter(owner => owner === 'Devin').length
  if (![...minutes, usualReview].every(valid) || (count && ![brief, review, rework].every(valid))) return null
  const sum = (a, b) => a + b
  const manual = minutes.reduce(sum, usualReview)
  const kept = minutes.filter((_, i) => owners[i] === 'Engineer').reduce(sum, 0)
  const pilot = count ? kept + brief + review + rework : manual
  return {count, manual, kept, pilot, saved:manual - pilot}
}

export function handoff(ticket, state) {
  const forOwner = owner => tasks.filter((_, i) => state.owners[i] === owner)
  const delegated = forOwner('Devin')
  const retained = forOwner('Engineer')
  if (!delegated.length) return 'The engineer owns every task. No brief is needed.'
  return [
    ticket.id + ' · ' + ticket.title, ticket.report, '',
    'For Devin', ...delegated.map(task => '• ' + task + '.'),
    ...(!delegated.includes(tasks[2]) ? ['Leave the implementation unchanged.'] : []),
    'Confirm the expected behaviour for each check (' + ticket.unit + ').',
    ...ticket.checks.map(check => '• ' + JSON.stringify(check.input) + ' → ' + JSON.stringify(check.expected)),
    '', 'For the engineer', ...retained.map(task => '• ' + task + '.'),
    ticket.review, 'Review the change and decide whether to merge. Devin must stop before merge or deployment.'
  ].join('\n')
}
