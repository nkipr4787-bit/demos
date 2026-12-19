// One session per workspace. Times are minutes since midnight in Melbourne.
export const spaces = [
  {name:'Room 04', code:'R04', start:600, end:630, number:104},
  {name:'Desk 12', code:'D12', start:660, end:720, number:212},
  {name:'Room 08', code:'R08', start:870, end:915, number:108},
];
export const budget = 500;
const pad = n => String(n).padStart(2,'0');
const clock = m => pad(Math.floor(m/60)) + ':' + pad(m%60);
export const interval = row => clock(row.start) + '–' + clock(row.end);
const overlaps = (a,b) => a.code===b.code && a.start<b.end && b.start<a.end;
const sameSlot = (a,b) => a.code===b.code && a.start===b.start && a.end===b.end;

// Use the same key on a retry. Never replace a committed reservation on a clash.
export function reserve(rows, request, id) {
  const {start,end,code,key} = request;
  if (!key || !code || !Number.isInteger(start) || !Number.isInteger(end) ||
      start<0 || end>1440 || start>=end) return {status:400};
  const original = rows.find(row=>row.key===key);
  if (original) return {status:sameSlot(original,request)?200:409, row:original};
  const existing = rows.find(row=>overlaps(row,request));
  if (existing) return {status:409,row:existing};
  const row = {id,code,start,end,key};
  rows.push(row);
  return {status:201,row};
}

function record(s,service,action,ms,detail,problem=false) {
  s.elapsed += ms;
  const time = clock(s.space.start-2) + ':' + pad(Math.floor(s.elapsed/1000)) +
    '.' + String(s.elapsed%1000).padStart(3,'0');
  s.events.push({service,action,ms,detail,problem,time});
}

function dispatch(s,ms) {
  const row = s.rows.find(r=>r.id===s.delivery.booking);
  if (!row) return;
  const doc = s.delivery;
  doc.attempts++;
  doc.ms = ms;
  doc.ack = ms<=budget;
  if (doc.ack) {
    s.panel={...row};
    s.rejected=null;
  }
  record(s,'Panel',doc.ack?'Panel confirmed':'Delivery timed out',ms,
    doc.event+' · '+row.id+' → '+row.code+' · attempt '+doc.attempts+
    ' · '+(doc.ack?'acknowledged':'no acknowledgement within '+budget+' ms'),!doc.ack);
  record(s,'MongoDB',doc.ack?'Delivery recorded':'Update queued',3,
    'deliveries.updateOne({ event: "'+doc.event+'" }, { $set: { ack: '+doc.ack+
    ', attempts: '+doc.attempts+' } })');
}

export function openCase(space, incident='normal', latency=1240) {
  const {name,number,code,start,end}=space;
  const s={space,incident,rows:[],events:[],elapsed:0,panel:null,rejected:null,
           repaired:false,checks:null};
  const request={code,start,end,key:'M-'+number};
  const {row}=reserve(s.rows,request,'BK-'+number);
  s.mobile={...row};
  record(s,'SQL Server','Reservation saved',8,
    'INSERT INTO bookings (id, space, starts, ends) VALUES ('+
    [row.id,code,clock(start),clock(end)].map(v=>"'"+v+"'").join(', ')+')');
  s.delivery={event:'EV-'+number,booking:row.id,attempts:0,ack:false};
  record(s,'MongoDB','Panel update created',4,
    'deliveries.insertOne({ event: "'+s.delivery.event+'", booking: "'+row.id+'", ack: false })');
  record(s,'Node.js','201 Created',6,
    'POST /bookings · '+request.key+' · '+name+' · '+interval(row)+' → '+row.id);
  if (incident==='conflict') {
    // A second request reaches the API before the panel receives the new booking.
    const second={...request,key:'P-'+number};
    const result=reserve(s.rows,second,'BK-'+(number+1));
    if (result.status===409) {
      s.rejected=second.key;
      record(s,'SQL Server','Overlap found',7,
        'SELECT id FROM bookings WHERE space = \''+code+'\' AND starts < \''+clock(end)+
        '\' AND ends > \''+clock(start)+'\' → '+result.row.id);
      record(s,'Node.js','409 Conflict',5,
        'POST /bookings · '+second.key+' · '+interval(space)+' overlaps '+result.row.id+
        ' · no second booking written',true);
    }
  } else dispatch(s,incident==='delay'?latency:36);
  return s;
}

export function repair(s) {
  if (s.delivery.ack) return;
  s.checks=null;
  if (s.rejected) {
    const row = s.rows.find(r=>overlaps(r,s.space));
    if (!row) return;
    record(s,'SQL Server','Reservation retrieved',6,
      'SELECT * FROM bookings WHERE id = \''+row.id+'\' → '+interval(row));
    record(s,'Node.js','200 OK',5,'GET /bookings/'+row.id+' → '+row.code+' · '+interval(row));
    s.delivery.booking=row.id;
  } else {
    record(s,'MongoDB','Pending update retrieved',4,
      'deliveries.findOne({ event: "'+s.delivery.event+'", ack: false }) → '+s.delivery.booking);
    record(s,'Node.js','202 Accepted',5,
      'POST /deliveries/'+s.delivery.event+'/replay · original booking '+s.delivery.booking);
  }
  dispatch(s,42);
  s.repaired=true;
}

export function verify(s) {
  const matches=s.rows.filter(r=>overlaps(r,s.space));
  const correct = item => Boolean(item && item.id===matches[0]?.id && sameSlot(item,s.space));
  const doc=s.delivery;
  s.checks=[
    {label:'One SQL reservation',pass:matches.length===1 && correct(matches[0])},
    {label:'App and panel match',pass:!s.rejected && correct(s.mobile) && correct(s.panel)},
    {label:doc.attempts?'Delivery within '+budget+' ms':'Panel acknowledged update',pass:doc.ack && doc.booking===matches[0]?.id && doc.ms<=budget}
  ];
  return s.checks;
}

export function summary(s) {
  const {name}=s.space;
  const slot=name+' from '+clock(s.space.start)+' to '+clock(s.space.end);
  const id=s.mobile.id;
  const message='Booking '+id+' reserves '+slot+'. ';
  if (s.rejected) return {
    title:'Booking conflict',
    reason:'The panel requested the same time as '+id+'. The API rejected the second request.',
    action:'Refresh panel',
    note:message+'The second request did not go through. I’ll refresh the panel and check the booking.'
  };
  if (!s.delivery.ack) return {
    title:'Panel update delayed',
    reason:'The panel missed the '+budget+' ms deadline and still shows the space as free.',
    action:'Replay update',
    note:message+'The panel is behind. Please keep your booking while I check the display.'
  };
  if (s.checks) {
    const pass=s.checks.every(c=>c.pass);
    return pass ? {
      title:'Booking verified',
      reason:'Both screens show '+id+'. The panel confirmed the update in '+s.delivery.ms+' ms.',
      note:message+'I’ve checked both screens. They agree and there’s only one reservation.'
    } : {
      title:'Further checks needed',
      reason:'The records disagree. Check the request log before confirming the booking.',
      note:'I’m still checking '+slot+'. Please wait before booking again.'
    };
  }
  return {
    title:s.repaired?'Panel updated':'In sync',
    reason:'The panel confirmed '+id+' in '+s.delivery.ms+' ms. Check the reservation before replying.',
    note:message+'I’m checking that the panel shows the same reservation.'
  };
}
