import test from 'node:test';
import assert from 'node:assert/strict';
import { initialState, status, reminder, counts, requestFor, applyUpdate, sync,
         syncPending, receive, resolve, exportLog } from './sync.mjs';

test('pending receipts hold reminders, including a lost acknowledgement', () => {
  const { files } = initialState();
  assert.deepEqual(counts(files), { matched: 2, pending: 3, review: 1, held: 4 });
  assert.deepEqual(files.map(reminder), ['On hold','On hold','On hold','Due','Cancelled','On hold']);
});

test('retry uses one conditional PUT with only the new status and deal ID', () => {
  const state = initialState(), f = state.files[0];
  const request = requestFor(f);
  assert.deepEqual(request, {
    method: 'PUT', path: '/crm/v8/Deals/' + f.crm.id,
    headers: { 'If-Unmodified-Since': f.seen },
    body: { data: [{ id: f.crm.id, Document_Status: 'Received' }] }
  });
  sync(state, f);
  assert.deepEqual(f.lastRequest, request);
  assert.equal(f.crm.Document_Status, 'Received');
  assert.equal(reminder(f), 'Cancelled');
  const saved = structuredClone(state);
  sync(state, f);
  receive(state, f, false);
  assert.deepEqual(state, saved);
});

test('an acknowledgement lost after a successful write produces no second PUT', () => {
  const state = initialState(), f = state.files[5];
  const original = structuredClone(f.crm);
  assert.equal(requestFor(f), null);
  sync(state, f);
  assert.equal(status(f), 'In sync');
  assert.equal(f.lastRequest, undefined);
  assert.deepEqual(f.crm, original);
  assert.match(state.log[0].result, /Skipped/);
});

test('offline changes survive serialisation and reconcile on reconnect', () => {
  const state = initialState(), f = state.files[3];
  receive(state, f, true);
  assert.equal(status(f), 'Queued');
  assert.equal(f.crm.Document_Status, 'Requested');
  assert.equal(reminder(f), 'On hold');
  const resumed = JSON.parse(JSON.stringify(state));
  syncPending(resumed);
  assert.equal(reminder(resumed.files[3]), 'Cancelled');
  assert.deepEqual(counts(resumed.files), { matched: 5, pending: 0, review: 1, held: 1 });
});

test('batch sync leaves the newer CRM edit for review and can safely repeat', () => {
  const state = initialState(), f = state.files[2];
  assert.equal(requestFor(f), null);
  syncPending(state);
  assert.equal(status(f), 'Review');
  assert.equal(f.crm.Document_Status, 'Replacement needed');
  const first = structuredClone(state);
  syncPending(state);
  assert.deepEqual(state, first);
  resolve(state, f, 'crm');
  assert.equal(f.app, 'Replacement needed');
  assert.equal(reminder(f), 'Due');
  receive(state, f, false);
  assert.equal(reminder(f), 'Cancelled');
  assert.equal(counts(state.files).matched, 6);
});

test('choosing the app explicitly acknowledges the newer CRM version', () => {
  const state = initialState(), f = state.files[2];
  const latest = f.crm.Modified_Time;
  resolve(state, f, 'app');
  assert.equal(f.lastRequest.headers['If-Unmodified-Since'], latest);
  assert.equal(f.crm.Document_Status, 'Received');
  assert.equal(reminder(f), 'Cancelled');
});

test('a later change or incorrect deal ID blocks the update', () => {
  const state = initialState(), f = state.files[0];
  const request = requestFor(f);
  f.crm.Modified_Time = '2026-12-21T11:05:00+11:00';
  assert.equal(applyUpdate(f.crm,request), false);
  assert.equal(status(f), 'Review');
  assert.throws(() => applyUpdate(state.files[1].crm, request), /Invalid/);
  assert.equal(f.crm.Document_Status, 'Requested');
});

test('CSV log includes escaped quotes, new entries first, and no document content', () => {
  const state = initialState();
  state.log.unshift({id:'2048', action:'Review', result:'Check "new", then save'});
  const csv = exportLog(state);
  assert.equal(csv.split('\r\n')[1], '"2048","Review","Check ""new"", then save"');
  assert.equal(csv.split('\r\n').length, state.log.length+2);
  assert(!csv.includes('Document_Status'));
});
