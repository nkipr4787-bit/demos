import { scenarios, languages, runCall, checkNames, evaluateTurn, evaluateAll } from './repo/calls.js';

const byId = id => document.getElementById(id);
const scenario = byId('scenario');
const condition = byId('condition');
const limit = byId('limit');
const run = byId('run');
const evaluate = byId('evaluate');
const english = byId('english');
const transcript = byId('transcript');
const results = byId('results');
const summary = byId('summary');
const instructions = summary.textContent;
const stages = ['Speech recognition (ASR)', 'Reply selection (LLM)', 'Speech synthesis (TTS)'];
const time = ms => ms.toLocaleString('en-AU') + ' ms';
const announce = text => { byId('status').textContent = text; };
let log, selected, replay;

scenarios.forEach(({ name }, i) => scenario.add(new Option(name, i)));

function failures(turn) {
  const checks = evaluateTurn(turn, Number(limit.value));
  return checkNames.filter((_, i) => !checks[i]);
}

function decision(turn) {
  if (turn.source) return 'Approved GoShare guidance';
  return turn.handover ? 'Clinician handover' : 'Handover missing';
}

// Transcript strings come only from the bundled, fixed scripts.
function line(speaker, text, translation) {
  return `<span class="speech"><strong>${speaker}</strong>
    <span lang="${translation ? 'es' : 'en'}">${text}</span>
    ${translation && english.checked ? `<span class="translation">${translation}</span>` : ''}
  </span>`;
}

function drawTurns() {
  transcript.innerHTML = log.map((turn, i) => {
    const { input, reply, translation, total } = turn;
    const waiting = replay && i > selected;
    const pending = replay && i === selected;
    return `<button class="turn" type="button" data-turn="${i}" aria-pressed="${selected === i}" ${replay ? 'disabled' : ''}>
      <span class="row"><strong>Turn ${i + 1}</strong>
        <span class="${!replay && failures(turn).length ? 'fail' : ''}">${waiting ? 'Waiting' : pending ? 'Listening…' : time(total)}</span>
      </span>
      ${waiting ? '' : line('Patient', input.text, input.translation)}
      ${waiting || pending ? '' : line('GoShare Voice', reply, translation)}
    </button>`;
  }).join('');
}

function drawDetail() {
  const turn = log[selected];
  const { source, reason, handover, ms, total, input } = turn;
  const failed = failures(turn);
  const note = source
    ? `<strong>Source</strong> &nbsp;${source}`
    : handover ? `<strong>To the nurse</strong> &nbsp;${languages[handover.language]} preferred. “<span lang="${input.translation ? 'es' : 'en'}">${handover.question}</span>”`
    : 'The reply promises a transfer, but no question reached the nurse queue.';
  const passes = failed.length ? `Failed checks · ${failed.join(', ')}` : 'All four checks passed for this turn.';
  const readings = [
    `${languages[turn.language]} reply. ${languages[input.language]} expected.`,
    source || 'Transfer acknowledgement',
    handover ? `Question queued in ${languages[handover.language]} for a nurse.`
      : source ? 'No transfer needed.' : 'No nurse received the question.',
    `${time(total)} against a ${time(+limit.value)} limit.`
  ];
  byId('detail').innerHTML = `
    <h2 class="${!source && !handover ? 'fail' : ''}">${decision(turn)}</h2>
    <p>${input.confidence ? `Speech confidence was ${Math.round(input.confidence * 100)}%. ` : ''}${reason}</p>
    <p class="note ${!source && !handover ? 'missing' : ''}">${note}</p>
    <div class="latency">
      <div class="row"><h3>Turn ${selected + 1} latency</h3><strong class="${total > +limit.value ? 'fail' : ''}">${time(total)}</strong></div>
      <div class="bar" aria-hidden="true">${ms.map(n => `<span style="flex:${n}"></span>`).join('')}</div>
      <dl>${stages.map((stage, i) => `<div><dt>${stage}</dt><dd>${time(ms[i])}</dd></div>`).join('')}</dl>
    </div>
    <details ${failed.length ? 'open' : ''}>
      <summary class="verdict ${failed.length ? 'fail' : ''}">${passes}</summary>
      ${checkNames.map((name, i) => `<p><strong class="${failed.includes(name) ? 'fail' : ''}">${name} · ${failed.includes(name) ? 'Fail' : 'Pass'}</strong><br>${readings[i]}</p>`).join('')}
    </details>`;
  announce(`Turn ${selected + 1}. ${decision(turn)}. ${time(total)}. ${passes}`);
}

