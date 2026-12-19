import { captures, review, finding, saveNote, acknowledge } from './repo/progress.mjs';
import { countFloors } from './repo/vision.mjs';

const el = id => document.getElementById(id);
const earlier = el('earlier'), later = el('later'), from = el('from'), to = el('to');
const first = el('first'), last = el('last'), entry = el('entry');
const play = el('play'), log = el('log');
const date = i => captures[i].date;
const dates = (a, b) => date(a) + ' to ' + date(b);
const drafts = new Map();
let start = 4, end = 8, timer;
const finalWeek = captures.length - 1;

function stop() {
  clearInterval(timer);
  timer = null;
  play.querySelector('span').textContent = 'Play time-lapse';
  el('symbol').setAttribute('d', 'M5 2v20l16-10z');
}

function display(a, b) {
  drafts.set(start + '/' + end, entry.value);
  start = a;
  end = b;
  entry.value = drafts.get(a + '/' + b) || '';
  entry.setCustomValidity('');
  for (const [view, picker, range, week] of [[first, earlier, from, a], [last, later, to, b]]) {
    picker.value = range.value = week;
    range.setAttribute('aria-valuetext', date(week));
    if (view.dataset.week !== String(week)) {
      siteCamera.draw(view, week);
      view.dataset.week = week;
      view.setAttribute('aria-label', 'West and east wings on ' + date(week));
    }
  }
  el('pair').textContent = dates(a, b);
  el('plan').textContent = 'The plan calls for ' + captures[b].target +
    (captures[b].target === 1 ? ' floor' : ' floors') + ' on each wing by ' + date(b) + '.';
  el('findings').replaceChildren();
  document.querySelectorAll('.outline').forEach(mark => mark.remove());
  el('notice').textContent = '';
}
function selectDates(control, isStart) {
  return () => {
    stop();
    const i = Number(control.value);
    if (isStart) display(i, Math.max(i + 1, end));
    else display(Math.min(start, i - 1), i);
  };
}

captures.forEach(({date}, i) => {
  if (i < finalWeek) earlier.add(new Option(date, i));
  if (i > 0) later.add(new Option(date, i));
});
for (const control of [earlier, later, from, to]) {
  control.addEventListener('input', selectDates(control, control === earlier || control === from));
}
play.onclick = () => {
  if (timer) return stop();
  const firstWeek = start === finalWeek - 1 ? 0 : start;
  display(firstWeek, firstWeek + 1);
  play.querySelector('span').textContent = 'Pause time-lapse';
  el('symbol').setAttribute('d', 'M5 2h5v20H5zM14 2h5v20h-5z');
  timer = setInterval(() => {
    display(start, end + 1);
    if (end === finalWeek) stop();
  }, 750);
};
el('layout').onclick = () => {
  const large = document.querySelector('.views').classList.toggle('large');
  el('layout').textContent = large ? 'Side by side' : 'Enlarge views';
  el('layout').setAttribute('aria-pressed', large);
};
document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
entry.addEventListener('focus', stop);

function make(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}
el('check').onclick = () => {
  stop();
  display(start, end);
  const results = review(start, end, countFloors(first), countFloors(last));
  for (const [i, result] of results.entries()) {
    const { wing, from, to, status } = result;
    const item = make('div', '');
    item.className = 'result';
    const summary = make('p', '');
    summary.append(make('strong', wing + ' wing'), make('span', (from ?? '?') + ' → ' + (to ?? '?')), make('strong', status));
    item.append(summary);
    if (status !== 'On plan') {
      const mark = make('div', '');
      mark.className = 'outline ' + wing;
      mark.style.top = (100 * (siteCamera.base - result.target * siteCamera.floor - 76) / last.height) + '%';
      last.parentNode.append(mark);
      item.classList.add('attention');
      item.append(make('p', finding(result)));
      const add = make('button', 'Add to note');
      add.onclick = () => {
        const line = finding(result);
        if (!entry.value.includes(line)) {
          const text = [entry.value.trim(), line].filter(Boolean).join('\n');
          if (text.length > entry.maxLength) {
            el('notice').textContent = 'Shorten the note to make room for this finding.';
          } else entry.value = text;
        }
        entry.setCustomValidity('');
        entry.focus();
      };
      item.append(add);
    }
    el('findings').append(item);
  }
};

