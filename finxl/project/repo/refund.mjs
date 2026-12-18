// Refund approval rules for the FinXL working project.
// Amounts are handled in whole cents so boundaries are exact.

export const LIMITS = { approve: 20000, senior: 50000 };

export function parseAmount(text) {
  let raw = String(text ?? "").trim().replace(/^\$/, "");
  if (raw.includes(",")) {
    if (!/^\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(raw)) return { ok: false, error: "Enter a positive amount in dollars, such as 1,250.00." };
    raw = raw.replace(/,/g, "");
  }
  if (raw === "") return { ok: false, error: "Enter a refund amount." };
  if (!/^\d+(\.\d{1,2})?$/.test(raw)) {
    if (/^\d+\.\d{3,}$/.test(raw)) return { ok: false, error: "Use dollars and cents, with no more than two decimal places." };
    return { ok: false, error: "Enter a positive amount in dollars, such as 200.01." };
  }
  const [dollars, cents = ""] = raw.split(".");
  const value = Number(dollars) * 100 + Number(cents.padEnd(2, "0"));
  if (!Number.isSafeInteger(value)) return { ok: false, error: "That amount is too large for this check." };
  if (value === 0) return { ok: false, error: "Enter an amount above $0.00." };
  return { ok: true, cents: value };
}

export function decide(cents) {
  if (!Number.isInteger(cents) || cents <= 0) throw new RangeError("cents must be a positive integer");
  if (cents < LIMITS.approve) return { route: "auto", label: "Refunded without approval", approvers: [] };
  if (cents === LIMITS.approve) return { route: "approve", label: "Needs a person’s approval", approvers: ["Approver"] };
  if (cents <= LIMITS.senior) return { route: "approve", label: "Needs a person’s approval", approvers: ["Approver"] };
  return { route: "senior", label: "Needs approval and senior review", approvers: ["Approver", "Senior reviewer"] };
}

export function money(cents) {
  return "$" + (cents / 100).toLocaleString("en-AU", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// Acceptance criteria written as tests. Each case states the input and the expected route.
export const CASES = [
  { input: "0.01", route: "auto" },
  { input: "199.99", route: "auto" },
  { input: "200.00", route: "approve" },
  { input: "200.01", route: "approve" },
  { input: "500.00", route: "approve" },
  { input: "500.01", route: "senior" },
  { input: "1,250.00", route: "senior" },
];

export function runCases(cases = CASES) {
  return cases.map(c => {
    const parsed = parseAmount(c.input);
    const actual = parsed.ok ? decide(parsed.cents).route : "error";
    return { ...c, actual, pass: actual === c.route };
  });
}
