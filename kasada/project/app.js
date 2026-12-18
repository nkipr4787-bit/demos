import {histories, labels, start, execute, nextAction, restoreAccess, time, totals} from './repo/collection.mjs';

const el = id => document.getElementById(id);
const history = el('history');
const reply = el('reply');
let run, expanded;

function logEntry(entry) {
  const li = document.createElement('li');
  const title = document.createElement('strong');
  title.textContent = entry.time + ' · Source ' + entry.source;
  const text = [entry.action];
  if (entry.result) text.push(labels[entry.result]);
  if (entry.added?.length) text.push('New ' + entry.added.join(', '));
  if (entry.skipped?.length) text.push('Skipped ' + entry.skipped.join(', '));
  li.append(title, text.join(' · '));
  return li;
}

function showLog() {
  const latest = run.log.slice(expanded ? 0 : -4).reverse();
  el('log').replaceChildren(...latest.map(logEntry));
  el('more').hidden = run.log.length <= 4;
  el('more').textContent = expanded ? 'Show latest four' : 'Show all entries';
}

function sourceRow(source) {
  const tr = document.createElement('tr');
  const name = document.createElement('th');
  name.scope = 'row';
  name.textContent = 'Source ' + source.id;
  tr.append(name);
  const action = nextAction(source);
  const button = document.createElement('button');
  button.id = 'run-' + source.id;
  button.textContent = action;
  button.setAttribute('aria-label', action + ' for source ' + source.id);
  if (action !== 'Replay') button.className = 'primary';
  button.addEventListener('click', () => {
    if (source.access) execute(run, source.id, reply.value);
    else restoreAccess(run, source.id);
    render();
    el(button.id).focus({preventScroll:true});
  });
  const result = source.access && source.result === 'denied' ? 'Ready to retry' : labels[source.result];
  const cells = [time(source.lastReply), result, action === 'Replay' ? String(source.alerts.length) : 'Unknown', button];
  cells.forEach((content, i) => {
    const td = document.createElement('td');
    td.dataset.title = document.querySelectorAll('thead th')[i + 1].textContent;
    td.append(content);
    tr.append(td);
  });
  return tr;
}

function render() {
  const {waiting, newAlerts, skipped} = totals(run);
  const status = waiting === 0 ? 'All sources replied.' :
    waiting === 1 ? '1 source needs attention.' : waiting + ' sources need attention.';
  const summary = document.createElement('strong');
  summary.textContent = status;
  const count = newAlerts + (newAlerts === 1 ? ' new alert' : ' new alerts');
  el('summary').replaceChildren(summary, count + ' · ' + skipped + (skipped === 1 ? ' repeat skipped' : ' repeats skipped'));
  reply.disabled = !waiting;
  el('sources').replaceChildren(...run.sources.map(sourceRow));
  showLog();
}

function reset() {
  run = start(history.value);
  reply.value = 'records';
  expanded = false;
  render();
}

for (const [value, data] of Object.entries(histories)) history.add(new Option(data.name, value));
history.addEventListener('change', reset);
el('reset').addEventListener('click', reset);
el('more').addEventListener('click', () => {
  expanded = !expanded;
  showLog();
});
el('save').addEventListener('click', () => {
  const data = JSON.stringify({history: history.value, ...totals(run), entries: run.log}, null, 2);
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([data], {type: 'application/json'}));
  link.download = 'collection-0900.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
});
reset();
