import {checkOrders, matches, metrics, changeApi, repair, incidents, csv} from './repo/monitor.mjs';

const el = id => document.getElementById(id);
const money = cents => '$' + (cents / 100).toFixed(2);
const counts = (n, word) => n + ' ' + word + (n === 1 ? '' : 's');
const titles = ['GTM web vs server', 'GA4 purchases', 'Pixel vs API IDs', 'BigQuery rows'];
let originals, records, selection, visible;

function describe(r) {
  if (r.failed) return ['Cloud Run returned HTTP ' + r.http + '. The server missed this purchase. Replay it after recovery.', 'Replay request'];
  if (!r.checks.gtm) return ['The server ID differs from the GTM web ID. Preserve the browser ID through the server container.', 'Align GTM IDs'];
  if (r.ga4 > 1) return ['Two GA4 requests share transaction_id ' + r.id + '. Remove the second trigger and check the raw sends again.', 'Remove duplicate'];
  if (!r.ga4) return ['GA4 has no purchase request for this transaction.', 'Restore purchase'];
  if (!r.checks.ga4) return ['GA4 received ' + money(r.ga4_cents) + ' for a ' + money(r.cents) + ' order. Map the value from the data layer.', 'Correct value'];
  if (!r.ads && r.api) return ['An advertising event was sent without consent. Block this route.', 'Block API send'];
  if (r.other) return ['This event ID is also used on order ' + r.other + '. Each order needs its own ID.', r.api === r.web ? 'Inspect ' + r.other : 'Use browser ID'];
  if (r.checks.api === false) return ['The Pixel and Conversion API use different IDs for one sale. The platform could count it twice.', 'Use browser ID'];
  if (r.bq > 1) return ['BigQuery contains two copies of this order. Keep one row for the transaction.', 'Remove extra row'];
  if (!r.bq) return ['The server accepted this purchase. Its BigQuery row is missing. Backfill only this order.', 'Backfill row'];
  return [r.ads ? 'Both tags share one ID. The GA4 value and BigQuery row match the order.' :
    'Advertising consent was withheld. Both ad sends were skipped as expected.', ''];
}

function showTrace(r) {
  el('trace').hidden = !r;
  if (!r) return;
  const [reason, action] = describe(r);
  el('order').textContent = 'Order ' + r.id + ' · ' + money(r.cents);
  el('diagnosis').textContent = reason;
  const path = [
    ['GTM web', r.web, true],
    ['Server-side GTM', r.server || 'No receipt', r.checks.gtm],
    ['GA4 · ' + r.id, counts(r.ga4, 'send') + ' · ' + money(r.ga4_cents), r.checks.ga4],
    ['Browser Pixel', r.ads ? r.web : 'Withheld', true],
    ['Conversion API', r.api || (r.ads ? 'No send' : 'Withheld'), r.checks.api !== false],
    ['BigQuery', counts(r.bq,'row'), r.checks.bq]
  ];
  el('path').replaceChildren();
  for (const [key, value, pass] of path) {
    const dt = document.createElement('dt'), dd = document.createElement('dd');
    dt.textContent = key;
    dd.textContent = value;
    if (!pass) dd.className = 'issue';
    el('path').append(dt,dd);
  }
  el('fix').textContent = action;
  el('fix').hidden = !action;
  el('undo').hidden = records[selection] === originals[selection];
  el('editor').hidden = !r.ads || !r.server;
  el('event').value = r.api || '';
  el('error').textContent = '';
}

function showLog() {
  const items = incidents(originals,visible).filter(i =>
    (!el('service').value || i.service === el('service').value) && (!el('unresolved').checked || i.open));
  el('incidents').innerHTML = items.map(i => `
    <tr><th scope="row"><button class="link" data-id="${i.id}">${i.id}</button></th>
    <td>${i.service}<span class="narrow">${i.detail}</span></td><td class="wide">${i.detail}</td>
    <td class="${i.open ? 'issue' : 'pass'}">${i.open ? 'Open' : i.result}</td></tr>`).join('') ||
    '<tr><td colspan="4">No incidents match these filters.</td></tr>';
}

