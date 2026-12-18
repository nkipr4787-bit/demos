const day = 86400000;
const format = new Intl.DateTimeFormat('en-AU', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC'
});

function dateNumber(value) {
  const time = Date.parse(value + 'T00:00:00Z');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(time) ||
      new Date(time).toISOString().slice(0, 10) !== value) {
    throw new Error('Enter a valid start and end date.');
  }
  return time / day;
}

function range(first, last) {
  const start = dateNumber(first);
  const end = dateNumber(last);
  if (end < start) throw new Error('Choose an end date on or after the start date.');
  return {start, end};
}

export function dates(start, end) {
  const from = new Date(start * day);
  const to = new Date(end * day);
  return start === end ? format.format(from) : format.formatRange(from, to);
}

export function review({account, from, to, statements}) {
  const {start, end} = range(from, to);
  const total = end - start + 1;
  if (total > 366) throw new Error('Choose up to 366 days at a time.');

  const files = statements.filter(s => s.account === account && s.state !== 'exclude')
    .map(s => ({...s, ...range(s.from, s.to)}));
  const segments = [];
  let covered = 0;
  // Count a day once. An unchecked file can only hold up an uncovered date.
  for (let d = start; d <= end; d++) {
    const active = files.filter(s => s.start <= d && d <= s.end);
    const confirmed = active.filter(s => s.state === 'confirmed');
    const status = confirmed.length ? 'covered' : active.length ? 'check' : 'gap';
    if (status === 'covered') covered++;
    const refs = (confirmed.length ? confirmed : active).map(s => s.id).join(', ');
    const previous = segments.at(-1);
    if (previous?.status === status && previous.refs === refs) previous.end = d;
    else segments.push({start: d, end: d, status, refs});
  }

  const pending = segments.some(s => s.status === 'check');
  const gaps = segments.filter(s => s.status === 'gap').map(s => dates(s.start, s.end));
  const draft = pending || !gaps.length ? '' :
    'Could you send the statement pages for account ' + account +
    ' covering these dates?\n\n' + gaps.map(gap => '• ' + gap).join('\n') +
    '\n\nThank you for your help.';
  return {segments, covered, total, pending, draft};
}

export const cases = [
  {id: '01', account: 'A', from: '2026-08-01', to: '2026-08-20', statements: [
    {id: 'S1', account: 'A', from: '2026-08-01', to: '2026-08-10', state: 'confirmed'},
    {id: 'S2', account: 'A', from: '2026-08-08', to: '2026-08-12', state: 'confirmed'},
    {id: 'S3', account: 'A', from: '2026-08-16', to: '2026-08-20', state: 'confirmed'}
  ]},
  {id: '02', account: 'B', from: '2026-10-01', to: '2026-10-31', statements: [
    {id: 'S4', account: 'B', from: '2026-10-01', to: '2026-10-15', state: 'confirmed'},
    {id: 'S5', account: 'B', from: '2026-10-16', to: '2026-10-31', state: 'check'},
    {id: 'S6', account: 'A', from: '2026-10-01', to: '2026-10-31', state: 'confirmed'}
  ]},
  {id: '03', account: 'A', from: '2026-11-01', to: '2026-11-30', statements: [
    {id: 'S7', account: 'A', from: '2026-10-28', to: '2026-11-15', state: 'confirmed'},
    {id: 'S8', account: 'A', from: '2026-11-16', to: '2026-11-30', state: 'confirmed'}
  ]}
];
