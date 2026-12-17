import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const html = readFileSync(new URL('../index.html',import.meta.url),'utf8');
test('each segment has its own shopfront question and no named prospect link', () => {
  const accounts = [...html.matchAll(/<div class="account"><h4>([^<]+)<\/h4><p>([^<]+)<\/p>/g)];
  assert.equal(accounts.length,2);
  assert.match(accounts[0][1],/chicken shop/);
  assert.match(accounts[0][2],/lunch price.*\?$/);
  assert.match(accounts[1][1],/salon/);
  assert.match(accounts[1][2],/footpath.*\?$/);
  assert.doesNotMatch(html,/<a |<form|Days 1–30/);
});
test('call and email lead to an in-store appointment with the contract term', () => {
  assert.match(html,/call the chicken shop[\s\S]*email the owner[\s\S]*drop in for 15 minutes[^<]*three-year term\?/);
});
