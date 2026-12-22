import { createFlow, checks } from './repo/payments.mjs';

const byId = id => document.getElementById(id);
const input = byId('payment');
const amount = byId('amount');
const dollars = new Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD' });
const money = cents => dollars.format(cents / 100);
const initialTrace = ['api', 'queue', 'ledger', 'result'].map(id => byId(id).textContent);
let flow = createFlow();
let nextId = 1043;

function describe(trace) {
  const { id, eventId, entry, cents, api, outcome, added } = trace;
  if (outcome === 'invalid') {
    return ['422 · ' + trace.reason, 'No event created.', 'No charge added.', 'Correct the request and submit again.'];
  }
  if (outcome === 'conflict') {
    return [
      '409 · ' + id + ' already has an amount of ' + money(cents) + '.',
      'No new event. ' + eventId + ' keeps its original amount.',
      'The request for ' + money(trace.requested) + ' was rejected.',
      'Use a new ID for a different payment.'
    ];
  }
  const validation = {
    201: '201 · Accepted ' + id + ' for ' + money(cents) + '.',
    202: '202 · ' + id + ' is already in the queue.',
    200: '200 · Matched the original ' + money(cents) + ' request.',
    null: 'The worker received the event directly. No API request.'
  };
  const events = {
    duplicate: 'No new event. ' + eventId + ' was already processed.',
    pending: eventId + ' is still queued. The worker timed out.',
    redelivered: 'The worker received ' + eventId + ' again.',
    recovered: 'The worker finished the original event ' + eventId + '.'
  };
  const result = {
    posted: 'Payment complete. Retry with the same ID to check for duplicates.',
    lost: 'The app timed out after the charge. Retry the payment.',
    pending: 'The payment is pending. Retry to finish the queued event.',
    recovered: 'The queued payment went through once.',
    duplicate: 'Duplicate payment blocked. The total is unchanged.',
    redelivered: 'Duplicate event blocked. The total is unchanged.'
  };
  const write = !entry ? 'No entry yet. Nothing charged.' : added
    ? entry + ' recorded a charge of ' + money(added) + '.'
    : entry + ' still shows ' + money(cents) + '. Added $0.00.';
  return [
    validation[api],
    events[outcome] ?? eventId + ' entered the queue and reached the worker.',
    write,
    result[outcome]
  ];
}

function showTrace(trace) {
  const blocked = trace && ['invalid', 'conflict'].includes(trace.outcome);
  const messages = trace ? describe(trace) : initialTrace;
  ['api', 'queue', 'ledger', 'result'].forEach((id, i) => byId(id).textContent = messages[i]);
  byId('trace-title').textContent = trace?.id ?? 'Payment trace';
  byId('trace').dataset.state = trace?.outcome ?? '';
  byId('controls').hidden = !trace || blocked;
  if (!trace || blocked) return;
  byId('retry').onclick = () => display(flow.retry(trace.id));
  byId('replay').textContent = trace.entry ? 'Replay event' : 'Retry delivery';
  byId('replay').onclick = () => display(flow.replay(trace.id));
}

function showPayments(selected) {
  const payments = flow.payments();
  const rows = byId('rows');
  rows.replaceChildren();
  for (const payment of payments) {
    const row = rows.insertRow();
    const button = document.createElement('button');
    button.className = 'link';
    button.textContent = payment.id;
    button.setAttribute('aria-pressed', payment.id === selected);
    row.classList.toggle('selected', payment.id === selected);
    row.insertCell().append(button);
    row.insertCell().textContent = payment.eventId;
    row.insertCell().textContent = payment.entry ?? 'Pending';
    row.insertCell().textContent = money(payment.entry ? payment.cents : 0);
    row.onclick = () => {
      input.value = payment.id;
      amount.value = (payment.cents / 100).toFixed(2);
      display(payment);
    };
  }
  byId('hint').textContent = payments.length
    ? 'Select a payment to see its latest trace. Use a new ID for a separate charge.'
    : 'Submit a payment to follow its event through the queue.';
}

function clearError() {
  byId('error').hidden = true;
  for (const field of [input, amount]) {
    field.removeAttribute('aria-invalid');
    field.removeAttribute('aria-describedby');
  }
}

function display(trace) {
  clearError();
  const totals = flow.totals();
  for (const key of ['queued', 'entries', 'duplicates']) byId(key).textContent = totals[key];
  byId('total').textContent = money(totals.total);
  showPayments(trace?.id);
  showTrace(trace);
  if (!trace) return;
  if (trace.outcome === 'invalid' || trace.outcome === 'conflict') {
    const field = byId(trace.field ?? 'amount');
    byId('error').textContent = trace.reason ??
      trace.id + ' already uses ' + money(trace.cents) + '. Use New ID to change the amount.';
    byId('error').hidden = false;
    field.setAttribute('aria-invalid', 'true');
    field.setAttribute('aria-describedby', 'error');
    field.focus();
    return;
  }
  byId('trace').focus({ preventScroll: true });
  byId('trace').scrollIntoView({ block: 'nearest' });
}

function renderChecks(run) {
  let passed = 0;
  byId('checks').replaceChildren(...checks.map(check => {
    const li = document.createElement('li');
    li.textContent = check.title;
    if (run) {
      const status = document.createElement('strong');
      let ok = false;
      try { ok = check.run(createFlow()); } catch (error) { console.error(error); }
      if (ok) passed++;
      status.className = ok ? 'pass' : 'issue';
      status.textContent = ok ? 'Pass' : 'Fail';
      li.append(status);
    }
    return li;
  }));
  byId('check-status').textContent = run
    ? passed + ' of ' + checks.length + ' automated tests passed' : 'Automated tests';
  byId('run').textContent = run ? 'Run again' : 'Run checks';
}

byId('entry').oninput = clearError;
byId('entry').onsubmit = event => {
  event.preventDefault();
  display(flow.submit(input.value, amount.value, byId('mode').value));
};
byId('next').onclick = () => {
  const ids = new Set(flow.payments().map(p => p.id));
  ids.add(input.value.trim().toUpperCase());
  while (ids.has('PAY-' + nextId)) nextId++;
  input.value = 'PAY-' + nextId++;
  display();
  amount.focus();
  amount.select();
};
byId('back').onclick = () => {
  input.focus({ preventScroll: true });
  byId('request').scrollIntoView({ block: 'start' });
};
byId('run').onclick = () => renderChecks(true);
byId('reset').onclick = () => {
  flow = createFlow();
  nextId = 1043;
  byId('entry').reset();
  for (const box of document.querySelectorAll('[type="checkbox"]')) box.checked = false;
  renderChecks(false);
  display();
};
renderChecks(false);
display();
