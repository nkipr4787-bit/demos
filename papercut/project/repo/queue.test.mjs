import test from "node:test";
import assert from "node:assert/strict";
import { Queue, paper } from "./dist/queue.js";

const a = {id:104, pages:7, owner:"A", expires:60};
const b = {...a,id:105,pages:16};
const options = {copies:2, duplex:true};
const setup = () => new Queue([a,b]);

test("rounds odd page counts per copy, never across copies", () => {
  assert.deepEqual(paper(7, options), {sheets:8, saved:6});
  assert.deepEqual(paper(16, options), {sheets:16, saved:16});
  assert.deepEqual(paper(7, {...options, duplex:false}), {sheets:14, saved:0});
  assert.deepEqual(paper(1, options), {sheets:2, saved:0});
});
test("rejects invalid counts without changing the tray", () => {
  const q = setup();
  for (const copies of [-1,0,1.5,6,Infinity,NaN]) {
    assert.throws(() => q.release(104,"A",{copies,duplex:true},0),RangeError);
  }
  assert.throws(() => paper(0,options), RangeError);
  assert.throws(() => paper(7,{copies:1,duplex:"true"}), RangeError);
  assert.equal(q.tray(104,"A"), undefined);
});
test("a lost reply hides the receipt from the caller, but the job prints once", () => {
  const q = setup();
  assert.deepEqual(q.release(104,"A",options,1,"reply"), {kind:"timeout"});
  const original = q.tray(104,"A");
  assert.deepEqual(original,{job:104,copies:2,sheets:8,saved:6});
  for (let i=2;i<102;i++) {
    const retry = q.release(104,"A",{copies:5,duplex:false},i);
    assert.equal(retry.kind,"replayed");
    assert.equal(retry.receipt,original);
  }
  assert.throws(() => { original.copies=0; },TypeError);
});
test("lost request times out without printing and retry releases the job", () => {
  const q = setup();
  assert.deepEqual(q.release(104,"A",options,1,"request"),{kind:"timeout"});
  assert.equal(q.tray(104,"A"),undefined);
  assert.equal(q.release(104,"A",options,2).kind,"printed");
  assert.equal(q.release(104,"A",options,3).kind,"replayed");
});
test("a held job expires at the deadline including after a dropped request", () => {
  const q=setup();
  q.release(104,"A",options,59,"request");
  for (const t of [60,61]) assert.equal(q.release(104,"A",options,t).kind,"expired");
  assert.equal(q.tray(104,"A"), undefined);
});
test("only the owner can release a job or see its receipt", () => {
  const q=setup();
  assert.deepEqual(q.release(104,"B",options,1),{kind:"denied"});
  assert.deepEqual(q.release(999,"A",options,1),{kind:"denied"});
  assert.deepEqual(q.release(104,"A",options,NaN),{kind:"denied"});
  assert.equal(q.release(104,"A",options,2).kind,"printed");
  assert.equal(q.tray(104,"B"),undefined);
  assert.deepEqual(q.release(104,"B",options,2),{kind:"denied"});
});
test("distinct job IDs get separate receipts even when requests interleave", () => {
  const q=setup();
  q.release(104,"A",options,1,"reply");
  assert.equal(q.release(105,"A",options,2).receipt.sheets,16);
  assert.equal(q.release(104,"A",options,3).receipt.sheets,8);
});
test("duplicate identifiers and unbounded expiry times are rejected up front", () => {
  assert.throws(()=>new Queue([a,a]), /Invalid/);
  assert.throws(()=>new Queue([{...a,expires:NaN}]), /Invalid/);
});
