// API input is decimal text. The service and repository only handle whole cents.
export function cents(value) {
  if (typeof value !== 'string' || !/^\d{1,6}(?:\.\d{1,2})?$/.test(value)) return null
  const [dollars, fraction = ''] = value.split('.')
  const total = Number(dollars) * 100 + Number(fraction.padEnd(2, '0'))
  return total > 0 ? total : null
}

export const queries = {
  read: {
    sql: `SELECT LimitCents
FROM ApprovalLimits
WHERE CustomerId = @customer;`,
    ef: `await db.ApprovalLimits
    .Where(x =>
        x.CustomerId == customer)
    .Select(x => x.LimitCents)
    .SingleAsync(ct);`,
    plan: 'With CustomerId as the clustered primary key, look for a seek on @customer. Compare rows read with rows returned. A scan can cost less on a small table.'
  },
  change: {
    sql: `UPDATE ApprovalLimits
SET LimitCents = @limit
WHERE CustomerId = @customer;`,
    ef: `await db.ApprovalLimits
    .Where(x =>
        x.CustomerId == customer)
    .ExecuteUpdateAsync(s =>
        s.SetProperty(
            x => x.LimitCents,
            limit), ct);`,
    plan: 'Check for a clustered index seek on CustomerId and one affected row. If SQL Server scans the table, compare the parameter and column types.'
  }
}

// In memory, CustomerId is the key. The trace describes the corresponding SQL.
export function createLimits() {
  const rows = new Map([['A', 20000], ['B', 20000]])
  return {
    read(customer) {
      return rows.get(customer)
    },
    change(customer, limit) {
      if (!rows.has(customer)) throw new Error('Unknown customer')
      rows.set(customer, limit)
    }
  }
}

export function needsSenior(amountCents, limitCents) {
  return amountCents > limitCents
}

// The service authorises a validated request before using the repository.
// The signed-in customer and role come from the caller's session, outside the body.
function serve(store, user, {operation, customer, amount}, decide) {
  if (customer !== user.customer) {
    return {error: 'You can only access your own customer’s settings.'}
  }
  if (user.role !== 'Administrator' && (user.role !== 'Reviewer' || operation === 'change')) {
    return {error: 'Only an administrator can change the limit.'}
  }
  if (operation === 'change') {
    store.change(customer, amount)
    return {query: 'change', params: {customer, limit: amount}, body: {limitCents: amount}}
  }

  const limit = store.read(customer)
  const body = operation === 'read'
    ? {limitCents: limit}
    : {review: decide(amount, limit) ? 'Senior' : 'Standard'}
  return {query: 'read', params: {customer}, limit, body}
}

export function request(store, user, {operation, customer, value}, decide = needsSenior) {
  const trace = {operation, customer, user, value}
  if (!user) {
    return {...trace, status: 401, body: {error: 'Sign in before sending a request.'}}
  }
  if (!['check', 'read', 'change'].includes(operation) || !['A', 'B'].includes(customer)) {
    return {...trace, status: 400, body: {error: 'Choose a request and customer A or B.'}}
  }
  const amount = operation === 'read' ? null : cents(value)
  if (operation !== 'read' && amount === null) {
    return {...trace, status: 400, body: {error: 'Enter 0.01 to 999999.99 without a dollar sign or commas. Use at most two decimal places.'}}
  }
  const result = serve(store, user, {operation, customer, amount}, decide)
  if (result.error) {
    return {...trace, amount, status: 403, body: result}
  }
  return {...trace, amount, status: 200, ...result}
}
