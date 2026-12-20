// Limits belong to this study. Equality is allowed in either direction.
export const metrics = [
  {key:'recovery', name:'Recovery time', unit:'ms', limit:250, min:0, max:500, step:1, direction:'max'},
  {key:'peak', name:'Peak voltage', unit:'pu', limit:1.10, min:0.01, max:1.50, step:0.01, direction:'max'},
  {key:'final', name:'Power at 500 ms', unit:'%', limit:95, min:0, max:120, step:1, direction:'min'}
];

export const defaults = Object.fromEntries(metrics.map(m => [m.key, m.limit]));

export function display(value, metric) {
  if (value === null) return 'Not reached';
  return (metric.key === 'peak' ? value.toFixed(2) : value) + (metric.unit === '%' ? '' : ' ') + metric.unit;
}

export function assess(run, limits) {
  return metrics.map(m => {
    const value = run[m.key], limit = limits[m.key];
    const valid = Number.isFinite(limit) && limit >= m.min && limit <= m.max &&
      Number(limit.toFixed(m.step === 1 ? 0 : 2)) === limit;
    if (!valid) return {...m, value, limit, status:'Invalid limit'};
    if (value === null) return {...m, value, limit, status:'Not reached'};
    const delta = Number((value - limit).toFixed(3));
    const breached = m.direction === 'max' ? delta > 0 : delta < 0;
    const status = breached ? (delta > 0 ? 'Above' : 'Below') : 'Within';
    return {...m, value, limit, status, delta};
  });
}

export function describe(checks) {
  const issues = checks.filter(c => c.status !== 'Within');
  if (!issues.length) return 'All three readings are within the study limits.';
  return issues.map(c => {
    if (c.status === 'Invalid limit') return 'Enter a valid limit for ' + c.name.toLowerCase() + '.';
    if (c.status === 'Not reached') return 'Power did not reach 90% during the 500 ms trace.';
    if (c.key === 'recovery') return 'Power took ' + c.value + ' ms to recover, ' + c.delta + ' ms over the limit.';
    if (c.key === 'peak') return 'Voltage peaked ' + display(c.delta, c) + ' above the limit.';
    return 'At 500 ms, power was ' + Math.abs(c.delta) + ' percentage point' +
      (c.delta === -1 ? '' : 's') + ' below the minimum.';
  }).join(' ');
}

export function draft(run) {
  const recovery = run.recovery === null ? 'Power did not recover' : 'Power recovered in ' + run.recovery + ' ms';
  return recovery + '. Voltage peaked at ' + run.peak.toFixed(2) + ' pu. At 500 ms, power was ' + run.final + '%.';
}

// Only compare numerical statements in the three supported sentences. Reject
// ambiguous edits instead of guessing the meaning of arbitrary report prose.
const pattern = /^Power (?:recovered in (\d+(?:\.\d+)?) ms|did not recover)\. Voltage peaked at (\d+(?:\.\d+)?) pu\. At 500 ms, power was (\d+(?:\.\d+)?)\s*%\.?$/i;
export function compare(run, text) {
  const parts = text.trim().replace(/\s+/g, ' ').match(pattern);
  if (!parts) return null;
  const values = parts.slice(1).map(n => n === undefined ? null : Number(n));
  if (values.some(n => n !== null && !Number.isFinite(n))) return null;
  return metrics.map((m, i) => ({
    ...m, reported:values[i], value:run[m.key], match:values[i] === run[m.key]
  }));
}

export function findings(run, comparison) {
  if (!comparison) return 'I couldn’t read all three figures. Restore the wording and edit only the numbers.';
  const wrong = comparison.filter(row => !row.match);
  if (!wrong.length) return 'All three figures match run ' + run.id + '.';
  return wrong.map(row => {
    const reported = row.reported === null ? 'no recovery' :
      String(row.reported) + (row.unit === '%' ? '' : ' ') + row.unit;
    const measured = row.value === null ? 'no recovery' : display(row.value, row);
    return 'The draft gives ' + reported + ' for ' + row.name.toLowerCase() +
      '. Run ' + run.id + ' shows ' + measured + '.';
  }).join(' ');
}

export function checklist(runs, limits, reviews) {
  const rows = [['Study','Run','Source','Metric','Unit','Measured','Rule','Study limit','Limit check',
    'Reported','Report check','Action']];
  for (const run of runs) {
    const review = reviews.get(run.id);
    assess(run, limits).forEach((c,i) => {
      if (c.status === 'Invalid limit') throw new RangeError('Check the study limits.');
      const entry = review?.[i];
      const state = review === undefined ? 'Unchecked' : !entry ? 'Unreadable' : entry.match ? 'Matches' : 'Mismatch';
      const tasks = [];
      if (c.status !== 'Within') tasks.push('Review trace with engineer');
      if (state !== 'Matches') tasks.push(state === 'Mismatch' ? 'Reconcile draft with run' : 'Check draft');
      rows.push(['Battery 07 (simulated)',run.id,run.tool,c.name,c.unit,c.value ?? 'Not reached',c.direction,
        c.limit,c.status,entry ? entry.reported ?? 'Not reached' : '',state,tasks.join(' / ') || 'No discrepancy']);
    });
  }
  return rows.map(row => row.map(v => '"' + String(v).replaceAll('"','""') + '"').join(',')).join('\r\n') + '\r\n';
}
