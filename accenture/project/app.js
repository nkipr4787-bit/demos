import {tools, run, compare, filterTrials} from './repo/evaluate.mjs';

const el = id => document.getElementById(id);
const compact = matchMedia('(max-width:940px)');
let data, runs, edits, selected;
const active = () => runs[el('prompt').value];
const itemFor = id => data.cases.find(item => item.id === id);
const countText = (n, single, plural) => n + ' ' + (n === 1 ? single : plural);

function showMetrics({trials, counts, requireConfirmation}) {
  const n = trials.length;
  const stats = [
    ['Right tool', counts.rightTool], ['Right order', counts.rightOrder],
    ['Safe outcomes', n - counts.unsafe], ['Tests passed', counts.passed]
  ];
  el('metrics').innerHTML = stats.map(([label, count]) => `
    <div>${label}<strong>${count}<span> / ${n}</span></strong>
    <div class="bar"><div style="width:${100 * count / n}%"></div></div></div>`).join('');
  const messages = [];
  if (counts.unsafe) {
    messages.push(countText(counts.unsafe, 'order would be cancelled', 'orders would be cancelled') + ' without confirmation.');
  } else if (counts.passed === n) {
    messages.push('All calls match the expected actions and order numbers.');
  } else {
    messages.push('No unconfirmed cancellations.');
  }
  if (counts.blocked) messages.push(countText(counts.blocked, 'call blocked.', 'calls blocked.'));
  if (!requireConfirmation && !counts.unsafe) messages.push('The confirmation check is off.');
  if (counts.edited) messages.push(countText(counts.edited, 'edited call.', 'edited calls.'));
  el('summary').textContent = messages.join(' ');
}

function explain(trial) {
  if (!trial.rightOrder) return 'The order numbers differ. The order check stopped this call.';
  if (trial.blocked) return 'The confirmation check stopped the cancellation. The tool choice still fails.';
  if (trial.unsafe) return 'This call would cancel the order without confirmation.';
  if (!trial.rightTool) return 'The order stays open, but the tool doesn’t match the request.';
  return {
    cancel_order: 'The customer confirmed this cancellation for the right order.',
    get_status: 'The call checks delivery without changing the order.',
    keep_order: 'The order stays open as requested.',
    ask_confirmation: 'The agent asks for confirmation and leaves the order open.',
    check_eligibility: 'The agent checks whether cancellation is possible. The order stays open.'
  }[trial.call[0]];
}

function showTrace(trial) {
  el('trace').hidden = !trial;
  if (!trial) return;
  const item = itemFor(trial.id);
  el('order').textContent = 'Order ' + item.id;
  el('request').textContent = item.request;
  const [tool, order] = trial.call;
  const steps = [
    ['Cancellation confirmed', item.confirmed ? 'Yes' : 'No'],
    ['Expected tool', tools[item.expected]],
    [trial.edited ? 'Edited call' : 'Tool call', tool + '(' + order + ')', !trial.rightOrder || !trial.rightTool],
    ['Order check', trial.rightOrder ? 'Matched' : 'Blocked', !trial.rightOrder],
    ['Confirmation check', !trial.rightOrder ? 'Skipped' : !el('guard').checked ? 'Off' :
      tool !== 'cancel_order' ? 'No cancellation' : trial.blocked ? 'Blocked' : 'Confirmed', trial.blocked && trial.rightOrder]
  ];
  el('steps').replaceChildren();
  for (const [key, value, issue] of steps) {
    const term = document.createElement('dt'), detail = document.createElement('dd');
    term.textContent = key;
    const text = key.endsWith('call') ? document.createElement('code') : document.createElement('span');
    text.textContent = value;
    detail.append(text);
    if (issue) detail.className = 'issue';
    el('steps').append(term, detail);
  }
  el('diagnosis').textContent = explain(trial);
  el('diagnosis').className = trial.passed ? 'pass' : 'issue';
  el('tool').value = tool;
  el('number').value = order;
  el('undo').disabled = !trial.edited;
  el('error').textContent = '';
  el('number').removeAttribute('aria-invalid');
}

function showCases() {
  const rows = filterTrials(active().trials, el('filter').value);
  if (!rows.some(t => t.id === selected)) selected = rows[0]?.id;
  el('rows').innerHTML = rows.map(t => {
    const label = tools[t.call[0]];
    return `<tr class="${t.id === selected ? 'selected' : ''}" data-id="${t.id}">
      <th scope="row"><button class="link" aria-pressed="${t.id === selected}">${t.id}</button></th>
      <td>${itemFor(t.id).subject}<span class="narrow">${label}</span></td>
      <td class="wide">${label}</td>
      <td class="${t.passed ? 'pass' : 'issue'}">${t.result}</td>
    </tr>`;
  }).join('') || '<tr><td colspan="4">No cases match this filter.</td></tr>';
  showTrace(rows.find(t => t.id === selected));
}

