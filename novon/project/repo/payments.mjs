// The request ID stays the same across attempts. Event and entry IDs are
// assigned only when a request is accepted or a charge is actually written.
export function parseCents(input) {
  const value = input.trim();
  if (!/^\d{1,4}(\.\d{1,2})?$/.test(value)) return null;
  const [whole, fraction = ''] = value.split('.');
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  return cents > 0 ? cents : null;
}

export function createFlow() {
  const accepted = new Map();
  const queue = new Map();
  const ledger = new Map();
  const latest = new Map();
  let duplicates = 0;

  function record(event, outcome, api, added = 0) {
    const trace = Object.freeze({
      ...event, outcome, api, added, entry: ledger.get(event.id)?.entry
    });
    latest.set(event.id, trace);
    return trace;
  }

  function deliver(event, api, mode) {
    const { id, cents } = event;
    if (mode === 'before') return record(event, 'pending', api);

    // The consumer must also guard the write. A redelivery bypasses the API.
    const existing = ledger.has(id);
    if (!existing) {
      const entry = 'L-' + (ledger.size + 301);
      ledger.set(id, { entry, cents });
    }
    queue.delete(event.eventId);
    if (existing) {
      duplicates++;
      return record(event, 'redelivered', api);
    }
    // The acknowledgement to the app can be lost after the write commits.
    const outcome = mode === 'after' ? 'lost' : api === 201 ? 'posted' : 'recovered';
    return record(event, outcome, api, cents);
  }

  function submit(rawId, amount, mode = 'normal') {
    const id = rawId.trim().toUpperCase();
    const cents = parseCents(amount);
    if (!/^[A-Z0-9][A-Z0-9-]{0,11}$/.test(id)) {
      return { outcome: 'invalid', api: 422, added: 0, field: 'payment',
        reason: 'Use 1 to 12 letters, digits or hyphens. Start with a letter or digit.' };
    }
    if (cents === null) {
      return { outcome: 'invalid', api: 422, added: 0, field: 'amount',
        reason: 'Enter $0.01 to $9,999.99 with up to two decimal places. Use digits and a decimal point only.' };
    }
    const original = accepted.get(id);
    if (original) {
      if (original.cents !== cents) {
        return { ...original, outcome: 'conflict', api: 409, requested: cents, added: 0 };
      }
      if (ledger.has(id)) {
        duplicates++;
        return record(original, 'duplicate', 200);
      }
      // A pending request reuses the original queued event on recovery.
      return deliver(queue.get(original.eventId), 202, mode);
    }

    const event = Object.freeze({ id, cents, eventId: 'E-' + (accepted.size + 501) });
    accepted.set(id, event);
    queue.set(event.eventId, event);
    return deliver(event, 201, mode);
  }

  function find(id) {
    const event = accepted.get(id);
    if (!event) throw new Error('Unknown payment ID.');
    return event;
  }

  return {
    submit,
    retry(id) {
      const event = find(id);
      return submit(id, (event.cents / 100).toFixed(2));
    },
    replay(id) {
      return deliver(find(id), null, 'normal');
    },
    payments: () => [...latest.values()].reverse(),
    totals() {
      let total = 0;
      for (const charge of ledger.values()) total += charge.cents;
      return { queued: queue.size, entries: ledger.size, duplicates, total };
    }
  };
}

// Each check exercises the same code as the form with its own empty ledger.
export const checks = [
  {
    title: 'Reject invalid amounts before queuing.',
    run(flow) {
      const bad = flow.submit('P-1', '3.145');
      return bad.api === 422 && !flow.payments().length && !flow.totals().queued;
    }
  },
  {
    title: 'Recover a queued payment after a worker timeout.',
    run(flow) {
      const first = flow.submit('P-1', '48', 'before');
      if (flow.totals().queued !== 1 || flow.totals().entries) return false;
      const next = flow.retry(first.id);
      return next.eventId === first.eventId && !flow.totals().queued && next.added === 4800;
    }
  },
  {
    title: 'Return the original charge after a lost response.',
    run(flow) {
      const first = flow.submit('P-1', '48', 'after');
      const next = flow.retry(first.id);
      return first.outcome === 'lost' && first.entry === next.entry &&
        next.added === 0 && flow.totals().total === 4800;
    }
  },
  {
    title: 'Block a second charge on event redelivery.',
    run(flow) {
      const first = flow.submit('P-1', '48');
      const next = flow.replay(first.id);
      return next.eventId === first.eventId && next.added === 0 && flow.totals().entries === 1;
    }
  },
  {
    title: 'Reject a different amount under the same ID.',
    run(flow) {
      flow.submit('P-1', '48');
      return flow.submit('P-1', '49').api === 409 && flow.totals().total === 4800;
    }
  }
];
