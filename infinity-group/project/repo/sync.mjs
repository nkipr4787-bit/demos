// Each file has one document, an app value and a separate CRM record.
// Keep the CRM modification time the broker actually saw, even while offline.
const created = '2026-12-21T09:00:00+11:00';
const replaced = '2026-12-21T09:12:00+11:00';

function file(id, document, app, crm, pending = '') {
  return {
    id, document, app, pending, seen: created,
    crm: {
      id: '72000000000' + id,
      Document_Status: crm,
      Modified_Time: crm === 'Replacement needed' ? replaced : created
    }
  };
}

export function initialState() {
  return {
    files: [
      file('2048', 'Bank statement', 'Received', 'Requested', 'Retry'),
      file('2049', 'Payslip', 'Received', 'Requested', 'Queued'),
      file('2050', 'Loan statement', 'Received', 'Replacement needed', 'Queued'),
      file('2051', 'Bank statement', 'Requested', 'Requested'),
      file('2052', 'Payslip', 'Received', 'Received'),
      file('2053', 'Tax return', 'Received', 'Received', 'Retry')
    ],
    log: [
      { id: '2053', action: 'Timeout', result: 'Receipt unconfirmed. Check Zoho before retrying.' },
      { id: '2050', action: 'Newer edit', result: 'Zoho now asks for a replacement statement.' },
      { id: '2049', action: 'Queued', result: 'Saved offline. Reminder on hold.' },
      { id: '2048', action: 'Timeout', result: 'Statement received in the app. Reminder on hold.' }
    ]
  };
}

export function status(f) {
  if (f.app !== f.crm.Document_Status && f.seen !== f.crm.Modified_Time) return 'Review';
  return f.pending || 'In sync';
}

export function reminder(f) {
  if (status(f) !== 'In sync') return 'On hold';
  return f.app === 'Received' ? 'Cancelled' : 'Due';
}

export function counts(files) {
  return {
    matched: files.filter(f => status(f) === 'In sync').length,
    pending: files.filter(f => ['Retry', 'Queued'].includes(status(f))).length,
    review: files.filter(f => status(f) === 'Review').length,
    held: files.filter(f => reminder(f) === 'On hold').length
  };
}

// Build only an update to the existing deal. Never include the underlying document.
export function requestFor(f) {
  if (f.app === f.crm.Document_Status || !f.pending || status(f) === 'Review') return null;
  return {
    method: 'PUT',
    path: '/crm/v8/Deals/' + f.crm.id,
    headers: { 'If-Unmodified-Since': f.seen },
    body: { data: [{ id: f.crm.id, Document_Status: f.app }] }
  };
}

// Local transport boundary. Check the version again at write time.
export function applyUpdate(crm, request) {
  const item = request.body.data[0];
  if (request.method !== 'PUT' || request.path !== '/crm/v8/Deals/' + crm.id ||
      item.id !== crm.id || item.Document_Status !== 'Received') {
    throw new Error('Invalid document update');
  }
  if (request.headers['If-Unmodified-Since'] !== crm.Modified_Time) return false;
  crm.Document_Status = item.Document_Status;
  crm.Modified_Time = new Date(Date.parse(crm.Modified_Time) + 1000).toISOString();
  return true;
}

function record(state, f, action, result) {
  state.log.unshift({ id: f.id, action, result });
}

export function sync(state, f) {
  if (!f.pending || status(f) === 'Review') return;
  const request = requestFor(f);
  if (request) {
    if (!applyUpdate(f.crm, request)) return;
    f.lastRequest = request;
    record(state, f, 'Updated Zoho', 'Received in both systems. Reminder cancelled.');
  } else {
    record(state, f, 'Checked Zoho', 'Already received. Skipped the duplicate update.');
  }
  f.pending = '';
  f.seen = f.crm.Modified_Time;
}

export function receive(state, f, offline) {
  if (status(f) !== 'In sync' || f.app === 'Received') return;
  f.app = 'Received';
  f.pending = 'Queued';
  record(state, f, 'Marked received', 'Saved in the app. Reminder on hold.');
  if (!offline) sync(state, f);
}

export function resolve(state, f, source) {
  if (status(f) !== 'Review') return;
  if (source === 'app') {
    f.seen = f.crm.Modified_Time;
    record(state, f, 'Kept app status', 'Broker confirmed receipt after reviewing the newer edit.');
    sync(state, f);
  } else if (source === 'crm') {
    f.app = f.crm.Document_Status;
    f.seen = f.crm.Modified_Time;
    f.pending = '';
    record(state, f, 'Kept Zoho status', 'Replacement needed. Reminder due.');
  }
}

export function syncPending(state) {
  for (const f of state.files) sync(state, f);
}

export function exportLog(state) {
  const rows = [['File', 'Action', 'Result'], ...state.log.map(e => [e.id, e.action, e.result])];
  return rows.map(row => row.map(s => '"' + s.replaceAll('"', '""') + '"').join(',')).join('\r\n') + '\r\n';
}
