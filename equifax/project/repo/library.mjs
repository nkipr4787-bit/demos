// Each group of questions shares one versioned answer. Dates use the work day
// in the local records, so opening this page later produces the same decisions.
export const workDay = '2026-12-21';

const sources = [
  {
    topic: 'Access reviews', owner: 'Identity team',
    questions: [['Q01', 'How often do you review staff access?'],
                ['Q05', 'How often are staff permissions checked?']],
    source: 'Access policy', version: 3, shareable: true,
    evidence: 'Managers must check staff permissions every quarter.',
    proposed: 'Managers review staff access every quarter.',
    approved: {version: 2, text: 'Managers review staff access once a year.', due: '2027-02-01'}
  },
  {
    topic: 'Training', owner: 'Security education',
    questions: [['Q02', 'Do new starters complete security training?']],
    source: 'Induction guide', version: 2, shareable: true,
    evidence: 'Include security training in all staff inductions.',
    proposed: 'All new starters complete security training during induction.',
    approved: {version: 2, due: '2027-03-12'}
  },
  {
    topic: 'Recovery tests', owner: 'Service continuity',
    questions: [['Q03', 'Do you test backup recovery?']],
    source: 'Recovery plan', version: 4, shareable: true,
    evidence: 'Run a restore test after each major system change.',
    proposed: 'We test backup recovery after each major system change.',
    approved: {version: 4, due: '2026-12-15'}
  },
  {
    topic: 'Audit reports', owner: 'Assurance team',
    questions: [['Q04', 'Can you share the full internal audit report?']],
    source: 'Audit register', version: 1, shareable: false,
    evidence: 'The full report is restricted to internal reviewers.'
  },
  {
    topic: 'Offboarding', owner: 'Identity team',
    questions: [['Q06', 'Who closes accounts when staff leave?']],
    source: 'Exit procedure', version: 6, shareable: true,
    evidence: 'The identity team must close departing staff accounts.',
    proposed: 'Our identity team closes accounts when staff leave.',
    approved: {version: 6, due: '2027-05-07'}
  },
  {
    topic: 'Retention', owner: 'Records team',
    questions: [['Q07', 'How long do you keep support records?']]
  },
  {
    topic: 'Supplier reviews', owner: 'Supplier assurance',
    questions: [['Q08', 'Do you assess new suppliers?']],
    source: 'Supplier policy', version: 5, shareable: true,
    evidence: 'Review each new supplier before granting access.',
    proposed: 'We assess new suppliers before they receive access.',
    approved: {version: 5, due: '2027-01-28'}
  }
];

export function displayDate(date) {
  return new Date(date+'T00:00:00Z').toLocaleDateString('en-AU', {
    day:'numeric', month:'short', year:'numeric', timeZone:'UTC'
  });
}

function validReview(date) {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && date > workDay &&
    Number.isFinite(Date.parse(date)) && new Date(date).toISOString().slice(0,10) === date;
}

export function assess(entry) {
  const a = entry.approved;
  let finding;
  if (!entry.source || !entry.version || !entry.evidence) finding = 'No source';
  else if (!entry.shareable) finding = 'Internal only';
  else if (!entry.owner || !entry.proposed) finding = 'Incomplete';
  else if (!a) finding = 'Unapproved';
  else if (a.version !== entry.version || a.text !== entry.proposed) finding = 'Policy changed';
  else if (!validReview(a.due)) finding = 'Review due';
  else finding = 'Ready';

  const eligible = !['No source','Internal only','Incomplete'].includes(finding);
  const status = entry.assigned ? 'assigned' : finding === 'Ready' ? 'ready' : 'review';
  return {finding, status, canReview: eligible && status !== 'ready'};
}

function auditRow(entry, action) {
  return {
    ids: entry.questions.map(([id]) => id).join(', '),
    owner: entry.owner,
    source: entry.source ? entry.source+' v'+entry.version : 'No source',
    action,
    due: entry.approved?.due || '',
    approvedVersion: entry.approved?.version || ''
  };
}

export function start() {
  const entries = structuredClone(sources);
  for (const entry of entries) {
    if (entry.approved) entry.approved.text ??= entry.proposed;
  }
  const log = entries.map(e => auditRow(e,assess(e).finding));
  return {entries, log};
}

export function queue(state) {
  return state.entries.flatMap(entry => {
    const result = assess(entry);
    return entry.questions.map(([id,question]) => ({id,question,entry,...result}));
  }).sort((a,b) => a.id.localeCompare(b.id));
}

export function decide(state, id, action, review={}) {
  const row = queue(state).find(q => q.id === id);
  if (!row) throw Error('Choose a question.');
  const {entry, status, canReview} = row;
  const next = {...entry};
  let event;
  if (action === 'assign' && status === 'review') {
    next.assigned = true;
    event = 'Assigned to owner';
  } else if (action === 'recall' && status === 'assigned') {
    next.assigned = false;
    event = 'Returned to queue';
  } else if (action === 'withdraw' && status === 'ready') {
    next.approved = null;
    event = 'Approval withdrawn';
  } else if (action === 'approve' && canReview) {
    if (review.confirmed !== true || review.owner !== entry.owner ||
        review.version !== entry.version || review.text !== entry.proposed) {
      throw Error('Check the current wording and source as the named owner.');
    }
    if (!validReview(review.due)) throw Error('Choose a review date after '+displayDate(workDay)+'.');
    next.approved = {text: entry.proposed, version: entry.version, due: review.due};
    next.assigned = false;
    event = 'Owner approved';
  } else {
    throw Error('This action is unavailable for this answer.');
  }
  return {
    entries: state.entries.map(item => item === entry ? next : item),
    log: [...state.log, auditRow(next,event)]
  };
}

// Keep internal evidence, unapproved wording and routing notes out of replies.
function csv(rows) {
  const quote = value => '"' + String(value).replaceAll('"','""') + '"';
  return rows.map(row => row.map(quote).join(',')).join('\r\n')+'\r\n';
}

export function repliesCSV(state) {
  const rows = queue(state).filter(r => r.status === 'ready');
  return csv([['ID','Question','Answer'], ...rows.map(r => [r.id,r.question,r.entry.approved.text])]);
}

export function auditCSV(state) {
  return csv([['Sequence','Work date','Questions','Decision','Owner','Current source','Approved version','Review due'],
    ...state.log.map((e,i) => [i+1,workDay,e.ids,e.action,e.owner,e.source,e.approvedVersion,e.due])]);
}
