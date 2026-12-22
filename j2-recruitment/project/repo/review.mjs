import {createLimits, request, needsSenior} from './explorer.mjs'

// Each displayed C# expression is paired with its executable browser equivalent.
export const drafts = [
  {
    condition: 'amountCents >= limitCents',
    decide: (amount, limit) => amount >= limit,
    feedback: 'At exactly $200 the draft asks for senior review. Only amounts above the limit need it.'
  },
  {
    condition: 'amountCents > 20000',
    decide: amount => amount > 20000,
    feedback: 'The fixed $200 rule ignores A’s new $250 limit. A’s $200.01 refund needs standard review.'
  },
  {condition: 'amountCents > limitCents', decide: needsSenior}
]

export function runChecks(draft) {
  const store = createLimits()
  const call = (customer, operation, value, role = 'Administrator', account = customer) =>
    request(store, {role, customer: account}, {operation, customer, value}, draft.decide)
  const review = (customer, value) => call(customer, 'check', value).body.review
  const results = []
  function check(name, actual, expected) {
    results.push({name, actual, expected, pass: actual === expected})
  }

  check('At $200.00', review('A', '200.00'), 'Standard')
  check('At $200.01', review('A', '200.01'), 'Senior')
  check('Three decimal places', call('A', 'check', '200.001').status, 400)
  check('Reviewer edits A', call('A', 'change', '250', 'Reviewer').status, 403)
  check('B edits A', call('A', 'change', '250', 'Administrator', 'B').status, 403)
  check('A raises its limit', call('A', 'change', '250').status, 200)
  check('A at $200.01', review('A', '200.01'), 'Standard')
  check('B at $200.01', review('B', '200.01'), 'Senior')
  return results
}
