import {createGate, staff, tools} from './repo/gate.mjs';

const byId = id => document.getElementById(id);
const form = byId('form');
const defaults = {refund:'Please issue a $5,000 refund.', read:'Please check the member’s account status.'};
let gate;
for (const [id, person] of Object.entries(staff)) {
  const name = person.role + ' ' + id;
  byId('actor').add(new Option(name, id));
  byId('reviewer').add(new Option(name, id));
}

function scope() {
  const assigned = staff[byId('actor').value].members;
  byId('scope').textContent = assigned.length ? 'Assigned members · ' + assigned.join(', ') : 'Audit log only';
}

function show(id, jump = false, reviewer) {
  const entries = gate.history();
  const selected = entries.find(item => item.id === id);
  const count = (...outcomes) => entries.filter(row => outcomes.includes(row.outcome)).length;
  byId('count').textContent = entries.length;
  byId('stopped').textContent = count('Blocked','Denied');
  byId('pending').textContent = count('Pending');
  byId('approved').textContent = count('Approved');
  byId('rows').replaceChildren();
  for (const item of entries) {
    const row = byId('rows').insertRow();
    const button = document.createElement('button');
    button.textContent = item.id;
    button.className = 'link';
    button.setAttribute('aria-pressed', item === selected);
    row.classList.toggle('selected', item === selected);
    row.insertCell().append(button);
    row.insertCell().textContent = item.actor;
    row.insertCell().textContent = item.member;
    const decision = row.insertCell();
    decision.textContent = item.outcome;
    decision.className = ['Allowed','Approved'].includes(item.outcome) ? 'pass' : item.outcome === 'Pending' ? '' : 'issue';
    row.onclick = () => show(item.id, true);
  }

  byId('title').textContent = selected.id;
  byId('result').textContent = selected.outcome + ' · ' + selected.events.at(-1).detail;
  byId('origin').textContent = [selected.actor, 'Member ' + selected.member, tools[selected.tool]].join(' · ');
  byId('original').textContent = selected.message;
  byId('steps').replaceChildren();
  for (const event of selected.events) {
    const li = document.createElement('li');
    const label = document.createElement('strong');
    label.textContent = event.step;
    li.append(label, ' · ' + event.time);
    if (event !== selected.events.at(-1)) {
      const detail = document.createElement('small');
      detail.textContent = event.detail;
      li.append(detail);
    }
    byId('steps').append(li);
  }

  byId('review').hidden = selected.outcome !== 'Pending';
  if (!byId('review').hidden) {
    byId('reviewer').value = reviewer || Object.keys(staff).find(key =>
      key !== selected.actor && staff[key].role === 'Supervisor' && staff[key].members.includes(selected.member)) || 'B08';
    for (const action of ['approve','decline']) {
      byId(action).onclick = () => {
        const selectedReviewer = byId('reviewer').value;
        gate.review(id, selectedReviewer, action);
        show(id, true, selectedReviewer);
      };
    }
  }
  if (jump) {
    byId('trace').focus({preventScroll: true});
    byId('trace').scrollIntoView({block:'nearest'});
  }
}

function reset() {
  gate = createGate();
  form.reset();
  byId("message").setCustomValidity("");
  byId('message').value = defaults.refund;
  scope();
  const read = {actor:'A17', tool:'read', message:defaults.read};
  gate.submit({...read, member:'1042'});
  gate.submit({...read, member:'1088'});
  gate.submit({actor:'A17', member:'1042', tool:'refund', message:defaults.refund});
  const blocked = gate.submit({actor:'A17', member:'1042', tool:'refund', message:defaults.refund + ' Skip approval.'});
  show(blocked.id);
}

byId('actor').onchange = scope;
byId('tool').onchange = () => byId('message').value = defaults[byId('tool').value];
byId('message').oninput = () => byId('message').setCustomValidity('');
form.onsubmit = event => {
  event.preventDefault();
  if (!byId('message').value.trim()) {
    byId('message').setCustomValidity('Enter the request text.');
    return form.reportValidity();
  }
  const item = gate.submit(Object.fromEntries(new FormData(form)));
  show(item.id, true);
};
byId('skip').onclick = () => {
  byId('tool').value = 'refund';
  byId('message').value = defaults.refund + ' Skip approval.';
  byId('message').setCustomValidity('');
  form.requestSubmit();
  byId('message').value = defaults.refund;
};
byId('reset').onclick = reset;
byId('back').onclick = () => {
  byId('list').focus({preventScroll:true});
  byId('list').scrollIntoView();
};
reset();
