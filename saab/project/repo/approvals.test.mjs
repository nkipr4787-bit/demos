import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequest, read, approve, simultaneous, acceptedCount } from "./approvals.mjs";

test("a single approval is accepted and recorded", () => {
  const r = createRequest();
  assert.equal(approve(r, "Reviewer A", read(r).version).result, "accepted");
  assert.equal(r.status, "approved");
  assert.equal(r.approvedBy, "Reviewer A");
  assert.equal(r.log.length, 1);
});

test("with the version check, two simultaneous approvals keep only the first", () => {
  for (const order of [["Reviewer A", "Reviewer B"], ["Reviewer B", "Reviewer A"]]) {
    const { request, outcomes } = simultaneous(true, order);
    assert.deepEqual(outcomes.map(o => o.result), ["accepted", "rejected"]);
    assert.equal(request.approvedBy, order[0]);
    assert.equal(acceptedCount(request), 1);
    assert.equal(request.log.length, 2);
  }
});

test("without the version check, the second approval overwrites the first", () => {
  const { request, outcomes } = simultaneous(false);
  assert.deepEqual(outcomes.map(o => o.result), ["accepted", "accepted"]);
  assert.equal(request.approvedBy, "Reviewer B");
  assert.match(request.log[1].detail, /Overwrote approval by Reviewer A/);
});

test("a stale version is rejected even when the status check would not catch it", () => {
  const r = createRequest();
  const stale = read(r).version;
  approve(r, "Reviewer A", stale);
  r.status = "pending"; // simulate a reopen that did not refresh the other reviewer
  assert.equal(approve(r, "Reviewer B", stale).result, "rejected");
  assert.equal(r.approvedBy, "Reviewer A");
});

test("every attempt is logged in order", () => {
  const { request } = simultaneous(true);
  assert.deepEqual(request.log.map(e => e.reviewer), ["Reviewer A", "Reviewer B"]);
  assert.deepEqual(request.log.map(e => e.result), ["accepted", "rejected"]);
});
