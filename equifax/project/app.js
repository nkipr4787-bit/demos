import {start, workDay, displayDate, queue, decide, repliesCSV, auditCSV} from './repo/library.mjs';

const el = id => document.getElementById(id);
const narrow = matchMedia('(max-width: 920px)');
let state, selected, expanded, pending;

function describe(row) {
  const {entry, status, finding} = row;
  const reasons = {
    'No source': 'There’s no source for this reply. The owner needs to supply one.',
    'Internal only': 'The owner needs a source cleared for customers before you can use this reply.',
    'Policy changed': 'The policy has changed. Check the new wording before reusing this reply.',
    'Unapproved': 'Approval was withdrawn. The owner needs to check this reply again.',
    'Incomplete': 'This entry needs an owner and a proposed reply.',
  };
  if (finding === 'Ready') return 'Approved for customers. Next review due '+displayDate(entry.approved.due)+'.';
  const reason = finding === 'Review due'
    ? 'Review was due on '+displayDate(entry.approved.due)+'. Check the reply before using it again.'
    : reasons[finding];
  return (status === 'assigned' ? 'With the owner. ' : '')+reason;
}

function detail(row, message) {
  pending = null;
  el('approval').hidden = true;
  el('controls').hidden = false;
  el('detail').hidden = !row;
  if (!row) return;
  const {id,entry,status,canReview} = row;
  el('topic').textContent = id+' · '+entry.topic;
  el('reason').textContent = describe(row);
  el('reason').className = status === 'ready' ? 'pass' : 'issue';
  el('prior').hidden = !entry.approved;
  if (entry.approved) {
    el('answer-label').textContent = (status === 'ready' ? 'Approved reply' : 'Previous reply')+' · v'+entry.approved.version;
    el('answer').textContent = entry.approved.text;
  }
  el('source').hidden = !entry.source;
  if (entry.source) {
    el('policy').textContent = entry.source+' · v'+entry.version;
    el('evidence').textContent = entry.evidence;
  }
  el('owner').textContent = entry.owner;
  el('linked').textContent = entry.questions.map(([key]) => key).join(' and ');
  el('open').hidden = !canReview;
  const route = el('route');
  route.className = !canReview && status === 'review' ? 'primary' : '';
  route.textContent = {review:'Assign to owner',assigned:'Return to queue',ready:'Withdraw approval'}[status];
  route.dataset.action = {review:'assign',assigned:'recall',ready:'withdraw'}[status];
  el('outcome').textContent = message;
}

function historyRows() {
  const latest = [...state.log].reverse();
  const events = expanded ? latest : latest.slice(0,4);
  el('log').innerHTML = events.map(e => {
    const due = e.due ? displayDate(e.due) : '—';
    return `<tr>
      <th scope="row"><button class="link" data-id="${e.ids.split(',')[0]}">${e.ids}</button></th>
      <td>${e.action}<span class="narrow">${e.owner} · ${e.source}${e.due?' · '+due:''}</span></td>
      <td class="wide">${e.owner}</td><td class="wide">${e.source}</td><td class="wide">${due}</td>
    </tr>`;
  }).join('');
  el('more').textContent = expanded ? 'Show latest four' : 'Show all '+latest.length+' entries';
  el('more').setAttribute('aria-expanded',expanded);
}

function render(message='') {
  const all = queue(state);
  el('total').textContent = all.length;
  for (const status of ['ready','review','assigned']) {
    const count = all.filter(r=>r.status===status).length;
    el(status).textContent = count;
    if (status === 'ready') el('export').disabled = !count;
  }
  const filter = el('filter').value;
  const visible = all.filter(r=>filter==='all' || filter===r.status);
  const current = visible.find(r=>r.id===selected) || visible[0];
  selected = current?.id;
  el('rows').innerHTML = visible.map(r => {
    const active = selected === r.id;
    return `<tr class="${active?'selected':''}">
      <th scope="row"><button class="link" data-id="${r.id}" aria-pressed="${active}">${r.id}</button></th>
      <td>${r.question}</td>
      <td class="${r.status==='ready'?'pass':'issue'}">${r.status==='assigned'?'With owner':r.finding}</td>
    </tr>`;
  }).join('') || '<tr><td colspan="3">No questions match this filter.</td></tr>';
  detail(current,message);
  historyRows();
}

function focusDetail(scroll) {
  el('detail').focus({preventScroll:true});
  if (scroll) el('detail').scrollIntoView({block:'start'});
}

for (const id of ['rows','log']) {
  el(id).onclick = event => {
    const button = event.target.closest('tr')?.querySelector('button');
    if (!button) return;
    selected = button.dataset.id;
    if (id === 'log') el('filter').value = 'all';
    render();
    if (id === 'log' || narrow.matches) focusDetail(true);
    else el('rows').querySelector('[aria-pressed=true]').focus({preventScroll:true});
  };
}
el('filter').onchange = () => render();
el('more').onclick = () => {expanded = !expanded; historyRows();};
el('back').onclick = () => {
  el('filter').focus({preventScroll:true});
  el('queue').scrollIntoView({block:'start'});
};

function apply(action,review) {
  state = decide(state,selected,action,review);
  const last = state.log.at(-1);
  // Keep the result visible even when it leaves the filtered queue.
  el('filter').value = 'all';
  const result = {
    assign:'Assigned to '+last.owner, recall:'Returned to the review queue',
    approve:'Ready for export', withdraw:'Removed from ready replies'
  };
  render(result[action]+' · '+last.ids);
  focusDetail(narrow.matches);
}

el('route').onclick = () => apply(el('route').dataset.action);
el('open').onclick = () => {
  const {entry} = queue(state).find(r=>r.id===selected);
  pending = {owner:entry.owner, version:entry.version, text:entry.proposed};
  el('outcome').textContent = el('error').textContent = '';
  el('controls').hidden = true;
  el('approval').hidden = false;
  el('draft').textContent = pending.text;
  el('due').value = '2027-03-21';
  el('confirm').checked = false;
  el('approve').disabled = true;
  el('approve').textContent = entry.questions.length === 1 ? 'Approve reply' : 'Approve both replies';
  el('due').focus({preventScroll:true});
  el('approval').scrollIntoView({block:'nearest'});
};
el('due').oninput = () => {el('error').textContent = '';};
el('confirm').onchange = () => {el('approve').disabled = !el('confirm').checked;};
el('approval').onsubmit = event => {
  event.preventDefault();
  try {
    apply('approve',{...pending, confirmed:el('confirm').checked, due:el('due').value});
  } catch (err) {
    el('error').textContent = err.message;
    el('due').focus();
  }
};
el('cancel').onclick = () => {render(); el('open').focus();};

function download(name,content) {
  const url = URL.createObjectURL(new Blob([content],{type:'text/csv;charset=utf-8'}));
  const a = document.createElement('a');
  a.href = url;
  a.download = name+'.csv';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
el('export').onclick = () => download('ready-replies',repliesCSV(state));
el('download').onclick = () => download('answer-audit',auditCSV(state));

function reset() {
  state = start();
  selected = 'Q01';
  expanded = false;
  el('filter').value = 'all';
  el('guide').open = false;
  render();
}
el('reset').onclick = reset;
el('workday').textContent = displayDate(workDay);
reset();
el('reset').disabled = false;
el('library').hidden = false;
el('loading').hidden = true;