// An explicit offline switch and real connectivity both pause delivery.
// Persist each note independently so another open view can't overwrite the queue.
const prefix = 'photosentinel.camera01.';
const key = prefix + 'note.';
let connected = false, delivery;
let notes = [];
function load() {
  try {
    connected = localStorage.getItem(prefix + 'connected') === 'yes';
    notes = Object.keys(localStorage).filter(k => k.startsWith(key))
      .sort().reverse().map(k => JSON.parse(localStorage.getItem(k)));
  } catch {
    el('notice').textContent = 'Allow local storage to keep notes on this device.';
  }
}
function online() { return connected && navigator.onLine; }
function refresh() {
  clearTimeout(delivery);
  const queued = notes.filter(note => !note.synced).map(note => note.id);
  const count = notes.length - queued.length;
  el('connect').textContent = online() ? 'Go offline' : 'Reconnect';
  el('save').textContent = online() ? 'Save note' : 'Save offline';
  el('connection').textContent = (online() ? 'Online' : 'Offline') + ' · ' +
    queued.length + ' queued · ' + count + ' synced';
  log.replaceChildren();
  for (const note of notes) {
    const li = make('li', '');
    const title = make('strong', dates(note.start, note.end));
    const status = make('span', note.synced ? 'Synced' : online() ? 'Syncing…' : 'Queued');
    const row = make('div', '');
    row.className = 'row';
    row.append(title, status);
    const remove = make('button','Delete');
    remove.setAttribute('aria-label', 'Delete note for ' + title.textContent);
    remove.onclick = () => {
      localStorage.removeItem(key + note.id);
      notes = notes.filter(n => n.id !== note.id);
      refresh();
    };
    li.append(row, make('p', note.text), remove);
    log.append(li);
  }
  if (online() && queued.length) delivery = setTimeout(() => {
    if (!online()) return;
    try {
      for (const note of acknowledge(notes, queued)) {
        if (queued.includes(note.id) && localStorage.getItem(key + note.id)) {
          localStorage.setItem(key + note.id, JSON.stringify(note));
        }
      }
      load();
      refresh();
    } catch {
      el('notice').textContent = 'Sync paused. Free some browser storage, then reconnect.';
    }
  }, 1000);
}
el('connect').onclick = () => {
  if (!navigator.onLine) {
    el('notice').textContent = 'Waiting for a network connection.';
    connected = true;
  } else {
    el('notice').textContent = '';
    connected = !connected;
  }
  try { localStorage.setItem(prefix + 'connected', connected ? 'yes' : 'no'); }
  catch { el('notice').textContent = 'Allow local storage to keep notes on this device.'; }
  refresh();
};
entry.oninput = () => entry.setCustomValidity('');
el('form').onsubmit = event => {
  event.preventDefault();
  stop();
  if (!entry.value.trim()) {
    entry.setCustomValidity('Enter a field note first.');
    entry.reportValidity();
    return;
  }
  try {
    const note = saveNote(Date.now() + '-' + crypto.randomUUID(), start, end, entry.value);
    localStorage.setItem(key + note.id, JSON.stringify(note));
    notes.unshift(note);
    entry.value = '';
    drafts.delete(start + '/' + end);
    el('notice').textContent = '';
    refresh();
  } catch {
    el('notice').textContent = 'Couldn’t save. Check that the browser can store notes, then retry.';
  }
};
window.addEventListener('storage', event => {
  if (event.key === null || event.key.startsWith(prefix)) { load(); refresh(); }
});
window.addEventListener('offline', refresh);
window.addEventListener('online', () => { el('notice').textContent = ''; refresh(); });
display(start, end);
load();
refresh();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {
  el('notice').textContent = 'Keep this tab open while offline.';
});
