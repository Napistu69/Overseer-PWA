const test = require('node:test');
const assert = require('node:assert/strict');
const daily = require('../../static/js/daily-snippet.js');
const { utcDayNumber, selectThreads, safeThreadUrl } = require('../../static/js/archive-insights.js');

const DAY = 86400000;

function pool(n) {
  return Array.from({ length: n }, (_, i) => ({
    title: 'Thread ' + i,
    url: '/part' + ((i % 5) + 1) + '/thread_' + i + '/',
    summary: 'Summary ' + i
  }));
}

function urls(threads) {
  return threads.map((thread) => thread.url);
}

test('UTC day number matches the Daily Compendium', () => {
  const samples = [
    0,
    1,
    DAY - 1,
    DAY,
    DAY * 20000 + 123456,
    Date.UTC(2026, 11, 6, 0, 0),
    Date.UTC(2026, 11, 6, 23, 59),
    Date.UTC(2026, 11, 7, 0, 0)
  ];
  for (const ms of samples) {
    assert.equal(utcDayNumber(ms), daily.utcDayNumber(ms));
    assert.equal(utcDayNumber(ms), Math.floor(ms / DAY));
  }
});

test('same UTC date selects the same six threads', () => {
  const threads = pool(24);
  const morning = Date.UTC(2026, 11, 6, 0, 5);
  const evening = Date.UTC(2026, 11, 6, 23, 50);
  const first = selectThreads(threads, morning);
  const second = selectThreads(threads.slice().reverse(), evening);
  assert.equal(first.length, 6);
  assert.deepEqual(urls(first), urls(second));
  assert.equal(new Set(urls(first)).size, 6);
  for (const url of urls(first)) {
    assert.ok(urls(threads).includes(url));
  }
});

test('a different UTC date selects a different set of six', () => {
  const threads = pool(24);
  const today = selectThreads(threads, Date.UTC(2026, 11, 6, 12, 0));
  const tomorrow = selectThreads(threads, Date.UTC(2026, 11, 7, 0, 0));
  assert.equal(today.length, 6);
  assert.equal(tomorrow.length, 6);
  assert.equal(new Set(urls(today)).size, 6);
  assert.equal(new Set(urls(tomorrow)).size, 6);
  assert.notDeepEqual(urls(today), urls(tomorrow));
});

test('duplicate urls are drawn once', () => {
  const threads = pool(10);
  const doubled = threads.concat(threads);
  const picked = selectThreads(doubled, Date.UTC(2026, 11, 6, 8, 0));
  assert.equal(picked.length, 6);
  assert.equal(new Set(urls(picked)).size, 6);
});

test('thread links stay on this site', () => {
  assert.equal(safeThreadUrl('/part1/the_continuum/'), '/part1/the_continuum/');
  assert.equal(safeThreadUrl('https://evil.example/part1/'), '/');
  assert.equal(safeThreadUrl('//evil.example/part1/'), '/');
  assert.equal(safeThreadUrl('/\\evil.example/part1/'), '/');
  assert.equal(safeThreadUrl('javascript:alert(1)'), '/');
});
