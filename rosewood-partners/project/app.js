import {analyse, money, variance, rules, summaryCSV} from './repo/monitor.mjs';

const $ = id => document.getElementById(id);
const sumCell = n => '<td>' + money(n) + '</td>';
const gapCell = n => '<td class="' + (n ? 'issue' : '') + '">' + variance(n) + '</td>';
const date = new Intl.DateTimeFormat('en-AU', {day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC'});
const descriptions = {
  coverage: 'Every expected invoice arrives.',
  invoice: 'One row per invoice at the source amount.',
  key: 'Each location joins to its group record.'
};
let states, active;
const report = ({run, reloaded, skipped}) => analyse(run, reloaded, skipped);

function reset(runs) {
  states = runs.map(run => {
    const locations = analyse(run).locations;
    const selected = locations.findIndex(loc => loc.issues.length);
    return {run, reloaded: new Set(), skipped: new Set(), selected: Math.max(0, selected)};
  });
  active = states[0];
  document.querySelectorAll('details').forEach(element => element.open = false);
  render();
}

function initialise(runs) {
  $('runs').innerHTML = runs.map(run => `
    <button><strong>${run.brand === 'Group' ? 'Group POS' : run.feed}</strong>
    <span>${run.time} · ${run.connector}</span></button>`).join('');
  Array.from($('runs').children).forEach((button, i) => {
    button.onclick = () => { active = states[i]; render(); };
  });
  for (const [id, label] of Object.entries(rules)) {
    const row = document.createElement('label');
    row.innerHTML = `<input type="checkbox" id="${id}"><span>${label}<small>${descriptions[id]}</small></span>
      <strong id="${id}-status"></strong>`;
    $('checks').append(row);
    $(id).onchange = event => {
      if (event.target.checked) active.skipped.delete(id);
      else active.skipped.add(id);
      render();
    };
  }
  $('metrics').innerHTML = analyse(runs[0]).metrics.map(({label, dax}) => `
    <details><summary><span>${label}</span><span></span><strong></strong></summary>
    <code>${label} = ${dax}</code><p></p></details>`).join('');
  $('reload').onclick = () => {
    const {run, reloaded, selected} = active;
    const name = run.locations[selected].name;
    if (reloaded.has(name)) reloaded.delete(name);
    else reloaded.add(name);
    render();
  };
  $('export').onclick = () => {
    const a = document.createElement('a');
    const blob = new Blob([summaryCSV(states.map(report))], {type: 'text/csv;charset=utf-8'});
    a.href = URL.createObjectURL(blob);
    a.download = 'pipeline-health-' + runs[0].day + '.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  };
  $('reset').onclick = () => reset(runs);
  reset(runs);
  $('reset').disabled = $('export').disabled = false;
  $('loading').hidden = true;
  $('monitor').hidden = false;
}

function inspect(locations) {
  const loc = locations[active.selected];
  $('locations').querySelectorAll('button').forEach((button, i) => {
    button.setAttribute('aria-pressed', i === active.selected);
    button.closest('tr').classList.toggle('selected', i === active.selected);
  });
  $('selected').textContent = loc.name + ' invoices';
  $('reload').disabled = !loc.reloaded && !loc.issues.length;
  $('reload').textContent = loc.reloaded ? 'Undo reload' : loc.issues.length ? 'Reload ' + loc.name : 'Reconciled';
  $('finding').textContent = loc.issues.length ? loc.issues.map(i => i.message).join(' ')
    : loc.reloaded ? 'Reloaded from POS. All invoices match.' : 'All invoices match the source.';
  $('invoices').innerHTML = loc.invoices.map(row => `
    <tr class="${row.copies !== 1 || row.loadedKey !== loc.key || row.cents !== row.loadedCents ? 'flagged' : ''}">
    <th scope="row">${row.invoice}</th>${sumCell(row.cents)}${sumCell(row.loadedCents)}
    <td>${row.copies}</td><td>${row.loadedKey ?? '–'}</td></tr>`).join('');
}

function render() {
  const {run, locations, pos, loaded, checks, metrics, ready, alert} = report(active);
  Array.from($('runs').children).forEach((el, i) => el.setAttribute('aria-pressed', active === states[i]));
  const split = alert.indexOf('.') + 1;
  $('notice').classList.toggle('ready', ready);
  $('notice').querySelector('strong').textContent = alert.slice(0, split);
  $('notice').querySelector('span').textContent = alert.slice(split);
  $('brand').textContent = run.brand + ' sales';
  $('day').dateTime = run.day;
  $('day').textContent = date.format(new Date(run.day));
  const max = Math.max(1, ...locations.flatMap(loc => [loc.pos, loc.loaded]));
  const barCell = value => `<td>${money(value)}<div class="bar"><div style="width:${100 * value / max}%"></div></div></td>`;
  $('locations').innerHTML = locations.map(loc => `<tr>
    <th scope="row"><button aria-controls="review">${loc.name}</button></th>
    ${barCell(loc.pos)}${barCell(loc.loaded)}${gapCell(loc.difference)}</tr>`).join('');
  Array.from($('locations').rows).forEach((row, i) => {
    row.onclick = () => { active.selected = i; inspect(locations); };
  });
  $('totals').innerHTML = `<tr><th scope="row">Total</th>${sumCell(pos)}${sumCell(loaded)}${gapCell(loaded - pos)}</tr>`;
  inspect(locations);
  for (const check of checks) {
    $(check.id).checked = check.state !== 'Skipped';
    const status = $(check.id + '-status');
    status.textContent = check.state === 'Failed' ? check.failures.join(', ') : check.state;
    status.className = check.state === 'Passed' ? 'pass' : 'issue';
  }
  metrics.forEach((metric, i) => {
    const detail = $('metrics').children[i];
    const status = detail.querySelector('strong');
    status.textContent = metric.state;
    status.className = metric.blockers.length ? 'issue' : 'pass';
    detail.querySelectorAll('span')[1].textContent = metric.value;
    detail.querySelector('p').textContent = metric.blockers.length
      ? metric.blockers.map(c => c.label + ' · ' + c.state.toLowerCase()).join('. ') + '.'
      : 'All required checks passed.';
  });
}

fetch('runs.json').then(response => {
  if (!response.ok) throw new Error('Missing run data');
  return response.json();
}).then(initialise).catch(() => {
  $('loading').textContent = 'Sales records could not load. Refresh the page to try again.';
});