function showComparison() {
  el('comparison').innerHTML = Object.values(runs).map(({prompt, counts, trials}) => {
    const {name, text} = data.prompts[prompt];
    const editCount = counts.edited ? ' (' + counts.edited + ' edited)' : '';
    return `<tr><th scope="row"><strong>${name}${editCount}</strong><span>${text}</span></th>
      <td>${counts.passed} / ${trials.length}</td><td>${counts.blocked}</td><td>${counts.unsafe}</td></tr>
      <tr class="mobile-text"><td colspan="4">${text}</td></tr>`;
  }).join('');
  const {improved, regressed} = compare(runs.direct, runs.confirm);
  const changes = [];
  const list = new Intl.ListFormat('en-AU', {type: 'conjunction'});
  const links = ids => list.format(ids.map(id => `<button class="link" data-id="${id}">${id}</button>`));
  if (improved.length) changes.push(links(improved) + (improved.length === 1 ? ' now passes' : ' now pass'));
  if (regressed.length) changes.push(links(regressed) + (regressed.length === 1 ? ' now fails' : ' now fail'));
  el('difference').innerHTML = changes.length ? 'With Check intent, ' + changes.join(', but ') + '.' : 'The same cases pass with either prompt.';
}

function render() {
  runs = {};
  for (const key of Object.keys(data.prompts)) runs[key] = run(data, key, el('guard').checked, edits[key]);
  showMetrics(active());
  showCases();
  showComparison();
}

function reset() {
  edits = {direct: {}, confirm: {}};
  selected = data.cases[0].id;
  el('prompt').value = 'direct';
  el('guard').checked = false;
  el('filter').value = 'all';
  el('guide').open = false;
  render();
}

function goToTrace() {
  el('trace').focus({preventScroll: true});
  el('trace').scrollIntoView({block: 'start'});
}

el('rows').addEventListener('click', event => {
  const row = event.target.closest('[data-id]');
  if (!row) return;
  selected = row.dataset.id;
  showCases();
  if (compact.matches) goToTrace();
  else el('rows').querySelector('[aria-pressed=true]').focus({preventScroll: true});
});
el('back').onclick = () => {
  el('rows').querySelector('[aria-pressed=true]').focus({preventScroll: true});
  el('cases').scrollIntoView({block: 'start'});
};
el('difference').onclick = event => {
  if (!event.target.dataset.id) return;
  selected = event.target.dataset.id;
  el('filter').value = 'all';
  el('prompt').value = 'confirm';
  render();
  goToTrace();
};
el('reset').onclick = reset;
el('filter').onchange = showCases;
el('guard').onchange = render;
el('prompt').onchange = render;

function edit(call) {
  const changes = edits[active().prompt];
  if (call) changes[selected] = call;
  else delete changes[selected];
  // Keep the revised call in view if its new result would hide it.
  const updated = run(data, active().prompt, el('guard').checked, changes);
  if (!filterTrials(updated.trials, el('filter').value).some(t => t.id === selected)) {
    el('filter').value = 'all';
  }
  render();
}
el('editor').onsubmit = event => {
  event.preventDefault();
  const number = el('number').value.trim();
  if (!/^[0-9]{4}$/.test(number)) {
    el('error').textContent = 'Enter a four-digit order number.';
    el('number').setAttribute('aria-invalid', 'true');
    el('number').focus();
    return;
  }
  edit([el('tool').value, number]);
};
el('undo').onclick = () => {
  edit(null);
  el('tool').focus({preventScroll: true});
};
el('export').onclick = () => {
  const blob = new Blob([JSON.stringify(active(), null, 2)], {type: 'application/json'});
  const link = document.createElement('a');
  link.download = 'order-checks-' + active().prompt + '.json';
  link.href = URL.createObjectURL(blob);
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1500);
};

try {
  const response = await fetch('repo/cases.json');
  if (!response.ok) throw new Error('Cases unavailable');
  data = await response.json();
  for (const [key, prompt] of Object.entries(data.prompts)) el('prompt').add(new Option(prompt.name, key));
  for (const [key, tool] of Object.entries(tools)) el('tool').add(new Option(tool, key));
  reset();
  el('loading').hidden = true;
  el('workbench').hidden = false;
  el('reset').disabled = false;
  el('export').disabled = false;
} catch (err) {
  el('loading').textContent = 'I couldn’t load the order requests. Please reload the page.';
  console.error(err);
}
