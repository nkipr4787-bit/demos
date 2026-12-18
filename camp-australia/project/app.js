import { bookingService, sessions } from './repo/bookings.mjs';

const el = id => document.getElementById(id);
for (const [value, label] of Object.entries(sessions)) {
  const selected = value === 'monPM';
  el('session').add(new Option(label, value, selected, selected));
}

let service, lastRequest, lastEvent, serial;

function log(title, text) {
  const li = document.createElement('li');
  const heading = document.createElement('strong');
  heading.textContent = title;
  li.append(heading, text);
  el('history').prepend(li);
  el('empty').hidden = true;
}

function render() {
  const { attempts, bookings, confirmations } = service.snapshot();
  el('attempts').textContent = attempts;
  el('bookings').textContent = bookings.length;
  el('confirmations').textContent = confirmations.length;
  el('retry').disabled = !lastRequest;
  el('replay').disabled = !lastEvent;
  el('family').replaceChildren();
  for (const b of confirmations) {
    const li = document.createElement('li');
    li.textContent = `Confirmed booking ${b.id} · Child ${b.child} · ${sessions[b.session]}`;
    el('family').append(li);
  }
}

function confirmEvent() {
  const first = service.deliver(lastEvent);
  log(`Event ${lastEvent}`, first ? 'Added one confirmation for the family.' :
    'Already delivered. The family still has the original confirmation.');
  render();
}

function submit(drop) {
  const { outcome, booking } = service.book(lastRequest);
  const { id, session, child, event } = booking;
  const message = {
    created: `Created ${id} for Child ${child}, ${sessions[session]}.`,
    retry: `Same request. Returned the original booking ${id}.`,
    existing: `Child ${child} already has ${sessions[session].toLowerCase()} care. Reused ${id}.`,
  };
  el('reply').textContent = drop ? 'No reply to the booking request. Check your confirmations.' :
    `The booking page returned ${id}.`;
  log(`Request ${lastRequest.request}`, message[outcome] + (drop ? ' The reply was lost.' : ''));
  lastEvent = event;
  if (outcome === 'created') confirmEvent();
  else render();
}

function tap(twice) {
  lastRequest = { request: 'R' + ++serial, child: el('child').value, session: el('session').value };
  submit(el('drop').checked);
  if (twice) submit(false);
}

function reset() {
  service = bookingService();
  lastRequest = lastEvent = null;
  serial = 0;
  el('reply').textContent = 'No bookings yet.';
  el('history').replaceChildren();
  el('empty').hidden = false;
  render();
}

el('once').addEventListener('click', () => tap(false));
el('twice').addEventListener('click', () => tap(true));
el('retry').addEventListener('click', () => submit(false));
el('replay').addEventListener('click', confirmEvent);
el('booking').addEventListener('reset', reset);
reset();
