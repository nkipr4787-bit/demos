// Maps store orders to accounting invoices and holds records that fail a check.
export const CUSTOMERS = { 'WEB-1001': 'ACC-501', 'WEB-1002': 'ACC-502', 'WEB-1003': 'ACC-503' }

export const ORDERS = [
  { id: 'SO-3001', customer: 'WEB-1001', date: '2026-12-18', currency: 'aud', lines: [{ sku: 'A-10', qty: 2, price: 45 }, { sku: 'B-22', qty: 1, price: 30 }], total: 120 },
  { id: 'SO-3002', customer: 'WEB-1002', date: '2026-12-18', currency: 'AUD', lines: [{ sku: 'C-07', qty: 3, price: 19.95 }], total: 59.85 },
  { id: 'SO-3003', customer: 'WEB-1009', date: '2026-12-19', currency: 'AUD', lines: [{ sku: 'A-10', qty: 1, price: 45 }], total: 45 },
  { id: 'SO-3004', customer: 'WEB-1003', date: '2026-12-19', currency: 'AUD', lines: [{ sku: 'D-40', qty: 4, price: 12.5 }], total: 55 },
  { id: 'SO-3005', customer: 'WEB-1001', date: '18/12/2026', currency: 'AUD', lines: [{ sku: 'B-22', qty: 2, price: 30 }], total: 60 },
]

const round = n => Math.round(n * 100) / 100

export function mapOrder(o, customers = CUSTOMERS) {
  return {
    invoiceRef: o.id.replace('SO-', 'INV-'),
    accountCode: customers[o.customer] || null,
    invoiceDate: o.date,
    currency: String(o.currency || '').toUpperCase(),
    lines: o.lines.map(l => ({ item: l.sku, quantity: Number(l.qty), unitPrice: Number(l.price), amount: round(l.qty * l.price) })),
    sourceTotal: Number(o.total),
  }
}

export function validate(inv, source) {
  const issues = []
  if (!inv.accountCode) issues.push(`No account code for customer ${source.customer}`)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(inv.invoiceDate)) issues.push(`Date ${inv.invoiceDate} is not YYYY-MM-DD`)
  if (inv.lines.some(l => !(l.quantity > 0))) issues.push('A line has no quantity')
  const sum = round(inv.lines.reduce((t, l) => t + l.amount, 0))
  if (sum !== round(inv.sourceTotal)) issues.push(`Lines add to ${sum.toFixed(2)} but the order total is ${round(inv.sourceTotal).toFixed(2)}`)
  return { issues, sum, ok: issues.length === 0 }
}

export function syncOrders(orders, customers = CUSTOMERS) {
  const seen = new Set()
  return orders.map(o => {
    const invoice = mapOrder(o, customers)
    const { issues, sum } = validate(invoice, o)
    if (seen.has(o.id)) issues.push(`Order ${o.id} was already synced`)
    seen.add(o.id)
    return { order: o, invoice, sum, issues, status: issues.length ? 'held' : 'ready' }
  })
}
