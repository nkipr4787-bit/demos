import { test } from "node:test";
import assert from "node:assert/strict";
import { parseAmount, decide, money, runCases, CASES } from "./refund.mjs";

test("amounts just below, at and just above $200", () => {
  assert.equal(decide(parseAmount("199.99").cents).route, "auto");
  assert.equal(decide(parseAmount("200").cents).route, "approve");
  assert.equal(decide(parseAmount("200.00").cents).route, "approve");
  assert.equal(decide(parseAmount("$200.01").cents).route, "approve");
});

test("$200.01 needs approval but not senior review", () => {
  const d = decide(parseAmount("200.01").cents);
  assert.deepEqual(d.approvers, ["Approver"]);
});

test("senior review starts one cent above $500", () => {
  assert.equal(decide(parseAmount("500.00").cents).route, "approve");
  assert.equal(decide(parseAmount("500.01").cents).route, "senior");
  assert.deepEqual(decide(parseAmount("500.01").cents).approvers, ["Approver", "Senior reviewer"]);
});

test("commas and a leading dollar sign are accepted", () => {
  assert.equal(parseAmount("$1,250.00").cents, 125000);
  assert.equal(parseAmount("1250").cents, 125000);
});

test("invalid input is rejected with a reason", () => {
  for (const bad of ["", "abc", "-5", "12.345", "1.2.3", "0", "0.00", "12,5"]) {
    const r = parseAmount(bad);
    assert.equal(r.ok, false, bad);
    assert.ok(r.error.length > 0);
  }
});

test("decide rejects non-positive or fractional cents", () => {
  assert.throws(() => decide(0), RangeError);
  assert.throws(() => decide(10.5), RangeError);
});

test("money formats cents as Australian dollars", () => {
  assert.equal(money(20001), "$200.01");
  assert.equal(money(125000), "$1,250.00");
});

test("every acceptance case passes", () => {
  const results = runCases();
  assert.equal(results.length, CASES.length);
  assert.ok(results.every(r => r.pass), JSON.stringify(results.filter(r => !r.pass)));
});
