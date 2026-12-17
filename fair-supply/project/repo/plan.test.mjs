import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read = path => readFileSync(new URL(path, import.meta.url),'utf8');
const html = read('../index.html');
const sources = read('../../SOURCES.md');

test('both apparel prospects link to the disclosures cited in the notes', () => {
  const links = [...html.matchAll(/<h4><a href="(https:[^"]+)"[^>]*>([^<]+)<\/a><\/h4><p>([^<]+)<\/p>/g)];
  assert.deepEqual(links.map(match => match[2]),['Cotton On Group','Country Road Group']);
  for (const [,url,name,question] of links) {
    assert.ok(sources.includes('['+name));
    assert.ok(sources.includes(']('+url+')'));
    assert.match(question,/\?$/);
  }
  assert.equal(new URL(links[0][1]).hostname,'cottonongroup.com.au');
  assert.equal(new URL(links[1][1]).hostname,'www.countryroadgroup.com.au');
});
test('a qualification question precedes the meeting request and handover', () => {
  assert.match(html,/next report[^<]*who prepares it[\s\S]*15 minutes with an account executive[^<]+\?/);
  assert.doesNotMatch(html,/mailto:|<form|Days 1–30/);
});
