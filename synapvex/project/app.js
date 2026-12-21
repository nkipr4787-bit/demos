import { createApi, requestFor, fields, conditions, outcomes, csv } from './repo/refunds.mjs';
import { runTests } from './repo/checks.mjs';

const el = id => document.getElementById(id);
const node = (tag, text, css) => {
  const item = document.createElement(tag);
  item.textContent = text;
  if (css) item.className = css;
  return item;
};
const pageSize = 5;
let api, SQL, schema, entries, selected, offset;
const purchases = new Map();

async function call(path, body) {
  const response = await api.handle(requestFor(path, body));
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
  return data;
}

function drawRows() {
  const rows = el('rows');
  rows.replaceChildren();
  for (const row of entries.slice(offset, offset + pageSize)) {
    const tr = document.createElement('tr');
    const label = node('th', '');
    label.scope = 'row';
    const button = node('button', '#' + row.id, 'link');
    button.setAttribute('aria-label', 'Load check ' + row.id + ' for order ' + row.order_id);
    if (row.id === selected) {
      tr.className = 'selected';
      button.setAttribute('aria-current', 'true');
    }
    tr.addEventListener('click', () => {
      load(row);
      el('order').focus({ preventScroll: true });
      el('request').scrollIntoView({ block: 'nearest' });
    });
    label.append(button);
    tr.append(label, node('td', row.order_id), node('td', row.days, 'wide'),
      node('td', row.completed + ' / ' + row.total), node('td', row.certificate ? 'Issued' : 'None', 'wide'),
      node('td', outcomes[row.outcome], row.outcome === 'within' ? 'pass' : 'issue'));
    rows.append(tr);
  }
  el('newer').disabled = offset === 0;
  el('older').disabled = offset + pageSize >= entries.length;
  el('pages').hidden = entries.length <= pageSize;
  el('page').textContent = (offset + 1) + '–' + Math.min(entries.length, offset + pageSize) + ' of ' + entries.length;
}

async function refresh() {
  const filter = el('filter').value;
  entries = await call('refund-checks' + (filter ? '?outcome=' + filter : ''));
  offset = 0;
  drawRows();
}

function setAddState() {
  const count = el('completed');
  el('add').disabled = !count.validity.valid || count.valueAsNumber >= Number(count.max);
}

function load(row) {
  selected = row.id;
  el('error').textContent = '';
  el('order').value = row.order_id;
  el('days').value = row.days;
  el('completed').max = row.total;
  el('completed').value = row.completed;
  el('certificate').checked = row.certificate;
  setAddState();
  el('response').dataset.state = row.outcome;
  el('outcome').textContent = outcomes[row.outcome];
  const pct = Math.round(1000 * row.completed / row.total) / 10 + '%';
  el('percentage').textContent = pct;
  el('progress').firstElementChild.style.width = pct;
  const tests = conditions(row);
  const reasons = ['More than 30 days have passed.', 'Over 80% of lessons are complete.', 'A certificate has been issued.'];
  el('reason').textContent = row.outcome === 'within' ? 'All three conditions are met.' :
    reasons.filter((_, i) => !tests[i].pass).join(' ');
  el('rules').replaceChildren();
  for (const { name, pass, text } of tests) {
    const value = node('dd', text, pass ? '' : 'fail');
    value.setAttribute('aria-label', text + (pass ? ', passed' : ', failed'));
    el('rules').append(node('dt', name), value);
  }
  el('payload').textContent = JSON.stringify(fields(row), null, 2);
  el('reply').textContent = JSON.stringify(row, null, 2);
  el('exchange').hidden = false;
  drawRows();
}

function pending() {
  setAddState();
  el('error').textContent = '';
  if (selected === null) return;
  selected = null;
  el('outcome').textContent = 'Ready to check';
  el('percentage').textContent = '';
  el('progress').firstElementChild.style.width = '0%';
  el('reason').textContent = 'Run the check to record your changes.';
  el('rules').replaceChildren();
  el('exchange').hidden = true;
  drawRows();
}

async function reset() {
  api?.close();
  api = createApi(SQL, schema);
  purchases.clear();
  // Use the same validation, storage and retrieval as a new request.
  const orders = await call('purchases');
  el('order').replaceChildren();
  for (const order of orders) {
    el('order').add(new Option('Order ' + order.order_id + ' · ' + order.total + ' lessons', order.order_id));
  }
  for (const order of orders.reverse()) {
    purchases.set(order.order_id, await call('refund-checks', fields(order)));
  }
  el('filter').value = '';
  el('report').hidden = true;
  el('exchange').open = el('guide').open = false;
  await refresh();
  load(entries[0]);
}

el('request').addEventListener('submit', async event => {
  event.preventDefault();
  const increment = event.submitter === el('add') ? 1 : 0;
  const request = {
    order_id: Number(el('order').value),
    days: el('days').valueAsNumber,
    completed: el('completed').valueAsNumber + increment,
    certificate: el('certificate').checked
  };
  try {
    const check = await call('refund-checks', request);
    el('filter').value = '';
    await refresh();
    load(check);
    el('response').scrollIntoView({ block: 'nearest' });
  } catch (error) {
    el('error').textContent = error.message;
  }
});
for (const input of document.querySelectorAll('form input')) input.addEventListener('input', pending);
el('order').addEventListener('change', () => load(purchases.get(Number(el('order').value))));
el('filter').addEventListener('change', refresh);
el('newer').addEventListener('click', () => { offset -= pageSize; drawRows(); });
el('older').addEventListener('click', () => { offset += pageSize; drawRows(); });
el('reset').addEventListener('click', reset);
el('export').addEventListener('click', () => {
  const url = URL.createObjectURL(new Blob([csv(entries)], { type: 'text/csv;charset=utf-8' }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'refund-checks.csv';
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
el('tests').addEventListener('click', async () => {
  const results = await runTests(SQL, schema);
  el('test-rows').replaceChildren();
  for (const result of results) {
    const tr = document.createElement('tr');
    tr.append(node('td', result.name), node('td', result.expected),
      node('td', result.actual, result.pass ? 'pass' : 'issue'));
    el('test-rows').append(tr);
  }
  el('report').hidden = false;
  el('score').textContent = results.filter(r => r.pass).length + ' of ' + results.length + ' tests passed';
});
el('hide').addEventListener('click', () => {
  el('report').hidden = true;
  el('tests').focus();
});

try {
  [SQL, schema] = await Promise.all([
    window.initSqlJs({ locateFile: name => new URL('./repo/vendor/' + name, import.meta.url).href }),
    fetch('repo/schema.sql').then(response => {
      if (!response.ok) throw new Error('Missing SQL schema');
      return response.text();
    })
  ]);
  await reset();
  el('loading').hidden = true;
  el('tool').hidden = false;
  el('reset').disabled = el('tests').disabled = false;
} catch (error) {
  el('loading').textContent = 'The SQL log could not open. Reload the page to try again.';
  console.error(error);
}
