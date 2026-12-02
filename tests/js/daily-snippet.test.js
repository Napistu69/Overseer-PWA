const test = require('node:test');
const assert = require('node:assert/strict');
const { indexFor, selectSnippet, safeThreadUrl } = require('../../static/js/daily-snippet.js');

const DAY = 86400000;

test('UTC day number selects the same passage for every caller', () => {
  const snippets = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  const now = DAY * 40 + 12345;
  assert.equal(selectSnippet(snippets, now).id, selectSnippet(snippets, now).id);
  assert.equal(indexFor(now, snippets.length), indexFor(now + DAY - 1 - (now % DAY), snippets.length));
});

test('index advances once per UTC day and wraps', () => {
  assert.equal(indexFor(0, 19), 0);
  assert.equal(indexFor(DAY, 19), 1);
  assert.equal(indexFor(DAY * 19, 19), 0);
  assert.equal(indexFor(DAY * 5 + (DAY - 1), 19), 5);
});

test('thread links stay on this site', () => {
  assert.equal(safeThreadUrl('/part1/the_continuum/'), '/part1/the_continuum/');
  assert.equal(safeThreadUrl('https://evil.example'), '/');
  assert.equal(safeThreadUrl('//evil.example'), '/');
});
