import { arrange, blocks, labels, renderBlocks, templates } from './repo/builder.mjs';
import { inspect } from './repo/inspect.mjs';

const byId = id => document.getElementById(id);
const page = byId('page');
const available = byId('available');
const data = byId('data');
const template = byId('template');
const status = byId('status');
const state = { variant: 'A', data: 'zero', open: false, items: [] };
let lastData = 'zero';

const paths = {
  up: 'M5 14l7-7 7 7',
  down: 'M5 10l7 7 7-7',
  remove: 'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7'
};

function componentControl(key, action, disabled) {
  const name = action === 'remove' ? 'Remove ' + blocks[key] : 'Move ' + blocks[key] + ' ' + action;
  return `<button data-action="${action}" data-key="${key}" title="${name}" aria-label="${name}" ${disabled ? 'disabled' : ''}>
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24"><path d="${paths[action]}"/></svg></button>`;
}

function drawEditor() {
  byId('items').innerHTML = state.items.map((key, i) =>
    `<li><span>${blocks[key]}</span>${componentControl(key, 'up', i === 0)}
    ${componentControl(key, 'down', i === state.items.length - 1)}
    ${componentControl(key, 'remove', false)}</li>`
  ).join('');
  const missing = Object.keys(blocks).filter(key => !state.items.includes(key));
  available.replaceChildren(...missing.map(key => new Option(blocks[key], key)));
  byId('insert').hidden = !missing.length;
  const hasHistory = state.items.includes('history');
  byId('experiment').disabled = !hasHistory;
  byId('hint').hidden = hasHistory;
  byId('count').textContent = state.items.length;
  data.disabled = !state.items.some(key => ['total', 'split', 'chart'].includes(key));
}

function preview(message) {
  page.innerHTML = renderBlocks(state);
  page.hidden = !state.items.length;
  byId('empty').hidden = !page.hidden;
  byId('variant').textContent = byId('experiment').disabled ? '—' : state.variant;
  byId('accessibility').textContent = byId('performance').textContent = '—';
  byId('advice').hidden = byId('results').hidden = true;
  byId('prompt').hidden = false;
  byId('run').disabled = page.hidden;
  byId('prompt').textContent = page.hidden ? 'Add a component before running checks.' : 'Run checks again to test the updated page.';
  status.textContent = message;
}

function loadTemplate(reset = false) {
  if (reset) {
    template.value = 'monthly';
    lastData = state.data = data.value = 'zero';
    state.variant = 'A';
    document.querySelector('input[value="A"]').checked = true;
  }
  state.items = [...templates[template.value]];
  state.open = false;
  drawEditor();
  preview(reset ? 'Builder reset.' : template.selectedOptions[0].text + ' loaded.');
}

byId('items').addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  const { key, action } = button.dataset;
  const index = state.items.indexOf(key);
  state.items = arrange(state.items, action, key);
  if (!state.items.includes('history')) state.open = false;
  drawEditor();
  if (action === 'remove') {
    available.value = key;
    const rows = byId('items').children;
    const next = rows[Math.min(index, rows.length - 1)];
    (next?.querySelector('[data-action=remove]') ?? available).focus();
    preview(blocks[key] + ' removed.');
  } else {
    const row = byId('items').children[state.items.indexOf(key)];
    const same = row.querySelector(`[data-action="${action}"]`);
    (same.disabled ? row.querySelector('button:enabled') : same).focus({ preventScroll: true });
    preview(`${blocks[key]} moved to position ${state.items.indexOf(key) + 1}.`);
  }
});

byId('add').onclick = () => {
  const key = available.value;
  state.items = arrange(state.items, 'add', key);
  drawEditor();
  preview(blocks[key] + ' added.');
  if (byId('insert').hidden) byId('items').lastElementChild.querySelector('button').focus();
};

byId('experiment').onchange = event => {
  state.variant = event.target.value;
  state.open = false;
  preview('Button now reads ' + labels[state.variant] + '.');
};

function showData() {
  state.data = data.value;
  if (state.data !== 'error') lastData = state.data;
  preview(state.data === 'error' ? 'We couldn’t load your November contributions. Try again.' :
    'November contributions loaded. ' + data.selectedOptions[0].text);
}

page.onclick = event => {
  if (event.target.id === 'retry') {
    data.value = lastData;
    showData();
    data.focus({ preventScroll: true });
  } else if (event.target.id === 'history') {
    state.open = !state.open;
    preview(state.open ? 'Previous three months shown.' : 'History closed.');
    byId('history').focus({ preventScroll: true });
  }
};

function runChecks() {
  const report = inspect(page);
  const totals = [];
  for (const [category, rows] of Object.entries(report)) {
    const passed = rows.filter(([, pass]) => pass).length;
    byId(category).textContent = passed + '/' + rows.length;
    totals.push(`${category} ${passed} of ${rows.length} passed`);
    byId(category + 'Rows').replaceChildren(...rows.map(([label, pass, detail]) => {
      const row = document.createElement('li');
      const result = document.createElement('strong');
      result.className = pass ? 'pass' : 'issue';
      result.textContent = pass ? 'Pass' : 'Review';
      const name = document.createElement('span');
      name.textContent = label;
      if (category === 'performance' || !pass || label === 'Text contrast' || detail === 'No buttons') {
        const info = document.createElement('small');
        info.textContent = detail;
        name.append(' ', info);
      }
      row.append(name, result);
      return row;
    }));
  }
  byId('prompt').hidden = true;
  byId('results').hidden = false;
  const heavy = report.performance.slice(0, 2).some(([, pass]) => !pass);
  byId('advice').hidden = !heavy;
  byId('advice').textContent = state.items.includes('chart') ?
    'Try removing the 12-month chart, then run checks again.' :
    'Close the history or remove a component, then run checks again.';
  status.textContent = 'Checks complete. ' + totals.join(', ') + '.';
}

data.onchange = showData;
template.onchange = () => loadTemplate();
byId('reset').onclick = () => { loadTemplate(true); runChecks(); };
byId('run').onclick = runChecks;
byId('forward').onclick = () => { byId('preview').focus(); byId('preview').scrollIntoView(); };
byId('back').onclick = () => { template.focus(); template.scrollIntoView({block: 'center'}); };

loadTemplate(true);
document.fonts.ready.then(() => { if (state.items.length) runChecks(); });
