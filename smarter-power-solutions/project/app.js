import {metrics, defaults, display, assess, describe, draft, compare, findings, checklist} from './repo/checks.mjs';

const $ = id => document.getElementById(id);
const reviews = new Map();
const drafts = new Map();
const limits = {...defaults};
let times, runs, active;

// Transcription errors are confined to the draft, never the underlying traces.
const originals = {
  'B-01': {recovery:200, peak:1.05, final:99},
  'B-02': {recovery:230, peak:1.06, final:98},
  'B-03': {recovery:240, peak:1.03, final:93}
};

function initialise() {
  for (const run of runs) {
    const button = document.createElement('button');
    button.textContent = run.tool;
    button.append(document.createElement('span'));
    button.addEventListener('click', () => select(run));
    $('runs').append(button);
  }
  for (const m of metrics) {
    const row = $('checks').insertRow();
    row.innerHTML = '<th scope="row"></th><td></td><td><label></label></td><td></td>';
    row.cells[0].textContent = m.name;
    const label = row.querySelector('label');
    label.textContent = m.direction === 'max' ? '≤' : '≥';
    const input = document.createElement('input');
    Object.assign(input, {type:'number',id:m.key,min:m.min,max:m.max,step:m.step,required:true,
      inputMode:m.step === 1 ? 'numeric' : 'decimal'});
    input.setAttribute('aria-label', [m.name,m.direction === 'max' ? 'maximum' : 'minimum',m.unit].join(' '));
    input.addEventListener('input', () => {
      limits[m.key] = input.valueAsNumber;
      update();
    });
    label.append(input);
  }
  $('loading').hidden = true;
  $('workspace').hidden = false;
  reset();
  new ResizeObserver(plot).observe($('chart'));
}

function reset() {
  Object.assign(limits, defaults);
  for (const m of metrics) $(m.key).value = m.limit.toFixed(m.step === 1 ? 0 : 2);
  reviews.clear();
  for (const run of runs) drafts.set(run.id, draft(originals[run.id] || run));
  $('series').value = 'power';
  select(runs.find(run => run.id === 'B-02') || runs[0]);
}

function select(run) {
  active = run;
  $('draft-title').textContent = 'Draft report for ' + run.id;
  $('draft').value = drafts.get(run.id);
  focusReading();
  update();
}

function focusReading() {
  $('probe').value = $('series').value === 'power' ? active.recovery ?? 500 :
    times[active.voltage.indexOf(active.peak)];
}

function update() {
  const checks = assess(active, limits);
  const invalid = checks.some(c => c.status === 'Invalid limit');
  runs.forEach((run, i) => {
    const button = $('runs').children[i];
    const count = assess(run, limits).filter(c => c.status !== 'Within').length;
    const status = invalid ? 'Check limits' : !count ? 'Clear' : count + (count === 1 ? ' flag' : ' flags');
    button.setAttribute('aria-pressed', run === active);
    button.lastChild.className = count ? 'over' : 'ok';
    button.lastChild.textContent = run.id + ' · ' + status;
  });
  checks.forEach((c,i) => {
    const cells = $('checks').rows[i].cells;
    cells[1].textContent = display(c.value,c);
    cells[3].textContent = c.status === 'Invalid limit' ? 'Invalid' : c.status;
    cells[3].className = c.status === 'Within' ? 'ok' : 'over';
    $(c.key).setAttribute('aria-invalid',c.status === 'Invalid limit');
  });
  $('summary').textContent = describe(checks);
  $('summary').className = invalid ? 'over' : '';
  $('export').disabled = invalid;
  plot();
  showReview();
}

