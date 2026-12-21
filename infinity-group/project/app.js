import { initialState, counts, status, reminder, requestFor, exportLog, sync,
         syncPending, resolve, receive } from './repo/sync.mjs';

const get = id => document.getElementById(id);
const storageKey = 'infinity:document-sync:1';
const offline = () => !navigator.onLine || get('offline').checked;
let state = initialState();
let selected = state.files[0];
try {
  const saved = JSON.parse(sessionStorage.getItem(storageKey));
  if (saved) {
    state = saved.state;
    selected = state.files.find(f => f.id === saved.selected) || state.files[0];
    get('offline').checked = saved.offline;
    if (saved.disconnected && !offline()) syncPending(state);
  }
} catch { /* Storage is optional. The queue also works in memory. */ }

function save() {
  try {
    sessionStorage.setItem(storageKey, JSON.stringify({
      state, selected: selected.id, offline: get('offline').checked, disconnected: offline()
    }));
  } catch { /* Keep this session in memory. */ }
}

function cell(row, value, className = '') {
  const td = row.insertCell();
  td.textContent = value;
  td.className = className;
}

function fileRow(body, id) {
  const row = body.insertRow();
  const heading = document.createElement('th');
  heading.scope = 'row';
  const button = document.createElement('button');
  button.className = 'link';
  button.textContent = id;
  button.setAttribute('aria-label', 'Open file ' + id);
  heading.append(button);
  row.append(heading);
  row.dataset.id = id;
  row.addEventListener('click', () => {
    selected = state.files.find(f => f.id === id);
    if (get('filter').value && get('filter').value !== status(selected)) get('filter').value = '';
    get('request').open = false;
    render();
    get('detail').focus({preventScroll:true});
    get('detail').scrollIntoView({block:'nearest'});
  });
  return row;
}

function explain(f) {
  if (status(f) === 'Review') return 'Zoho has a newer edit asking for a replacement. Check the statement before choosing which status to keep.';
  if (f.pending && f.app === f.crm.Document_Status) return 'The reply timed out. Check whether Zoho already has the update before writing again.';
  if (f.pending === 'Retry') return 'The broker received the statement, but the update timed out. Zoho still lists it as requested.';
  if (f.pending === 'Queued') return 'The app saved this receipt offline. The reminder stays on hold until the update reaches Zoho.';
  if (f.app === 'Received') return 'Both records show receipt. The client won’t get another reminder for this document.';
  if (f.app === 'Replacement needed') return 'Both records now request a replacement. Mark it received when the new statement arrives.';
  return 'The broker is waiting for this statement. Mark it received to stop the reminder.';
}

function showFile(f) {
  const conflict = status(f) === 'Review';
  const done = !f.pending && f.app === 'Received';
  get('file').textContent = 'File ' + f.id;
  get('diagnosis').textContent = explain(f);
  get('document').textContent = f.document;
  get('internal').textContent = f.app;
  get('zoho').textContent = f.crm.Document_Status;
  get('zoho').className = f.crm.Document_Status === f.app ? '' : 'issue';
  get('reminder').textContent = reminder(f);
  get('reminder').className = done ? 'pass' : '';
  get('single').hidden = done;
  get('single').disabled = offline() && Boolean(f.pending);
  get('single').textContent = conflict ? 'Keep app status' : !f.pending ? 'Mark received' :
    f.pending === 'Queued' ? 'Sync file' : 'Retry sync';
  get('keep').hidden = !conflict;
  get('keep').disabled = offline();
  const next = requestFor(f);
  const request = next || f.lastRequest;
  get('request').hidden = !request;
  if (request) {
    get('request').querySelector('summary').textContent = next ? 'View pending REST request' : 'View last REST request';
    get('payload').textContent = [
      request.method + ' ' + request.path,
      'If-Unmodified-Since: ' + request.headers['If-Unmodified-Since'],
      '', JSON.stringify(request.body,null,2)
    ].join('\n');
  }
}

function render(message = '') {
  const totals = counts(state.files);
  for (const [key, value] of Object.entries(totals)) get(key).textContent = value;
  get('batch').disabled = offline() || !totals.pending;
  get('offline').disabled = !navigator.onLine;
  get('notice').textContent = offline() ? 'Offline. New receipts will sync on reconnect.' :
    message || (totals.pending ? 'Retry failed updates or sync all pending files.' :
    totals.review ? 'Check the newer Zoho edit before syncing.' : 'All files are in sync.');
  const filter = get('filter').value;
  const files = state.files.filter(f => !filter || status(f) === filter);
  if (files.length && !files.includes(selected)) selected = files[0];
  get('files').replaceChildren();
  for (const f of files) {
    const row = fileRow(get('files'), f.id);
    if (selected === f) {
      row.className = 'selected';
      row.querySelector('button').setAttribute('aria-current', 'true');
    }
    cell(row, f.document);
    cell(row, f.app, 'wide');
    cell(row, f.crm.Document_Status, 'wide');
    cell(row, status(f), status(f) === 'In sync' ? 'pass' : f.pending === 'Retry' || status(f) === 'Review' ? 'issue' : '');
  }
  get('empty').hidden = Boolean(files.length);
  get('detail').hidden = !files.length;
  get('only').disabled = !files.length;
  if (!files.length) get('only').checked = false;
  else showFile(selected);
  get('events').replaceChildren();
  for (const event of state.log) {
    if (get('only').checked && event.id !== selected.id) continue;
    const row = fileRow(get('events'), event.id);
    cell(row, event.action);
    cell(row, event.result);
  }
  get('none').hidden = Boolean(get('events').rows.length);
  save();
}

function finish() {
  get('filter').value = '';
  const event = state.log[0];
  render('File ' + event.id + ' · ' + event.result);
  if (get('single').hidden) get('detail').focus({preventScroll:true});
}

get('single').onclick = () => {
  if (!selected.pending) receive(state, selected, offline());
  else if (status(selected) === 'Review') resolve(state, selected, 'app');
  else sync(state, selected);
  finish();
};
get('keep').onclick = () => { resolve(state, selected, 'crm'); finish(); };
function flush() {
  if (!offline()) syncPending(state);
  get('filter').value = '';
  render();
}
get('batch').onclick = flush;
get('offline').onchange = flush;
window.addEventListener('online', flush);
window.addEventListener('offline', () => render());
get('filter').onchange = () => { get('request').open = false; render(); };
get('only').onchange = () => render();
get('back').onclick = () => {
  get('files').querySelector('[aria-current]').focus({preventScroll:true});
  get('queue').scrollIntoView({block:'start'});
};
get('reset').onclick = () => {
  state = initialState();
  selected = state.files[0];
  get('filter').value = '';
  get('only').checked = get('offline').checked = false;
  get('request').open = get('guide').open = false;
  render();
};
get('export').onclick = () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([exportLog(state)], {type:'text/csv;charset=utf-8'}));
  a.download = 'document-sync-log.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
};

render();
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {
    get('guide').append(' Offline reopening is unavailable in this browser.');
  });
}
