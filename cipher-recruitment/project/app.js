import {spaces, interval, openCase, repair, verify, summary} from './repo/bookings.mjs';

const $=id=>document.getElementById(id);
const cases=spaces.map((space,i)=>openCase(space,['delay','conflict','normal'][i]));
for(const space of spaces) $('space').add(new Option(space.name,space.code));
const active=()=>cases[$('space').selectedIndex];
function element(tag,text,cls='') {
  const node=document.createElement(tag);
  node.className=cls;
  node.textContent=text;
  return node;
}

function drawMap(s) {
  $('slot').textContent=s.space.name+' · '+interval(s.space);
  $('systems').replaceChildren();
  $('timing').hidden=s.incident!=='delay' || s.repaired;
  $('conflict').disabled=!!s.rejected;
  $('delay').disabled=!$('timing').hidden && !s.delivery.ack;
  if (!$('timing').hidden) {
    $('latency').value=s.delivery.ms;
    $('reading').value=s.delivery.ms.toLocaleString('en-AU')+' ms';
    $('latency').setAttribute('aria-valuetext',$('reading').value);
  }
  const desk=s.space.code.startsWith('D');
  const nodes=[
    ['Mobile app','mobile',s.mobile.id],
    ['Node.js API','api',s.rows[0].id],
    [desk?'Desk panel':'Door panel',desk?'desk':'panel',s.panel?.id]
  ];
  for(const [name,kind,id] of nodes) {
    const cell=element('div','','system'+(id?'':' problem'));
    const art=element('canvas','');
    art.width=600; art.height=520;
    art.setAttribute('aria-hidden','true');
    const ctx=art.getContext('2d');
    ctx.scale(2,2);
    const status=id?'booked':s.rejected?'conflict':'free';
    window.drawDevice(ctx,kind,status);
    cell.append(art,element('h3',name),element('strong',id?'Booked':s.rejected?'Rejected':'Free'),
      element('span',id || s.rejected || 'No booking'));
    $('systems').append(cell);
  }
}

function showEvents() {
  const service=$('service').value;
  const list=active().events.filter(e=>!service || e.service===service);
  $('events').replaceChildren();
  for(const e of list){
    const item=element('details','',e.problem?'problem':'');
    const line=element('summary','');
    line.append(element('time',e.time),element('b',e.service),
      element('span',e.action,'event'),element('span',e.ms.toLocaleString('en-AU')+' ms','duration'));
    item.append(line,element('code',e.detail));
    $('events').append(item);
  }
}

function showSummary() {
  const s=active();
  const info=summary(s);
  $('headline').textContent=info.title;
  $('reason').textContent=info.reason;
  $('message').textContent=info.note;
  $('copied').textContent='';
  $('repair').hidden=!info.action;
  $('repair').textContent=info.action || '';
  $('verify').classList.toggle('primary',!info.action);
  $('checks').replaceChildren();
  for(const check of s.checks || []) {
    const item=element('div','',check.pass?'pass':'problem');
    item.append(element('strong',check.pass?'Pass':'Fail'),document.createTextNode(check.label));
    $('checks').append(item);
  }
}

function render() {
  $('service').value='';
  drawMap(active());
  showSummary();
  showEvents();
}
$('space').onchange=render;
$('latency').oninput=()=>{
  cases[$('space').selectedIndex]=openCase(active().space,'delay',$('latency').valueAsNumber);
  render();
};
$('service').onchange=showEvents;
for(const [id,incident] of [['conflict','conflict'],['delay','delay'],['reset','normal']]){
  $(id).onclick=()=>{
    cases[$('space').selectedIndex]=openCase(active().space,incident);
    render();
  };
}
$('repair').onclick=()=>{
  repair(active());
  render();
  $('verify').focus({preventScroll:true});
};
$('verify').onclick=()=>{verify(active());showSummary()};
$('copy').onclick=async ()=>{
  const note=$('message').textContent;
  try{
    await navigator.clipboard.writeText(note);
    if($('message').textContent===note) $('copied').textContent='Copied';
  }catch{
    if($('message').textContent!==note) return;
    const range=document.createRange();
    range.selectNodeContents($('message'));
    const selection=getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    $('copied').textContent='Text selected. Choose Copy.';
  }
};
render();