function render(message='', retain=false) {
  visible = checkOrders(records).filter(r => r.time.startsWith(el('window').value));
  const rows = visible.filter(r => matches(r,el('filter').value));
  if (!retain && !rows.some(r => r.id === records[selection]?.id)) {
    selection = records.findIndex(r => r.id === rows[0]?.id);
  }
  el('metrics').innerHTML = metrics(visible).map(([n,total],i) => `
    <div>${titles[i]}<strong>${n}<span> / ${total}</span></strong>
    <div class="bar"><div style="width:${total ? 100*n/total : 0}%"></div></div></div>`).join('');
  const open = visible.filter(r => !r.ok).length;
  const state = open ? counts(open,'order') + (open === 1 ? ' needs' : ' need') + ' review.' : 'All orders match.';
  el('summary').textContent = message + state + ' Ads withheld on ' + counts(visible.filter(r => !r.ads).length, 'order') + '.';
  el('rows').innerHTML = rows.map(r => {
    const active = records[selection]?.id === r.id;
    return `<tr class="${active ? 'selected' : ''}">
      <th scope="row"><button class="link" aria-pressed="${active}" data-id="${r.id}">${r.id}</button></th>
      <td>${r.time}</td><td class="wide">${r.web}</td><td class="wide">${r.server || 'Missing'}</td>
      <td class="${r.ok ? 'pass' : 'issue'}">${r.finding}</td></tr>`;
  }).join('') || '<tr><td colspan="5">No orders match this filter.</td></tr>';
  showTrace(visible.find(r => r.id === records[selection]?.id));
  showLog();
}

function selectOrder(id, fromLog=false) {
  if (fromLog) el('filter').value = 'all';
  selection = records.findIndex(r => r.id === id);
  render();
  if (fromLog || matchMedia('(max-width: 920px)').matches) {
    el('trace').focus({preventScroll:true});
    el('trace').scrollIntoView({block:'start'});
  } else {
    el('rows').querySelector('[aria-pressed=true]').focus({preventScroll:true});
  }
}

function apply(row, message) {
  records[selection] = row;
  render('Order ' + row.id + ' ' + message + '. ', true);
  el('trace').focus({preventScroll:true});
}

el('fix').onclick = () => {
  const r = records[selection];
  const current = visible.find(v => v.id === r.id);
  if (current.other && r.api === r.web && !current.failed && current.checks.gtm && current.checks.ga4) {
    el('window').value = '';
    el('filter').value = 'all';
    selectOrder(current.other);
  } else apply(repair(r), 'rechecked');
};
el('undo').onclick = () => apply(originals[selection], 'restored');
el('editor').onsubmit = e => {
  e.preventDefault();
  try {
    apply(changeApi(records[selection],el('event').value),'rechecked');
  } catch (error) {
    el('error').textContent = error.message;
    el('event').focus();
  }
};
el('back').onclick = () => {
  el('filter').focus({preventScroll:true});
  el('orders').scrollIntoView({block:'start'});
};
for (const id of ['rows','incidents']) {
  el(id).onclick = event => {
    const button = event.target.closest('tr')?.querySelector('button');
    if (button) selectOrder(button.dataset.id, id === 'incidents');
  };
}
el('window').onchange = el('filter').onchange = () => render();
el('service').onchange = el('unresolved').onchange = showLog;
el('export').onclick = () => {
  const url = URL.createObjectURL(new Blob([csv(visible)],{type:'text/csv;charset=utf-8'}));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'purchase-checks-2026-12-18.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url),1000);
};

function reset() {
  records = originals.slice();
  selection = 0;
  for (const id of ['window','filter','service']) el(id).selectedIndex = 0;
  el('unresolved').checked = false;
  el('guide').open = false;
  render();
}

try {
  const response = await fetch('orders.json');
  if (!response.ok) throw Error(response.statusText);
  originals = await response.json();
  reset();
  el('reset').onclick = reset;
  el('reset').disabled = el('export').disabled = false;
  el('loading').hidden = true;
  el('monitor').hidden = false;
} catch {
  el('loading').textContent = 'The order records could not load. Refresh the page to retry.';
}
