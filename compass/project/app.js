import {marks, startRoll} from './repo/roll.mjs';

const el = id => document.getElementById(id);
const timeLabel = at => new Date(at).toLocaleTimeString('en-AU',{hour:'numeric',minute:'2-digit',second:'2-digit'});
let roll;
function refresh() {
  const messages = el('messages');
  messages.replaceChildren();
  for (const id of roll.queue()) {
    const p = document.createElement('p');
    const target = document.createElement('strong');
    target.textContent = 'Family of '+id;
    p.append(target,'We marked '+id+' absent this morning. Could you let us know why?');
    messages.append(p);
  }
  if (!messages.childElementCount) messages.textContent = 'No family messages waiting.';
  el('changes').replaceChildren();
  el('hint').hidden = roll.log().length > 0;
  for (const change of roll.log()) {
    const li = document.createElement('li');
    const heading = document.createElement('strong');
    heading.textContent = change.id+' · '+timeLabel(change.at);
    const before = (marks[change.before]+' '+change.previousTime).trim();
    li.append(heading,before+' → '+marks[change.mark]+' '+change.time);
    el('changes').append(li);
  }
}
function reset() {
  roll = startRoll();
  el('students').replaceChildren();
  for (const {id,mark} of roll.rows()) {
    const row = document.createElement('div');
    row.className = 'student';
    const label = document.createElement('label');
    label.textContent = label.htmlFor = id;
    const select = document.createElement('select');
    select.id = id;
    for (const [value,text] of Object.entries(marks)) select.add(new Option(text,value));
    select.value = mark;
    const arrival = document.createElement('label');
    arrival.className = 'arrival';
    arrival.hidden = true;
    arrival.textContent = 'Arrival time for '+id;
    const input = document.createElement('input');
    input.type = 'time';
    input.min = '09:01';
    input.max = '11:59';
    input.id = id+'-time';
    input.disabled = true;
    arrival.append(input);
    select.onchange = () => {
      input.disabled = arrival.hidden = select.value !== 'late';
      if (input.disabled) input.value = '';
    };
    row.append(label,select,arrival);
    el('students').append(row);
  }
  el('status').textContent = '';
  el('save').disabled = true;
  refresh();
}
el('reset').onclick = reset;
el('roll').oninput = () => {
  el('save').disabled = false;
  el('status').textContent = 'Save to refresh the message queue.';
};
el('roll').onsubmit = event => {
  event.preventDefault();
  const rows = roll.rows().map(({id}) => ({id,mark:el(id).value,time:el(id+'-time').value}));
  try {
    const count = roll.save(rows);
    el('status').textContent = count ? 'Roll saved. Message queue updated.' : 'No changes to save.';
    el('save').disabled = true;
    refresh();
  } catch (error) {
    el('status').textContent = error.message;
    const invalid = rows.find(row => row.mark === 'late' && (!row.time || !el(row.id+'-time').validity.valid));
    if (invalid) el(invalid.id+'-time').focus();
  }
};
reset();
