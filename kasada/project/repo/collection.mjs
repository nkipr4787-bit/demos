export const histories = {
  timeout: {name: 'One timeout', results: ['empty', 'timeout', 'records']},
  missed: {name: 'Missed start', results: ['missed', 'records', 'empty']},
  denied: {name: 'Access denied', results: ['records', 'denied', 'timeout']},
  quiet: {name: 'All quiet', results: ['empty', 'empty', 'empty']}
};

export const labels = {
  empty: 'No records', records: 'Records received', timeout: 'Timed out',
  denied: 'Access denied', missed: 'Didn’t start'
};

// IDs are stable across sources and replays. R10 was seen in a previous run.
const batches = {A: ['R10', 'R11'], B: ['R12', 'R13'], C: ['R11', 'R12']};
const success = result => result === 'empty' || result === 'records';

export function time(minute) {
  const two = n => String(n).padStart(2, '0');
  const days = Math.floor(minute / 1440);
  return (days ? '+' + days + 'd ' : '') + two(Math.floor(minute / 60) % 24) + ':' + two(minute % 60);
}

function record(run, source, result, action) {
  const ids = result === 'records' ? batches[source.id] : [];
  const added = [], skipped = [];
  for (const id of ids) {
    if (run.seen.has(id)) skipped.push(id);
    else {
      run.seen.add(id);
      added.push(id);
    }
  }
  source.result = result;
  if (success(result)) source.lastReply = run.minute;
  source.alerts.push(...added);
  run.log.push({time: time(run.minute), source: source.id, action, result, added, skipped});
}

export function start(history) {
  if (!Object.hasOwn(histories, history)) throw new Error('Choose a run history.');
  const run = {
    minute: 540, seen: new Set(['R10']), log: [],
    sources: ['A', 'B', 'C'].map((id, i) => ({
      id, lastReply: [510, 480, 510][i], alerts: [], access: true
    }))
  };
  histories[history].results.forEach((result, i) => {
    const source = run.sources[i];
    source.access = result !== 'denied';
    record(run, source, result, 'Scheduled');
  });
  return run;
}

export function nextAction(source) {
  if (!source.access) return 'Restore read access';
  if (success(source.result)) return 'Replay';
  return source.result === 'missed' ? 'Start' : 'Retry';
}

export function execute(run, id, reply) {
  const source = run.sources.find(s => s.id === id);
  if (!source) throw new Error('Unknown source.');
  const action = nextAction(source);
  if (!source.access) throw new Error('Read access required.');
  const result = action === 'Replay' ? source.result : reply;
  if (!['empty', 'records', 'timeout'].includes(result)) throw new Error('Choose a reply.');
  run.minute++;
  record(run, source, result, action);
}

export function restoreAccess(run, id) {
  const source = run.sources.find(s => s.id === id);
  if (!source || source.access) throw new Error('No read failure to clear.');
  source.access = true;
  run.log.push({time: time(++run.minute), source: id, action: 'Read access restored'});
}

export function totals(run) {
  return {
    waiting: run.sources.filter(s => !success(s.result)).length,
    newAlerts: run.sources.reduce((sum, s) => sum + s.alerts.length, 0),
    skipped: run.log.reduce((sum, entry) => sum + (entry.skipped?.length ?? 0), 0)
  };
}
