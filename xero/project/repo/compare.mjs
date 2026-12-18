// Expected decisions are independent of each provider's replies.
export const bills = [
  { id: 'B01', detail: 'Same supplier and invoice number', expected: 'flag' },
  { id: 'B02', detail: 'Same amount from a different supplier', expected: 'draft' },
  { id: 'B03', detail: 'Repeat invoice with spaces added to its number', expected: 'flag' },
  { id: 'B04', detail: 'Next month’s rent with a new invoice number', expected: 'draft' },
  { id: 'B05', detail: 'Same invoice forwarded twice', expected: 'flag' },
  { id: 'B06', detail: 'First bill from a new supplier', expected: 'draft' },
];

// Local fixtures. A and B have the same number of correct decisions.
export const replies = {
  A: `B01,flag,310,1800
B02,flag,440,2000
B03,flag,570,2500
B04,draft,360,1900
B05,flag,400,2000
B06,draft,290,1800`,
  B: `B01,flag,270,1200
B02,draft,330,1300
B03,draft,390,1800
B04,draft,320,1400
B05,flag,370,1900
B06,draft,210,1400`,
  C: `B01,flag,350,2300
B02,draft,360,2400
B03,flag,640,3000
B04,draft,410,2600
B05,flag,560,2500
B06,draft,290,2200`,
};

function readRun(text) {
  const byId = new Map();
  for (const row of text.trim().split(/\r?\n/)) {
    const parts = row.split(',').map(part => part.trim());
    const [id, action, ms, micros] = parts;
    if (parts.length !== 4 || !bills.some(bill => bill.id === id)) {
      throw new Error('Use four fields per row and bill IDs B01 to B06.');
    }
    if (byId.has(id)) throw new Error(`Include ${id} only once.`);
    if (!['draft', 'flag'].includes(action)) throw new Error(`Use draft or flag for ${id}.`);
    if (![ms, micros].every(value => /^\d{1,9}$/.test(value))) {
      throw new Error(`Enter whole numbers from 0 to 999999999 for ${id}.`);
    }
    byId.set(id, { action, ms: Number(ms), micros: Number(micros) });
  }
  const missing = bills.filter(bill => !byId.has(bill.id));
  if (missing.length) throw new Error('Add replies for ' + missing.map(b => b.id).join(', ') + '.');
  return byId;
}

function totals(rows) {
  const micros = rows.reduce((sum, row) => sum + row.micros, 0);
  return {
    correct: rows.filter(row => row.action === row.expected).length,
    slowest: Math.max(...rows.map(row => row.ms)),
    audPerThousand: micros / (1000 * rows.length),
  };
}

export function compare(text, { maxMs, budgetCents }) {
  if (![maxMs, budgetCents].every(n => Number.isSafeInteger(n) && n >= 0 && n <= 1e9)) {
    throw new Error('Use a non-negative time and budget.');
  }
  const current = readRun(replies.A);
  const candidate = readRun(text);
  const rows = bills.map(bill => ({
    ...bill,
    current: current.get(bill.id),
    candidate: candidate.get(bill.id),
    changed: current.get(bill.id).action !== candidate.get(bill.id).action,
  }));
  const before = totals(rows.map(row => ({ ...row.current, expected: row.expected })));
  const after = totals(rows.map(row => ({ ...row.candidate, expected: row.expected })));
  const reasons = [];
  for (const row of rows) {
    if (row.expected === 'flag' && row.candidate.action === 'draft') {
      reasons.push(`${row.id} would become a second draft of the same bill.`);
    }
  }
  if (after.correct < before.correct) reasons.push('Fewer bills have the correct decision.');
  if (after.slowest > maxMs) reasons.push('The slowest reply exceeds the time limit.');
  // Compare integer amounts before rounding for display.
  const cost = rows.reduce((sum, row) => sum + row.candidate.micros, 0);
  if (cost > budgetCents * 10 * rows.length) reasons.push('The cost exceeds the budget.');
  return { before, after, maxMs, budgetCents, rows, reasons, pass: reasons.length === 0 };
}
