import {tasks, models, evaluate, record} from './repo/router.mjs';

const el = id => document.getElementById(id);
const selected = id => el(id).selectedOptions[0].textContent;
function settings() {
  const values = {task:el('task').value, data:el('data').value, minimum:Number(el('minimum').value)};
  for (const key of ['requests','input','output']) values[key] = el(key).valueAsNumber;
  return values;
}
function price(cost) {
  const dollars = cost / 100000000;
  return dollars < 0.01 ? '<$0.01' : '$' + dollars.toLocaleString('en-AU', {minimumFractionDigits:2,maximumFractionDigits:2});
}
function node(tag, value) {
  const n = document.createElement(tag);
  n.textContent = value;
  return n;
}
function refresh() {
  const config = settings();
  el('results').replaceChildren();
  el('cases').replaceChildren();
  for (const [request, expected, ...answers] of tasks[config.task]) {
    const line = document.createElement('p');
    line.append(node('strong', request), document.createElement('br'),
      'Expected '+expected.toLowerCase()+' · '+answers.map((a,i) => models[i].id+' '+a.toLowerCase()).join(' · '));
    el('cases').append(line);
  }
  el('record').disabled = !el('route').checkValidity();
  if (el('record').disabled) {
    el('decision').textContent = 'Use 1 to 1,000,000 requests and 1 to 100,000 tokens per field. Enter whole numbers.';
    return;
  }
  const {rows, choice} = evaluate(config);
  for (const row of rows) {
    const tr = document.createElement('tr');
    if (row === choice) tr.className = 'chosen';
    tr.append(node('th',row.id),node('td',row.passes+'/5'),node('td',price(row.cost)),
      node('td',row.reason || (row === choice ? 'Selected' : 'Higher cost')));
    el('results').append(tr);
  }
  el('decision').textContent = choice
    ? 'Route to '+choice.id+' with provider '+choice.provider+' at '+price(choice.cost)+' a month.'
    : 'Hold for review. No permitted model meets the pass target.';
}
el('rates').textContent = 'Input and output per million tokens · ' + models.map(m =>
  m.id+' $'+(m.input/100).toFixed(2)+' / $'+(m.output/100).toFixed(2)).join(' · ');
el('route').addEventListener('input', refresh);
el('route').addEventListener('submit', event => {
  event.preventDefault();
  const {time, settings:s, model, rows} = record(settings());
  const li = document.createElement('li');
  const stamp = new Date(time).toLocaleTimeString('en-AU');
  li.append(node('strong', stamp+' · '+selected('task')+' · '+(model ?? 'Held for review')),
    selected('data')+' · Target '+s.minimum+'/5 · '+s.requests.toLocaleString('en-AU')+' requests · '+s.input+' in / '+s.output+' out',
    node('span',rows.map(r => [r.id,r.passes+'/5',price(r.cost),r.reason].join(' ').trim()).join(' · ')));
  el('empty').hidden = true;
  el('log').prepend(li);
});
refresh();
