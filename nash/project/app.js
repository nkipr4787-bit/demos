import {createBoard, advance, current, feed, filterOrders, pending, reconcile, replay, stages} from './repo/dispatch.mjs'

const $ = id => document.getElementById(id)
const time = e => e.body.scanned_at.slice(11,16)
let board, order, seq, timer
function selectOrder(o) {
  order = o
  seq = o && current(o)
  $('result').textContent = ''
}
function focusPanel(id) {
  if (!matchMedia('(max-width:920px)').matches) return
  $(id).focus({preventScroll:true})
  $(id).scrollIntoView({block:'start'})
}
function metrics() {
  const open = board.orders.filter(o=>pending(o))
  const counts = [
    ['Orders', board.orders.length],
    ['Matched', board.orders.length-open.length],
    ['Mismatches', open.length],
    ['Missed events', open.reduce((n,o)=>n+pending(o),0)]
  ]
  $('metrics').innerHTML = counts.map(([name,n])=>`<div>${name}<strong>${n}</strong></div>`).join('')
}
function orders() {
  const rows = filterOrders(board,$('carrier').value,$('status').value)
  $('empty').hidden = !!rows.length
  $('rows').innerHTML = rows.map(o => `<tr class="${o===order?'selected':''}">
    <th scope="row"><button class="link" data-order="${o.id}" aria-pressed="${o===order}">${o.id}</button>
    <small>Retailer ${o.retailer} · Store ${o.store}</small></th>
    <td>${stages[current(o)]}<small>Carrier ${o.carrier}</small></td>
    <td>${stages[o.ack]}</td>
    <td class="${pending(o)?'issue':'pass'}">${pending(o)?'Mismatch':'Matched'}</td></tr>`).join('')
}
function trace() {
  $('trace').hidden = !order
  if (!order) return
  const gap = pending(order)
  const event = order.events[seq]
  $('order').textContent = 'Order '+order.id
  $('diagnosis').textContent = gap ?
    `Carrier ${order.carrier} recorded “${stages[current(order)]}” at ${time(order.events.at(-1))}. Store ${order.store} still shows “${stages[order.ack]}”.` :
    `Store ${order.store} and carrier ${order.carrier} both show “${stages[order.ack]}”.`
  $('reconcile').disabled = !gap
  $('events').innerHTML = order.events.map((e,i)=>{
    const code = e.attempts.at(-1)
    return `<tr class="${i===seq?'selected':''}">
      <td>${time(e)}</td><th scope="row"><button class="link" data-seq="${i}" aria-pressed="${i===seq}">${stages[i]}</button></th>
      <td class="${code===200?'pass':'issue'}">${code}</td></tr>`
  }).join('')
  $('payload').textContent = JSON.stringify(event.body,null,2)
  $('attempts').textContent = 'HTTP responses in order · '+event.attempts.join(' → ')
}
function log(message) {
  const li=document.createElement('li')
  li.textContent=message
  $('log').prepend(li)
  $('log').parentElement.hidden=false
}
function refresh() {
  metrics()
  orders()
  trace()
}
function filter() {
  const rows = filterOrders(board,$('carrier').value,$('status').value)
  if (!rows.includes(order)) selectOrder(rows[0])
  orders()
  trace()
}
function apply(all) {
  const message = all ? reconcile(order) : replay(order,seq)
  // Keep the repaired order in view when it leaves a filtered list.
  if (!filterOrders(board,$('carrier').value,$('status').value).includes(order)) $('status').value=''
  $('result').textContent = message
  log(`${order.id} · ${all?'Reconcile':order.events[seq].body.event_id} · ${message}`)
  refresh()
}
function pause() {
  clearInterval(timer)
  timer=null
  $('run').textContent='Run feed'
}
function step() {
  const change = advance(board)
  if (!change) return
  const {order:o,event,status}=change
  const message=`${time(event)} · Order ${o.id} · ${stages[current(o)]} · HTTP ${status}`
  $('latest').textContent=message
  log(message)
  if (o===order) {
    seq=current(o)
    $('result').textContent=''
  }
  if (board.cursor===feed.length) {
    pause()
    $('next').disabled=$('run').disabled=true
    $('latest').textContent+=' · End of shift'
  }
  metrics()
  filter()
}
function reset() {
  pause()
  board=createBoard()
  $('next').disabled=$('run').disabled=false
  $('carrier').value=$('status').value=''
  $('log').replaceChildren()
  $('log').parentElement.hidden=true
  $('latest').textContent='09:16 Melbourne · Run the local feed or step through each carrier scan.'
  document.querySelector('details').open=false
  selectOrder(board.orders[0])
  refresh()
}
$('rows').onclick = e => {
  const button=e.target.closest('tr')?.querySelector('button')
  if (!button) return
  selectOrder(board.orders.find(o=>o.id===Number(button.dataset.order)))
  orders()
  trace()
  $('rows').querySelector('[aria-pressed=true]').focus({preventScroll:true})
  focusPanel('trace')
}
$('events').onclick = e => {
  const button=e.target.closest('tr')?.querySelector('button')
  if (!button) return
  seq=Number(button.dataset.seq)
  $('result').textContent=''
  trace()
  $('events').querySelector('[aria-pressed=true]').focus({preventScroll:true})
}
$('carrier').onchange=$('status').onchange=filter
$('clear').onclick=()=>{ $('carrier').value=$('status').value=''; filter(); $('carrier').focus() }
$('next').onclick=step
$('run').onclick=()=>{
  if (timer) return pause()
  $('run').textContent='Pause feed'
  timer=setInterval(step,4000)
  step()
}
$('back').onclick=()=>focusPanel('list')
$('reset').onclick=reset
$('replay').onclick=()=>apply(false)
$('reconcile').onclick=()=>apply(true)
document.addEventListener('visibilitychange',()=>{ if (document.hidden) pause() })
reset()
