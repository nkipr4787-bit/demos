export const states = ['ACT', 'NSW', 'NT', 'QLD', 'SA', 'TAS', 'VIC', 'WA'] as const
export const categories = ['Coffee', 'Cereal', 'Pasta', 'Pet food'] as const
type State = typeof states[number]
type Category = typeof categories[number]
type Purchase = [daysAgo: number, category: Category, cents: number]
export type Shopper = { id: string, state: State, optIn: boolean, purchases: Purchase[] }
export type Rules = {
  name: string
  state: State | 'All'
  category: Category
  days: number
  minimum: number
  control: number
}
export const initial: Rules = {
  name: 'Coffee buyers', state: 'All', category: 'Coffee', days: 30, minimum: 2, control: 10
}
export const empty: Rules = { ...initial, days: 7, minimum: 5 }

// Reject incomplete feeds instead of displaying a misleading estimate.
export function readShoppers(data: unknown): Shopper[] {
  if (!Array.isArray(data) || data.length === 0) throw new Error('Missing records')
  const ids = new Set<string>()
  for (const shopper of data) {
    if (!shopper || typeof shopper.id !== 'string' || !/^S\d+$/.test(shopper.id)
      || ids.has(shopper.id) || !states.includes(shopper.state)
      || typeof shopper.optIn !== 'boolean' || !Array.isArray(shopper.purchases))
      throw new Error('Invalid shopper')
    ids.add(shopper.id)
    for (const row of shopper.purchases) {
      if (!Array.isArray(row) || row.length !== 3 || !Number.isInteger(row[0])
        || row[0] < 0 || row[0] >= 90 || !categories.includes(row[1])
        || !Number.isSafeInteger(row[2]) || row[2] < 0) throw new Error('Invalid purchase')
    }
  }
  return data
}

export function estimate(records: Shopper[], rules: Rules) {
  const { state, category, days, minimum, control } = rules
  let local = 0, buyers = 0, matched = 0, priorBuyers = 0, priorCents = 0
  const ids: string[] = []
  for (const shopper of records) {
    if (state !== 'All' && shopper.state !== state) continue
    local++
    let current = 0, prior = 0, cents = 0
    for (const [age, product, price] of shopper.purchases) {
      if (product !== category) continue
      if (age < days) current++
      else if (age < days + 30) { prior++; cents += price }
    }
    if (current > 0) buyers++
    if (current < minimum) continue
    matched++
    if (!shopper.optIn) continue
    ids.push(shopper.id)
    if (prior > 0) priorBuyers++
    priorCents += cents
  }
  // The neutral IDs were assigned independently of the purchase history.
  // Fix the order so reordering the input cannot move shoppers between groups.
  ids.sort()
  const eligible = ids.length
  const held = Math.round(eligible * control / 100)
  return {
    rules: { ...rules },
    totals: {
      total: records.length, local, buyers, matched, eligible, control: held, reach: eligible - held,
      priorBuyers, priorCents,
      priorRate: eligible ? 100 * priorBuyers / eligible : null,
      averageCents: eligible ? Math.round(priorCents / eligible) : null
    },
    audience: ids.slice(held), comparison: ids.slice(0, held)
  }
}

export type Estimate = ReturnType<typeof estimate>
export type Totals = Estimate['totals']
export function explainZero(totals: Totals) {
  if (!totals.local) return 'No shoppers in this state or territory. Try all locations.'
  if (!totals.buyers) return 'Nobody bought this category in that period. Try a longer period.'
  if (!totals.matched) return 'Nobody bought that often. Lower the minimum or extend the period.'
  if (!totals.eligible) return 'No matching shoppers opted in. Try a wider audience.'
  return ''
}

export function validate(rules: Rules, totals: Totals, names: string[]) {
  const name = rules.name.trim()
  const used = names.some(n => n.toLowerCase() === name.toLowerCase())
  return [
    { label: 'Segment name', issue: !name ? 'Enter a name.' : used ? 'Choose a new name.' : '' },
    { label: 'Estimated reach', issue: totals.reach < 20 ? 'Reach at least 20 shoppers.' : '' },
    { label: 'Control group', issue: totals.control < 5 ? 'Set aside at least 5 shoppers.' : '' }
  ]
}

export function publish(rules: Rules, records: Shopper[], checked: Estimate | null, names: string[]) {
  if (!checked) throw new Error('Run checks before publishing.')
  const current = estimate(records, rules)
  if (JSON.stringify(checked) !== JSON.stringify(current)
    || validate(rules, current.totals, names).some(check => check.issue))
    throw new Error('Review the audience and run checks again.')
  return { ...current, rules: { ...rules, name: rules.name.trim() } }
}