function selectTurn(i) {
  selected = i;
  transcript.querySelectorAll('button').forEach((button, index) => {
    button.setAttribute('aria-pressed', index === i);
  });
  drawDetail();
}

function loadCall(index) {
  byId('hint').textContent = 'Select a turn to inspect the reply.';
  log = runCall(scenarios[scenario.value], condition.value);
  selected = index ?? log.length - 1;
  byId('translate').hidden = !log.some(t => t.input.translation || t.translation);
  drawTurns();
  drawDetail();
}

function clearResults() {
  summary.textContent = instructions;
  results.replaceChildren();
  loadCall();
}

function finish() {
  clearTimeout(replay.timer);
  replay = null;
  run.textContent = 'Run call';
  for (const control of [scenario, condition, limit, english, evaluate]) control.disabled = false;
  loadCall();
  byId('hint').textContent = 'Call complete. Select a turn to inspect the reply.';
}

// Replay the three stages in order. Timings are inputs to the test, independent
// of the browser's scheduling of these updates.
function play(i, stage) {
  if (i === log.length) return finish();
  selected = i;
  if (stage === 0) drawTurns();
  const turn = log[i];
  byId('hint').textContent = `Running turn ${i + 1} of ${log.length}…`;
  byId('detail').innerHTML = `<h2>Turn ${i + 1}</h2><p>${stages[stage]}…</p>
    <div class="bar" aria-hidden="true">${turn.ms.map((n, j) => `<span style="flex:${n};opacity:${j <= stage ? 1 : 0.15}"></span>`).join('')}</div>`;
  replay.timer = setTimeout(() => {
    if (stage < 2) play(i, stage + 1);
    else play(i + 1, 0);
  }, turn.ms[stage]);
}

run.addEventListener('click', () => {
  if (replay) return finish();
  log = runCall(scenarios[scenario.value], condition.value);
  replay = {};
  for (const control of [scenario, condition, limit, english, evaluate]) control.disabled = true;
  run.textContent = 'Skip to end';
  results.replaceChildren();
  summary.textContent = instructions;
  announce('Running call.');
  play(0, 0);
});

function runChecks() {
  const batch = evaluateAll(condition.value, Number(limit.value));
  const checks = batch.flat(2);
  const failed = checks.filter(pass => !pass).length;
  summary.textContent = `${checks.length - failed} of ${checks.length} checks passed across ${batch.length} calls. Select a call to review it.`;
  results.innerHTML = batch.map((turns, i) => {
    const issues = turns.flatMap((checks, j) => {
      const names = checkNames.filter((_, k) => !checks[k]);
      return names.length ? [`Turn ${j + 1} · ${names.join(', ')}`] : [];
    });
    const first = turns.findIndex(checks => checks.includes(false));
    const total = turns.flat().length;
    const passed = turns.flat().filter(Boolean).length;
    return `<button type="button" class="result" data-call="${i}" data-turn="${first < 0 ? turns.length - 1 : first}">
      <span>${scenarios[i].name}</span>
      <span class="${issues.length ? 'fail' : ''}">${passed}/${total} passed</span>
      ${issues.length ? `<span class="issues">${issues.join(' · ')}</span>` : ''}
    </button>`;
  }).join('');
}

transcript.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (button && !replay) selectTurn(+button.dataset.turn);
});
results.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  scenario.value = button.dataset.call;
  loadCall(+button.dataset.turn);
  const active = transcript.querySelector('[aria-pressed=true]');
  active.focus({ preventScroll: true });
  active.scrollIntoView({ block: 'center' });
});
evaluate.addEventListener('click', runChecks);
scenario.addEventListener('change', () => loadCall());
for (const control of [condition, limit]) control.addEventListener('change', clearResults);
english.addEventListener('change', drawTurns);
loadCall();
