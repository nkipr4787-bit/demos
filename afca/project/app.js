import {cases, dates, review} from './repo/statements.mjs';

const el = id => document.getElementById(id);
const list = el('case');
const options = {confirmed:'Confirmed', check:'Needs review', exclude:'Exclude'};
let file;

function item(title, subtitle) {
  const li = document.createElement('li');
  const name = document.createElement('strong');
  const info = document.createElement('span');
  name.textContent = title;
  info.textContent = subtitle;
  li.append(name, info);
  return li;
}

function update() {
  el('track').replaceChildren();
  el('ranges').replaceChildren();
  el('save').hidden = true;
  el('draft').textContent = '';
  let result;
  try {
    result = review({...file, from: el('from').value, to: el('to').value});
  } catch (error) {
    el('coverage').textContent = 'Check the dates';
    el('decision').textContent = error.message;
    return;
  }
  const {segments, covered, total, pending, draft} = result;
  el('coverage').textContent = covered + ' of ' + total + (total === 1 ? ' day' : ' days') + ' on file';
  for (const {start, end, status, refs} of segments) {
    const bar = document.createElement('span');
    bar.style.flexGrow = end - start + 1;
    bar.className = status;
    el('track').append(bar);
    const detail = {covered: 'On file · ' + refs, gap:'Missing', check:'Review ' + refs};
    const li = item(dates(start, end), detail[status]);
    li.className = status;
    el('ranges').append(li);
  }
  if (pending) {
    el('decision').textContent = 'Check the file before asking';
    el('draft').textContent = 'Confirm or exclude the marked statement to finish the review.';
  } else if (!draft) {
    el('decision').textContent = 'No request needed';
    el('draft').textContent = 'The statements cover the whole period.';
  } else {
    el('decision').textContent = 'Draft for review';
    el('draft').textContent = draft;
    el('save').hidden = false;
  }
}

function load() {
  file = structuredClone(cases[list.selectedIndex]);
  el('from').value = file.from;
  el('to').value = file.to;
  el('files').replaceChildren();
  for (const s of file.statements) {
    const period = dates(Date.parse(s.from) / 86400000, Date.parse(s.to) / 86400000);
    const li = item(s.id + ' · Account ' + s.account, period);
    if (s.account === file.account) {
      const select = document.createElement('select');
      select.setAttribute('aria-label', 'Review statement ' + s.id);
      for (const [value, name] of Object.entries(options)) select.add(new Option(name, value));
      select.value = s.state;
      select.addEventListener('change', () => {
        s.state = select.value;
        update();
      });
      li.append(select);
    } else {
      const note = document.createElement('span');
      note.textContent = 'Other account';
      li.append(note);
    }
    el('files').append(li);
  }
  update();
}

for (const entry of cases) list.add(new Option('File ' + entry.id + ' · Account ' + entry.account, entry.id));
list.addEventListener('change', load);
el('reset').addEventListener('click', load);
for (const id of ['from', 'to']) el(id).addEventListener('input', update);
el('save').addEventListener('click', () => {
  if (el('save').hidden) return;
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([el('draft').textContent], {type:'text/plain;charset=utf-8'}));
  link.download = 'request-' + file.id + '.txt';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
});
load();
