import { createRequest, read, approve, acceptedCount } from "./repo/approvals.mjs";

const field = id => document.getElementById(id);
let request, seen, acted;

function reset() {
  request = createRequest();
  seen = { "Reviewer A": read(request).version, "Reviewer B": read(request).version };
  acted = { "Reviewer A": null, "Reviewer B": null };
  draw();
}

const guarded = () => document.querySelector("input[name=guard]:checked").value === "on";
const order = () => document.querySelector("input[name=order]:checked").value === "A"
  ? ["Reviewer A", "Reviewer B"] : ["Reviewer B", "Reviewer A"];

function one(reviewer) {
  // A reviewer who has not acted yet still holds the version from when they opened the request.
  const v = seen[reviewer];
  const { result } = approve(request, reviewer, v, guarded());
  acted[reviewer] = result;
  // After acting, a reviewer sees the latest version if they try again.
  seen[reviewer] = read(request).version;
  draw();
}

function both() {
  const [first, second] = order();
  for (const r of [first, second]) {
    const { result } = approve(request, r, seen[r], guarded());
    acted[r] = result;
    seen[r] = read(request).version;
  }
  draw();
}

function draw() {
  field("reqline").textContent = `${request.id} · version ${request.version}`;
  field("state").textContent = request.status === "approved" ? "Approved by " + request.approvedBy : "Pending";
  const accepted = acceptedCount(request);
  const attempts = request.log.length;
  if (!attempts) field("message").textContent = "No approvals yet.";
  else if (accepted > 1) field("message").textContent = `${attempts} approvals were sent and ${accepted} were accepted. The later approval replaced the earlier one.`;
  else field("message").textContent = `${attempts} ${attempts === 1 ? "approval" : "approvals"} sent, ${accepted} accepted.`;

  for (const [r, id] of [["Reviewer A", "cardA"], ["Reviewer B", "cardB"]]) {
    const card = field(id), span = card.querySelector("span");
    card.className = acted[r] ?? "";
    span.textContent = acted[r] === "accepted" ? "Approval accepted"
      : acted[r] === "rejected" ? "Approval rejected"
      : "Has not approved · sees version " + seen[r];
  }

  const body = field("log");
  body.replaceChildren();
  if (!request.log.length) {
    const tr = document.createElement("tr"), td = document.createElement("td");
    td.colSpan = 4; td.textContent = "No entries yet.";
    tr.append(td); body.append(tr);
  }
  for (const e of request.log) {
    const tr = document.createElement("tr");
    for (const [text, cls] of [[e.reviewer, ""], [String(e.sentVersion), ""], [e.result === "accepted" ? "Accepted" : "Rejected", e.result], [e.detail, ""]]) {
      const td = document.createElement("td");
      td.textContent = text;
      if (cls) td.className = cls;
      tr.append(td);
    }
    body.append(tr);
  }
}

field("form").addEventListener("submit", e => { e.preventDefault(); both(); });
field("a").addEventListener("click", () => one("Reviewer A"));
field("b").addEventListener("click", () => one("Reviewer B"));
field("reset").addEventListener("click", reset);
for (const input of document.querySelectorAll("input[type=radio]")) input.addEventListener("change", reset);
reset();
