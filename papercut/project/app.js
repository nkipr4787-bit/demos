import {Queue, paper} from "./repo/dist/queue.js";

const owner = "A";
const jobs = [7, 16, 1].map((pages, index) => ({id:104+index, pages, owner, expires:60}));
const field = id => document.getElementById(id);
const job = field("job"), copies = field("copies"), duplex = field("duplex"), fault = field("fault");
const release = field("release");
let queue, runs;
const count = (n, unit, plural=unit+"s") => n+" "+(n===1 ? unit : plural);
const sheets = n => count(n,"sheet");
const current = () => runs.get(Number(job.value));

function reset() {
  queue = new Queue(jobs);
  runs = new Map(jobs.map(record => [record.id,{
    record, options:{copies:1, duplex:true}, fault:"reply", attempts:0, log:[], result:null
  }]));
  job.selectedIndex = 0;
  display();
}

function display() {
  const {record, options, fault:scenario, attempts, log, result} = current();
  copies.value = String(options.copies);
  duplex.checked = options.duplex;
  fault.value = scenario;
  for (const input of [copies,duplex,fault]) input.disabled = attempts > 0;
  const output = queue.tray(record.id,owner);
  const expected = paper(record.pages, options);
  field("estimate").textContent = sheets(expected.sheets)+" per job";
  field("sheets").textContent = sheets(output?.sheets ?? 0);
  field("copiesOut").textContent = output ? count(output.copies,"copy","copies")+" printed" : "No copies printed";
  field("saved").textContent = sheets(output?.saved ?? 0)+" saved by duplex";
  document.querySelector(".tray").classList.toggle("printed",!!output);

  const kind = result?.kind;
  release.disabled = kind === "expired";
  release.textContent = !attempts ? "Release job" : kind === "expired" ? "Job expired" : "Retry release";
  const receipt = "R-"+record.id;
  const [state,message] = {
    ready:["Ready to release", "Release job "+record.id+" and watch the printer tray."],
    timeout:["No confirmation", "Retry the release. The queue will check for a receipt before sending the job."],
    printed:["Print confirmed", "Receipt "+receipt+" covers "+sheets(output?.sheets)+". Try the same job again to check for duplicates."],
    replayed:["Original receipt found", "The queue returned "+receipt+". The printer used no extra paper."],
    expired:["Job expired", "The queue removed this unclaimed job. Choose another job or reset the queue."]
  }[kind ?? "ready"];
  field("state").textContent = state;
  field("message").textContent = message;
  const events = log.length ? log : [["Job "+record.id,"Waiting for release."]];
  const history = field("history");
  history.replaceChildren(...events.map(([label,description]) => {
    const line = document.createElement("li");
    const title = document.createElement("strong");
    title.textContent = label;
    const detail = document.createElement("span");
    detail.textContent = description;
    line.append(title,detail);
    return line;
  }));
}

job.addEventListener("change",display);
for (const input of [copies,duplex,fault]) input.addEventListener("change",()=>{
  const run = current();
  run.options = {copies:Number(copies.value), duplex:duplex.checked};
  run.fault = fault.value;
  display();
});
document.querySelector("form").addEventListener("submit", event => {
  event.preventDefault();
  const run = current(), {record, options} = run;
  if (run.result?.kind === "expired") return;
  // A retry is delivered normally, even if the first packet or its reply was lost.
  const mode = run.attempts ? "none" : run.fault;
  const time = mode === "expired" ? record.expires : run.attempts;
  const reply = queue.release(record.id,owner,options,time,mode === "expired" ? "none" : mode);
  run.attempts++;
  run.result = reply;
  const tray = queue.tray(record.id,owner);
  const description = {
    timeout:tray ? "Printer used "+sheets(tray.sheets)+". Confirmation lost on the way back." :
      "Request lost before it reached the printer. No paper used.",
    printed:"Printer used "+sheets(tray?.sheets)+". Receipt R-"+record.id+" delivered.",
    replayed:"Receipt R-"+record.id+" returned from the first print. No extra sheets.",
    expired:"The job reached its time limit before release. No paper used."
  }[reply.kind];
  run.log.unshift(["Tap "+run.attempts,description]);
  run.log.length = Math.min(5,run.log.length);
  display();
});
field("reset").addEventListener("click",reset);
reset();
