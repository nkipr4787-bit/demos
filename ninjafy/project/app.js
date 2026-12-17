import {onboard} from './repo/teammate.mjs';

const el = id => document.getElementById(id);
const money = cents => '$'+(cents/100).toFixed(2);
const issues = {
  approval:'Totals match', difference:'Totals differ', missing:'Missing supplier copy',
  permission:'Posting access required', access:'Read access required', match:'Totals match'
};
const states = {finance:'With Finance',admin:'With the administrator',posted:'Approved and posted locally',checked:'Check complete'};
let run;

function draw() {
  const tickets = run.tickets();
  el('summary').textContent = tickets.filter(t => t.status === 'open').length +
    ' waiting for review · '+run.posted().size+' posted';
  el('queue').replaceChildren();
  for (const t of tickets) {
    const li = document.createElement('li');
    li.id = t.id;
    const heading = document.createElement('h3');
    heading.textContent = t.id+' · '+issues[t.issue];
    const detail = document.createElement('p');
    detail.textContent = t.missing ? t.missing+' disconnected.' :
      'Ledger '+money(t.entered)+' · '+(t.supplier === null ? 'No file found' : 'Supplier '+money(t.supplier));
    li.append(heading,detail);
    if (t.status === 'open') {
      const buttons = document.createElement('div');
      buttons.className = 'buttons';
      function button(action, label) {
        const control = document.createElement('button');
        control.textContent = label;
        control.dataset.action = action;
        control.setAttribute('aria-label',label+' for '+t.id);
        if (action === 'approve') control.className = 'primary';
        control.addEventListener('click', () => {
          run.resolve(t.id, action);
          draw();
          el(t.id).querySelector('strong').focus({preventScroll:true});
        });
        buttons.append(control);
      }
      if (t.issue === 'approval') button('approve','Approve posting');
      button('assign', ['access','permission'].includes(t.issue) ? 'Assign to admin' : 'Assign to Finance');
      li.append(buttons);
    } else {
      const result = document.createElement('strong');
      result.tabIndex = -1;
      result.textContent = states[t.status];
      li.append(result);
    }
    el('queue').append(li);
  }
}
function start() {
  run = onboard({outcome:el('outcome').value,ledger:el('ledger').value,files:el('files').value});
  draw();
}
el('setup').addEventListener('change', () => {
  run = null;
  el('queue').replaceChildren();
  el('summary').textContent = 'Run the invoices to apply the new permissions.';
});
el('setup').addEventListener('submit', e => { e.preventDefault(); start(); });
start();
