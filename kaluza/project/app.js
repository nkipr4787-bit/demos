import {createLedger, meters, intervals, wattHours, rate, cents} from './repo/ledger.js';

const byId = id => document.getElementById(id);
const usage = wh => String(wh / 1000);
const money = amount => '$' + (amount / 100).toFixed(2);
const meter = byId('meter');
const end = byId('end');
const input = byId('usage');
for (const id of meters) meter.add(new Option('Meter ' + id, id));
for (const time of intervals) end.add(new Option(time, time));
let ledger;

function show(id, jump = false) {
  const {item, original, alert} = ledger.inspect(id);
  const totals = ledger.totals(item.meter);
  byId('units').textContent = usage(totals.wh);
  byId('bill').textContent = money(totals.cost);
  byId('duplicates').textContent = totals.duplicates;
  byId('active').textContent = totals.active;
  byId('locate').hidden = !totals.active;
  byId('rows').replaceChildren();
  for (const entry of ledger.history(item.meter)) {
    const row = byId('rows').insertRow();
    const button = document.createElement('button');
    button.className = 'link';
    button.textContent = entry.id;
    button.setAttribute('aria-pressed', id === entry.id);
    row.classList.toggle('selected', id === entry.id);
    row.insertCell().append(button);
    row.insertCell().textContent = entry.end;
    row.insertCell().textContent = usage(entry.wh);
    const outcome = row.insertCell();
    outcome.textContent = entry.outcome;
    outcome.className = entry.outcome === 'Conflict' ? 'issue' : entry.outcome === 'Billed' ? 'pass' : '';
    row.insertCell().textContent = money(entry.after - entry.before);
    row.onclick = () => show(entry.id, true);
  }
  const description = {
    Billed: 'First delivery for this interval. The charge was added once.',
    Duplicate: 'Matches ' + original.id + ' at ' + item.end + '. The bill stays the same.',
    Conflict: 'Usage differs from ' + original.id + '. This reading was held out of billing.'
  };
  byId('title').textContent = item.id + ' · ' + item.outcome;
  byId('result').textContent = description[item.outcome];
  byId('before').textContent = money(item.before);
  byId('after').textContent = money(item.after);
  byId('replay').onclick = () => show(ledger.replay(id).id, true);
  byId('original').hidden = original.id === id;
  byId('original').textContent = 'Original ' + original.id;
  byId('original').onclick = () => show(original.id, true);

  byId('alert').hidden = !alert;
  if (alert) {
    byId('state').textContent = 'On-call alert · ' + alert.state;
    byId('reason').textContent = 'Received ' + usage(item.wh) + ' kWh. ' + original.id + ' recorded ' + usage(original.wh) + ' kWh for the same interval.';
    byId('events').replaceChildren(...alert.events.map(message => {
      const li = document.createElement('li');
      li.textContent = message;
      return li;
    }));
    byId('review').hidden = alert.state === 'Resolved';
    byId('review').textContent = alert.state === 'Open' ? 'Acknowledge alert' : 'Keep original and resolve';
    byId('review').onclick = () => {
      ledger.review(id);
      show(id, true);
    };
  }

  byId('key').textContent = [
    'Key  ' + item.key,
    'Received  ' + usage(item.wh) + ' kWh',
    'Accepted  ' + original.id + ' · ' + usage(original.wh) + ' kWh',
    ...(item.source ? ['Replayed from  ' + item.source] : []),
    'Added  ' + money(item.after - item.before)
  ].join('\n');
  byId('math').textContent = 'Interval charge · ' + usage(original.wh) + ' kWh × ' + rate + '¢ = ' + money(cents(original.wh)) + ' after rounding.';
  if (jump) {
    byId('trace').focus({preventScroll:true});
    byId('trace').scrollIntoView({block:'nearest'});
  }
}

function switchMeter() {
  const latest = ledger.history(meter.value)[0];
  end.value = latest.end;
  input.value = usage(latest.wh);
  input.setCustomValidity('');
  show(latest.id);
}

function reset() {
  ledger = createLedger();
  const first = ledger.submit({meter:'731', end:'08:00', wh:1200});
  ledger.submit({meter:'731', end:'08:00', wh:1800});
  ledger.replay(first.id);
  ledger.submit({meter:'842', end:'08:00', wh:800});
  meter.value = '731';
  switchMeter();
}

byId('entry').onsubmit = event => {
  event.preventDefault();
  let wh;
  try {
    wh = wattHours(input.value.trim());
  } catch (error) {
    input.setCustomValidity(error.message);
    return input.reportValidity();
  }
  show(ledger.submit({meter:meter.value, end:end.value, wh}).id, true);
};
input.oninput = () => input.setCustomValidity('');
meter.onchange = switchMeter;
byId('reset').onclick = reset;
byId('locate').onclick = () => show(ledger.openAlert(meter.value), true);
byId('back').onclick = () => {
  byId('list').focus({preventScroll:true});
  byId('list').scrollIntoView();
};
reset();
