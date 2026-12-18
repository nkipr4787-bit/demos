export const sessions = {
  monAM: 'Monday before school',
  monPM: 'Monday after school',
  tuePM: 'Tuesday after school',
};

// Synchronous in-memory writes model one transaction per request.
export function bookingService() {
  const byRequest = new Map();
  const byPlace = new Map();
  const events = new Map();
  const confirmed = new Set();
  let attempts = 0;

  function book({ request, child, session }) {
    if (!/^R[1-9]\d*$/.test(request) || !['01', '02'].includes(child) ||
        !Object.hasOwn(sessions, session)) {
      throw new Error('Invalid booking request.');
    }
    const prior = byRequest.get(request);
    if (prior && (child !== prior.child || session !== prior.session)) {
      throw new Error('This request reference belongs to a different booking.');
    }
    attempts++;
    if (prior) return { outcome: 'retry', booking: prior };

    // Two separate taps or devices can generate different request references.
    const place = child + '/' + session;
    const existing = byPlace.get(place);
    if (existing) {
      byRequest.set(request, existing);
      return { outcome: 'existing', booking: existing };
    }

    const next = byPlace.size + 1;
    const booking = Object.freeze({ id: 'B' + next, child, session, event: 'E' + next });
    byPlace.set(place, booking);
    byRequest.set(request, booking);
    events.set(booking.event, booking);
    return { outcome: 'created', booking };
  }

  function deliver(event) {
    if (!events.has(event)) throw new Error('Unknown booking event.');
    if (confirmed.has(event)) return false;
    confirmed.add(event);
    return true;
  }

  function snapshot() {
    return {
      attempts,
      bookings: [...byPlace.values()],
      confirmations: [...confirmed].map(event => events.get(event)),
    };
  }

  return { book, deliver, snapshot };
}
