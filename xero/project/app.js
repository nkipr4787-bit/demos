import { compare, replies } from './repo/compare.mjs';

const el = id => document.getElementById(id);
const provider = el('provider');
const editor = el('rows');
let custom;
let report;

function addRow(parent, fields) {
  const tr = parent.insertRow();
  const th = document.createElement('th');
  th.scope = 'row';
  th.textContent = fields[0];
  tr.append(th);
  for (const value of fields.slice(1)) tr.insertCell().textContent = value;
  return tr;
}

function review() {
  const body = el('cases');
  body.replaceChildren();
  const rows = report.rows.filter(r => r.changed || !el('changes').checked);
  el('same').hidden = Boolean(rows.length);
  for (const row of rows) {
    const actions = [row.expected, row.current.action, row.candidate.action];
    const tr = addRow(body, [row.id, ...actions.map(a => a === 'draft' ? 'Draft' : 'Flag')]);
    const detail = document.createElement('span');
    detail.className = 'note';
    detail.textContent = row.detail;
    tr.cells[0].append(detail);
    actions.forEach((a, i) => {
      if (a !== row.expected) tr.cells[i + 1].className = 'wrong';
    });
  }
}

function limits() {
  return {
    maxMs: el('time').valueAsNumber,
    budgetCents: Math.round(el('budget').valueAsNumber * 100),
  };
}

function update() {
  const valid = el('limits').checkValidity();
  el('save').disabled = !valid;
  const decision = el('decision');
  if (!valid) {
    decision.textContent = 'Enter a whole number of milliseconds and a budget in dollars and cents.';
    return;
  }
  const name = provider.value;
  const run = compare(name === 'custom' ? custom : replies[name], limits());
  report = { provider: name, ...run };
  document.querySelectorAll('.candidate').forEach(th => {
    th.textContent = name === 'custom' ? 'Yours' : name;
  });
  const body = el('scores');
  body.replaceChildren();
  const both = [run.before, run.after];
  addRow(body, ['Correct decisions', ...both.map(s => s.correct + ' of 6')]);
  addRow(body, ['Slowest reply', ...both.map(s => s.slowest + ' ms')]);
  addRow(body, ['Per 1,000 bills', ...both.map(s => 'A$' + s.audPerThousand.toFixed(2))]);
  const verdict = document.createElement('strong');
  verdict.textContent = run.pass ? 'Ready to switch' : 'Keep provider A';
  decision.replaceChildren(verdict, run.pass ? 'All release checks passed.' : run.reasons.join(' '));
  review();
}

function selectRun() {
  editor.value = provider.value === 'custom' ? custom : replies[provider.value];
  el('error').textContent = '';
  update();
}

provider.addEventListener('change', selectRun);
for (const id of ['time', 'budget']) el(id).addEventListener('input', update);
el('limits').addEventListener('submit', event => event.preventDefault());
el('limits').addEventListener('reset', event => {
  event.preventDefault();
  provider.value = 'B';
  for (const id of ['time', 'budget']) el(id).value = el(id).defaultValue;
  provider.querySelector('[value="custom"]').hidden = true;
  custom = undefined;
  el('changes').checked = true;
  selectRun();
});
el('changes').addEventListener('change', review);
el('edit').addEventListener('submit', event => {
  event.preventDefault();
  if (!el('limits').reportValidity()) return;
  try {
    compare(editor.value, limits());
  } catch (err) {
    el('error').textContent = err.message;
    return;
  }
  custom = editor.value;
  provider.querySelector('[value="custom"]').hidden = false;
  provider.value = 'custom';
  selectRun();
  el('decision').scrollIntoView({ block: 'center' });
});
el('save').addEventListener('click', () => {
  const file = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = 'bill-comparison.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
});
selectRun();
