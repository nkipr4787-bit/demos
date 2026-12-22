import { ORDERS, syncOrders } from './repo/sync.mjs'

const $ = id => document.getElementById(id)
let orders = structuredClone(ORDERS)
const money = n => Number(n).toFixed(2)

function drawOrders() {
  $('orders').innerHTML = orders.map(o =>
    `<tr><td>${o.id}</td><td>${o.customer}</td><td>${o.date}</td><td>${o.lines.map(l => `${l.qty} × ${l.sku}`).join(', ')}</td><td>${money(o.total)}</td></tr>`).join('')
  const pick = $('edit').value
  $('edit').innerHTML = [...new Set(orders.map(o => o.id))].map(id => `<option>${id}</option>`).join('')
  if (pick) $('edit').value = pick
}
function clear() {
  $('verdict').className = 'verdict'
  $('state').textContent = 'Not run yet'
  $('reason').textContent = 'Orders changed. Run the sync again.'
  $('checks').innerHTML = '<tr><td colspan="5">Run the sync to see each invoice.</td></tr>'
}
function run() {
  const results = syncOrders(orders)
  const ready = results.filter(r => r.status === 'ready').length
  const held = results.length - ready
  $('verdict').className = 'verdict ' + (held ? 'hold' : 'ok')
  $('state').textContent = `${ready} ready, ${held} held`
  $('reason').textContent = held ? 'Held records stay out of accounting until they are fixed.' : 'Every record passed.'
  $('checks').innerHTML = results.map(r => {
    const i = r.invoice
    const result = r.status === 'ready' ? 'Ready' : 'Held: ' + r.issues.join('; ')
    return `<tr><td>${i.invoiceRef}</td><td>${i.accountCode || '—'}</td><td>${i.invoiceDate}</td><td>${money(r.sum)}</td><td class="${r.status === 'ready' ? 'pass' : 'hold'}" style="white-space:normal">${result}</td></tr>`
  }).join('')
}
$('run').addEventListener('click', run)
$('dup').addEventListener('click', () => { orders.push(structuredClone(orders[0])); drawOrders(); run() })
$('reset').addEventListener('click', () => { orders = structuredClone(ORDERS); drawOrders(); run() })
$('applyTotal').addEventListener('click', () => {
  const v = Number($('newTotal').value)
  if (!Number.isFinite(v) || $('newTotal').value === '') return
  for (const o of orders) if (o.id === $('edit').value) o.total = v
  drawOrders(); run()
})
drawOrders()
run()
