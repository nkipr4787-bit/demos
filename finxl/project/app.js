import { parseAmount, decide, money, runCases, CASES } from "./repo/refund.mjs";

const field = id => document.getElementById(id);
const amount = field("amount"), error = field("error");
const names = { auto: "No approval", approve: "Approval", senior: "Approval and senior review" };
let history = [];

function show(cents) {
  const d = decide(cents);
  field("asked").textContent = "Refund of " + money(cents);
  field("state").textContent = d.label;
  field("message").textContent = {
    auto: "This is under $200.00, so it goes through without anyone approving it.",
    approve: cents === 20000
      ? "At $200.00 the refund needs a person’s approval."
      : "This is above $200.00 and no more than $500.00, so it needs a person’s approval.",
    senior: "This is over $500.00, so it needs a person’s approval and a senior review.",
  }[d.route];
  const steps = field("steps");
  steps.replaceChildren();
  const items = [["Refund requested", "done"]];
  if (d.route === "auto") items.push(["Refunded", "done"]);
  for (const who of d.approvers) items.push([who + " to approve", "wait"]);
  if (d.route !== "auto") items.push(["Refunded once approved", "wait"]);
  for (const [text, kind] of items) {
    const li = document.createElement("li");
    li.textContent = text;
    li.className = kind;
    steps.append(li);
  }
  document.querySelector(".tray").dataset.route = d.route;
}

function check(text) {
  const parsed = parseAmount(text);
  if (!parsed.ok) {
    error.textContent = parsed.error;
    amount.setAttribute("aria-invalid", "true");
    return;
  }
  error.textContent = "";
  amount.removeAttribute("aria-invalid");
  show(parsed.cents);
  history.unshift({ amount: money(parsed.cents), label: decide(parsed.cents).label });
  history = history.slice(0, 6);
  drawHistory();
}

function drawHistory() {
  const list = field("history");
  list.replaceChildren();
  if (!history.length) {
    const li = document.createElement("li");
    li.textContent = "No checks yet.";
    list.append(li);
    return;
  }
  for (const h of history) {
    const li = document.createElement("li");
    const strong = document.createElement("strong");
    strong.textContent = h.amount;
    const span = document.createElement("span");
    span.textContent = h.label;
    li.append(strong, span);
    list.append(li);
  }
}

function drawCases(results) {
  const body = field("cases");
  body.replaceChildren();
  for (const c of results ?? CASES.map(c => ({ ...c }))) {
    const tr = document.createElement("tr");
    const a = document.createElement("td");
    a.textContent = money(parseAmount(c.input).cents);
    const e = document.createElement("td");
    e.textContent = names[c.route];
    const r = document.createElement("td");
    r.textContent = results ? (c.pass ? "Pass" : "Fail: " + names[c.actual]) : "Not run";
    r.className = results ? (c.pass ? "pass" : "fail") : "";
    tr.append(a, e, r);
    body.append(tr);
  }
}

field("form").addEventListener("submit", e => { e.preventDefault(); check(amount.value); });
for (const b of document.querySelectorAll("[data-amount]")) {
  b.addEventListener("click", () => { amount.value = b.dataset.amount; check(amount.value); });
}
field("run").addEventListener("click", () => {
  const results = runCases();
  drawCases(results);
  const passed = results.filter(r => r.pass).length;
  field("summary").textContent = passed + " of " + results.length + " acceptance tests passed.";
});
field("reset").addEventListener("click", () => {
  amount.value = "";
  error.textContent = "";
  amount.removeAttribute("aria-invalid");
  history = [];
  field("asked").textContent = "No refund checked yet";
  field("state").textContent = "Enter an amount";
  field("message").textContent = "I’ll apply the rules above and show who needs to approve it.";
  field("steps").replaceChildren();
  delete document.querySelector(".tray").dataset.route;
  field("summary").textContent = "";
  drawCases();
  drawHistory();
  amount.focus();
});

drawCases();
drawHistory();
