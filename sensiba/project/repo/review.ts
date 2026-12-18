export const reviewers = ['Reviewer A', 'Reviewer B'] as const;
export type Reviewer = typeof reviewers[number];
export const issues = ['Missing document', 'Exception'] as const;
export type Issue = typeof issues[number];

export type Item = {
  name: string;
  issue: Issue | null;
  note: string;
};

type Entry = {
  at: number;
  by: string;
  action: string;
  note: string;
};

export type Engagement = {
  id: string;
  service: string;
  title: string;
  items: Item[];
  history: Entry[];
  signedBy: Reviewer | null;
};

type Action =
  | {type: 'flag'; index: number; issue: Issue; note: string}
  | {type: 'resolve'; index: number; note: string}
  | {type: 'sign'; confirmed: boolean};

export function openCount(record: Engagement) {
  return record.items.filter(item => item.issue !== null).length;
}

export function status(record: Engagement) {
  if (record.signedBy) return 'Signed off';
  const count = openCount(record);
  return count ? `${count} open ${count === 1 ? 'item' : 'items'}` : 'Ready for review';
}

export function createHandovers(at = Date.now()): Engagement[] {
  const checked = (name: string): Item => ({name, issue: null, note: ''});
  function handover(id: string, service: string, title: string, items: Item[]): Engagement {
    const flags = items.filter(i => i.issue);
    const note = flags.map(i => `${i.name} (${i.issue?.toLowerCase()}). ${i.note}`).join(' ');
    const history = [{at, by: 'Preparer A', action: 'Handed over for review', note}];
    return {id, service, title, items, history, signedBy: null};
  }

  return [
    handover('ENG-241', 'Assurance & Advisory', 'Cash reconciliation', [
      {name: 'June bank statement', issue: 'Missing document', note: 'The last statement on file ends in May.'},
      {name: 'Bank reconciliation', issue: 'Exception', note: 'The closing balance differs from the ledger.'},
      checked('General ledger')
    ]),
    handover('ENG-242', 'Tax', 'Business tax return', [
      {name: 'Asset register', issue: 'Exception', note: 'The purchase date differs from the invoice.'},
      checked('Purchase invoice'), checked('Depreciation schedule')
    ]),
    handover('ENG-243', 'GRC', 'Access review', [
      checked('User access list'), checked('Change log'), checked('Manager approval')
    ]),
    handover('ENG-244', 'Consulting', 'Lease register review', [
      checked('Lease agreement'), checked('Payment schedule'), checked('Lease register')
    ])
  ];
}

// Return a new record only after the whole decision is valid, including its log entry.
export function review(record: Engagement, by: Reviewer, action: Action, at = Date.now()): Engagement {
  if (record.signedBy) throw new Error('This engagement has already been signed off.');
  if (!reviewers.includes(by)) throw new Error('Choose a reviewer.');
  const append = (action: string, note = '') => [...record.history, {at, by, action, note}];

  if (action.type === 'sign') {
    if (openCount(record)) throw new Error('Resolve all open items before signing off.');
    if (action.confirmed !== true) throw new Error('Confirm you have reviewed the evidence.');
    return {...record, signedBy: by, history: append('Signed off ' + record.id)};
  }

  const item = record.items[action.index];
  if (!item || !Number.isInteger(action.index)) throw new Error('Choose a document.');
  const note = action.note.trim();
  if (!note || note.length > 240) throw new Error('Enter a note of up to 240 characters.');

  let issue: Issue | null;
  let entry: string;
  if (action.type === 'flag') {
    if (item.issue) throw new Error('This item is already flagged.');
    if (!issues.includes(action.issue)) throw new Error('Choose the issue.');
    issue = action.issue;
    entry = `Flagged ${item.name} (${issue.toLowerCase()})`;
  } else if (action.type === 'resolve') {
    if (!item.issue) throw new Error('There is no issue to resolve.');
    issue = null;
    entry = `Resolved ${item.name} (${item.issue.toLowerCase()})`;
  } else {
    throw new Error('Unknown review action.');
  }
  const items = record.items.map((old, i) => i === action.index ? {...old, issue, note} : old);
  return {...record, items, history: append(entry, note)};
}