function plot() {
  const svg = $('chart'), w = svg.clientWidth, h = svg.clientHeight;
  if (!w || !h) return;
  const power = $('series').value === 'power';
  const trace = power ? active.power : active.voltage;
  const max = power ? 120 : 1.5;
  const idx = times.indexOf(Number($('probe').value));
  const reading = times[idx] + ' ms · ' + display(trace[idx],metrics[power ? 2 : 1]);
  $('reading').textContent = reading;
  $('probe').setAttribute('aria-valuetext',reading);
  const x = t => 41 + t*(w-57)/500;
  const y = v => 10 + (1-v/max)*(h-36);
  const line = (x1,y1,x2,y2,colour,style='') =>
    '<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+colour+'" '+style+'/>';
  const text = (tx,ty,s,anchor) =>
    '<text x="'+tx+'" y="'+ty+'" text-anchor="'+anchor+'">'+s+'</text>';
  let out = '';
  const guide = power ? metrics[0] : metrics[1];
  $('guide').textContent = $(guide.key).getAttribute('aria-invalid') === 'true' ? '' :
    display(limits[guide.key],guide) + ' limit';
  const axis = power ? [0,30,60,90,120] : [0,.3,.6,.9,1.2,1.5];
  for (const n of axis) {
    out += line(x(0),y(n),x(500),y(n),'#d4dfeb') +
      text(x(0)-7,y(n)+4, power ? n+'%' : n.toFixed(1),'end');
  }
  for (let t=0;t<=500;t+=100) out += text(x(t),h-5,t,'middle');
  const points = trace.map((v,i) => x(times[i])+','+y(v)).join(' ');
  out += '<defs><linearGradient id="shade" x2="0" y2="1"><stop stop-color="#99d9f0" stop-opacity=".7"/><stop offset="1" stop-color="#e9f7fc" stop-opacity=".22"/></linearGradient></defs>';
  out += '<polygon fill="url(#shade)" points="'+x(0)+','+y(0)+' '+points+' '+x(500)+','+y(0)+'"/>';
  const dash = 'stroke-dasharray="5 4" stroke-width="1.8"';
  if (power) {
    out += line(x(0),y(90),x(500),y(90),'#496890',dash);
    if ($('recovery').getAttribute('aria-invalid') === 'false') {
      out += line(x(limits.recovery),y(0),x(limits.recovery),y(max),'#a4212c',dash);
    }
  } else if ($('peak').getAttribute('aria-invalid') === 'false') {
    out += line(x(0),y(limits.peak),x(500),y(limits.peak),'#a4212c',dash);
  }
  out += '<polyline fill="none" stroke="#003591" stroke-linejoin="round" stroke-width="3.5" points="'+points+'"/>';
  const px=x(times[idx]), py=y(trace[idx]);
  out += line(px,py,px,y(0),'#003591') +
    '<circle cx="'+px+'" cy="'+py+'" r="6" fill="#003591" stroke="white" stroke-width="2.5"/>';
  svg.innerHTML = out;
  svg.setAttribute('aria-label',active.tool + (power ? ' power as a percentage of pre-fault power' :
    ' voltage in per unit') + '. ' + reading);
}

function showReview() {
  const review = reviews.get(active.id);
  const result = $('findings');
  result.replaceChildren();
  const message = document.createElement('p');
  $('correct').hidden = true;
  if (review === undefined) {
    message.textContent = 'Check the draft against run ' + active.id + ' to find any differences.';
  } else {
    message.textContent = findings(active,review);
    const matches = review?.every(row => row.match);
    message.className = matches ? 'ok' : 'over';
    $('correct').hidden = !review || matches;
  }
  result.append(message);
  if (review) {
    const extra = document.createElement('p');
    const flags = assess(active,limits).filter(c => c.status !== 'Within');
    if ($('export').disabled) extra.textContent = 'Check the study limits before exporting.';
    else if (flags.length) extra.textContent = 'Ask an engineer to review ' +
      flags.map(c=>c.name.toLowerCase()).join(' and ') + ' against the study limits.';
    else extra.textContent = 'The trace is within all three study limits.';
    result.append(extra);
  }
  const count = [...reviews.values()].filter(Boolean).length;
  $('progress').textContent = $('export').disabled ? 'Fix the limits before exporting.' :
    'All runs included · ' + count + ' of ' + runs.length + ' drafts checked';
}

function edit() {
  drafts.set(active.id,$('draft').value);
  reviews.delete(active.id);
  showReview();
}
function check() {
  reviews.set(active.id, compare(active,$('draft').value));
  showReview();
}

$('probe').addEventListener('input',plot);
$('series').addEventListener('change', () => {focusReading();plot()});
$('draft').addEventListener('input',edit);
$('check').addEventListener('click',check);
$('restore').addEventListener('click', () => {
  $('draft').value = draft(originals[active.id] || active);
  edit();
});
$('correct').addEventListener('click', () => {
  $('draft').value = draft(active);
  edit();
  check();
  $('check').focus({preventScroll:true});
});
$('export').addEventListener('click', () => {
  const csv = checklist(runs,limits,reviews);
  const url = URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
  const a = document.createElement('a');
  a.href=url;
  a.download='battery-07-checklist.csv';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(url),10000);
});
$('reset').addEventListener('click',reset);

try {
  const response = await fetch('study.json');
  if (!response.ok) throw new Error('Study unavailable');
  ({times,runs} = await response.json());
  initialise();
} catch (e) {
  $('loading').hidden = false;
  $('loading').textContent = 'The study could not load. Refresh to try again.';
  $('reset').disabled = true;
  console.error(e);
}
