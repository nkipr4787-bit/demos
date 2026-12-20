const aud = new Intl.NumberFormat('en-AU', {
  style: 'currency', currency: 'AUD', minimumFractionDigits: 0, maximumFractionDigits: 2
});
export const money = cents => cents % 100
  ? (cents / 100).toLocaleString('en-AU', {style: 'currency', currency: 'AUD'})
  : aud.format(cents / 100);
export const variance = n => n > 0 ? '+' + money(n) : money(n).replace('-', '−');
export const rules = {
  coverage: 'Trading days',
  invoice: 'Invoice integrity',
  key: 'Location keys'
};
const definitions = [
  ['Sales', 'SUM(FactSales[SalesCents]) / 100', ['coverage', 'invoice']],
  ['Invoices', 'COUNTROWS(FactSales)', ['coverage', 'invoice']],
  ['Trading locations', 'DISTINCTCOUNT(FactSales[LocationKey])', ['coverage', 'key']]
];
const sum = (rows, field) => rows.reduce((total, row) => total + row[field], 0);

function compare(location, reloaded) {
  const {key, name} = location;
  const invoices = location.invoices.map(row => reloaded
    ? {...row, copies: 1, loadedCents: row.cents, loadedKey: key}
    : row);
  const pos = sum(invoices, 'cents');
  const loaded = sum(invoices, 'loadedCents');
  const issues = [];
  if (!sum(invoices, 'copies')) {
    issues.push({rule: 'coverage', message: 'The whole trading day is missing.'});
  } else {
    for (const row of invoices) {
      const ref = 'Invoice ' + row.invoice;
      if (!row.copies) {
        issues.push({rule: 'coverage', message: ref + ' is missing.'});
      } else if (row.copies > 1) {
        issues.push({rule: 'invoice', message: ref + (row.copies === 2 ? ' loaded twice.' : ' loaded ' + row.copies + ' times.')});
      } else if (row.loadedCents !== row.cents) {
        issues.push({rule: 'invoice', message: ref + ' has a different total.'});
      }
    }
    const wrong = new Set(invoices.filter(r => r.copies && r.loadedKey !== key).map(r => r.loadedKey));
    for (const value of wrong) {
      issues.push({rule: 'key', message: 'The group key should be ' + key + ' instead of ' + (value || 'blank') + '.'});
    }
  }
  return {name, key, invoices, reloaded, pos, loaded, difference: loaded - pos, issues};
}

export function analyse(run, reloaded = new Set(), skipped = new Set()) {
  const locations = run.locations.map(loc => compare(loc, reloaded.has(loc.name)));
  const rows = locations.flatMap(loc => loc.invoices);
  const pos = sum(locations, 'pos');
  const loaded = sum(locations, 'loaded');
  const checks = Object.keys(rules).map(id => {
    const failures = locations.filter(loc => loc.issues.some(i => i.rule === id)).map(loc => loc.name);
    const state = skipped.has(id) ? 'Skipped' : failures.length ? 'Failed' : 'Passed';
    return {id, label: rules[id], state, failures};
  });
  const values = [money(loaded), sum(rows, 'copies'),
    new Set(rows.filter(r => r.copies && r.loadedKey != null).map(r => r.loadedKey)).size];
  const metrics = definitions.map(([label, dax, requires], i) => {
    const blockers = checks.filter(check => requires.includes(check.id) && check.state !== 'Passed');
    return {label, dax, value: values[i], state: blockers.length ? 'Hold' : 'Ready', blockers};
  });
  const ready = metrics.every(metric => metric.state === 'Ready');
  const failed = locations.filter(loc => loc.issues.some(issue => !skipped.has(issue.rule)));
  const alert = [
    ready ? 'Ready for Power BI.' : 'Hold the Power BI refresh.',
    ...failed.flatMap(loc => loc.issues.filter(i => !skipped.has(i.rule)).map(i => {
      if (i.message.startsWith('The whole')) return loc.name + ' is missing a trading day.';
      if (i.rule === 'key') return loc.name + ' has the wrong group key.';
      return i.message.slice(0, -1) + ' at ' + loc.name + '.';
    })),
    ...(skipped.size ? ['Run the skipped checks before publishing.'] : []),
    ...(ready ? ['Every location reconciles with the source.'] : [])
  ].join(' ');
  return {run, locations, pos, loaded, checks, metrics, ready, alert};
}

export function summaryCSV(reports) {
  const records = [['Run', 'Trading day', 'Time', 'Brand', 'Feed', 'Connector', 'Location',
    'POS AUD', 'Snowflake AUD', 'Difference AUD', 'Reloaded', 'Record findings',
    ...Object.values(rules), ...definitions.map(([name]) => name + ' readiness'), 'Power BI refresh', 'Analyst update']];
  for (const report of reports) {
    const {run, locations, checks, metrics, ready, alert} = report;
    for (const loc of locations) {
      records.push([run.id, run.day, run.time, run.brand, run.feed, run.connector, loc.name,
        ...[loc.pos, loc.loaded, loc.difference].map(cents => (cents / 100).toFixed(2)),
        loc.reloaded ? 'Yes' : 'No', loc.issues.map(issue => issue.message).join(' '),
        ...checks.map(c => c.state), ...metrics.map(m => m.state), ready ? 'Ready' : 'Hold', alert]);
    }
  }
  const quote = field => '"' + String(field).replaceAll('"', '""') + '"';
  return records.map(fields => fields.map(quote).join(',')).join('\r\n') + '\r\n';
}
