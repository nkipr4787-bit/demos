// Event IDs are stable across webhook retries. A sequence belongs to one order.
export const stages = ['Awaiting pickup', 'Picked up', 'In transit', 'Delivered']
const codes = ['ready', 'picked_up', 'in_transit', 'delivered']

function scan(order, seq, time, status) {
  const body = {
    event_id: `evt_${order.id}_${seq}`, order_id: order.id,
    retailer: order.retailer, store: order.store, carrier: order.carrier,
    sequence: seq, status: codes[seq], scanned_at: `2026-12-22T${time}:00+11:00`
  }
  return { body, attempts: [status] }
}

export function createBoard() {
  // Store acknowledgement sequence, followed by carrier scan times.
  const records = [
    [4821,'A','04','01',0,'09:02','09:14'],
    [4822,'B','17','02',2,'08:45','09:01','09:12'],
    [4823,'A','09','03',0,'09:04','09:08','09:15'],
    [4824,'C','12','01',3,'08:23','08:33','08:48','09:05'],
    [4825,'B','11','02',0,'09:12'],
    [4826,'C','07','03',1,'08:54','09:09'],
    [4827,'A','04','01',2,'08:34','08:43','09:03','09:16'],
    [4828,'B','17','02',0,'09:15']
  ]
  const orders = records.map(([id,retailer,store,carrier,ack,...times]) => {
    const order = { id, retailer, store, carrier, ack }
    order.events = times.map((time,i) => scan(order,i,time,i<=ack ? 200 : i===ack+1 ? 503 : 409))
    return order
  })
  return { orders, cursor:0, log:[] }
}

export function current(order) {
  return order.events.length - 1
}
export function pending(order) {
  return current(order) - order.ack
}
export function filterOrders(board, carrier, status) {
  return board.orders.filter(o => {
    if (carrier && o.carrier !== carrier) return false
    if (status === 'mismatch') return pending(o)>0
    if (status === 'matched') return !pending(o)
    return !status || status === stages[o.ack]
  })
}

export function replay(order, seq) {
  const event = order.events[seq]
  if (!event || event.body.sequence !== seq || event.body.order_id !== order.id) {
    throw new Error('Unknown event for this order')
  }
  if (seq <= order.ack) {
    event.attempts.push(200)
    return 'Already applied. The store status is unchanged.'
  }
  if (seq > order.ack + 1) {
    event.attempts.push(409)
    return `Sequence gap. Replay ${stages[order.ack+1]} first.`
  }
  order.ack = seq
  event.attempts.push(200)
  return `Store updated to “${stages[seq]}”.`
}

export function reconcile(order) {
  const count = pending(order)
  for (let seq=order.ack+1; seq<=current(order); seq++) replay(order,seq)
  return count ? `Applied ${count} missed ${count===1?'event':'events'} in order. Store and carrier match.`
               : 'Store and carrier already match.'
}

// Advance a local Melbourne dispatch shift, one carrier scan per tick.
export const feed = [
  [4825,200], [4826,503], [4828,200], [4822,200],
  [4821,200], [4825,503], [4823,200], [4828,200],
  [4821,200], [4826,200], [4825,200], [4828,503]
]
export function advance(board) {
  if (board.cursor >= feed.length) return null
  const [id,code] = feed[board.cursor++]
  const order = board.orders.find(o => o.id===id)
  const seq = current(order)+1
  const status = pending(order) ? 409 : code
  const event = scan(order,seq,'09:'+(16+board.cursor),status)
  order.events.push(event)
  if (status===200) order.ack = seq
  return {order, event, status}
}
