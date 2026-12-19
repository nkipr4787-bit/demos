export const captures = Array.from({ length: 13 }, (_, i) => ({
  date: new Date(Date.UTC(2026, 8, 3 + 7 * i)).toLocaleDateString('en-AU',
    { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }),
  target: Math.ceil(i / 2)
}));
export const wings = ['West', 'East'];

// Match each wing to a labelled reference using a grid of brightness readings.
// Distance is per cell, so an out-of-view camera can abstain.
export function classify(grid, training) {
  let nearest = Infinity;
  let floors = null;
  for (const ref of training) {
    const distance = grid.reduce((sum, value, j) => sum + (value - ref.grid[j]) ** 2, 0) / grid.length;
    if (distance < nearest) {
      nearest = distance;
      floors = ref.floors;
    }
  }
  return nearest <= 28 ** 2 ? floors : null;
}

export function review(start, end, before, after) {
  if (!(start >= 0 && start < end && end < captures.length)) throw RangeError('Choose two dates in order.');
  const target = captures[end].target;
  return wings.map((wing, i) => {
    const from = before[i], to = after[i];
    const unclear = from == null || to == null || to < from;
    const status = unclear ? 'Check view' : to < target ? 'Review' : 'On plan';
    return { wing, from, to, target, status };
  });
}
export function finding({ wing, from, to, target, status }) {
  if (status === 'Check view') return wing + ' wing needs a clearer view. Check both captures.';
  const floors = to === 1 ? ' floor' : ' floors';
  const movement = from === to ? 'still shows ' + to : 'has risen from ' + from + ' to ' + to;
  return wing + ' wing ' + movement + floors + '. The plan calls for ' + target +
    '.' + (status === 'Review' ? ' Please confirm on site.' : '');
}

export function saveNote(id, start, end, text) {
  if (!text.trim()) throw Error('Enter a field note first.');
  if (!captures[start] || !captures[end] || start >= end) throw RangeError('Invalid dates.');
  return { id, start, end, text: text.trim(), synced: false };
}

// A note keeps the same key throughout retries. Acknowledge only the batch sent.
export function acknowledge(notes, ids) {
  const sent = new Set(ids);
  return notes.map(note => sent.has(note.id) && !note.synced ? { ...note, synced: true } : note);
}
