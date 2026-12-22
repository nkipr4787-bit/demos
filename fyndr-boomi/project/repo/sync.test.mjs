import test from 'node:test'
import assert from 'node:assert/strict'
import { ORDERS, mapOrder, syncOrders } from './sync.mjs'

test('maps order fields to invoice fields', () => {
  const inv = mapOrder(ORDERS[0])
  assert.equal(inv.invoiceRef, 'INV-3001')
  assert.equal(inv.accountCode, 'ACC-501')
  assert.equal(inv.currency, 'AUD')
})
test('clean orders are ready', () => {
  const r = syncOrders(ORDERS)
  assert.equal(r[0].status, 'ready')
  assert.equal(r[1].status, 'ready')
})
test('missing customer code holds the record', () => {
  assert.match(syncOrders(ORDERS)[2].issues[0], /No account code/)
})
test('lines that do not add to the total hold the record', () => {
  assert.match(syncOrders(ORDERS)[3].issues[0], /Lines add to 50.00/)
})
test('a date in the wrong format holds the record', () => {
  assert.match(syncOrders(ORDERS)[4].issues[0], /not YYYY-MM-DD/)
})
test('a repeated order is held as a duplicate', () => {
  const r = syncOrders([ORDERS[0], ORDERS[0]])
  assert.equal(r[1].status, 'held')
  assert.match(r[1].issues[0], /already synced/)
})
