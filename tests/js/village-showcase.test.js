const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { selectThreads, utcDayNumber } = require('../../static/js/archive-insights.js');

const root = path.join(__dirname, '../..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

test('each Village teaser shows three items with the archive day shuffle', () => {
  const layout = read('themes/Compendium/layouts/index.html');
  const script = read('static/js/village-showcase.js');
  const bots = read('data/homepage.toml');
  const tools = read('data/tools.toml');
  assert.match(layout, /id="companion-showcase"/);
  assert.match(layout, /id="tools-showcase"/);
  assert.match(layout, /id="companion-showcase-pool" hidden/);
  assert.match(layout, /id="tools-showcase-pool" hidden/);
  assert.match(layout, /range first 3 site\.Data\.homepage\.public_bots/);
  assert.match(layout, /range first 3 site\.Data\.tools\.tools/);
  assert.match(layout, /-webkit-line-clamp: 3/);
  assert.match(layout, /bots-teaser-heading">Silicon Companions Collection/);
  assert.match(layout, /href="\/silicon-companions\/">Open Silicon Companions/);
  assert.match(layout, /tools-teaser-heading">Free Open-Source Software &amp; Apps/);
  assert.match(layout, /href="\/tribe-tools\/">Open Tribe Tools/);
  assert.match(script, /selectThreads\(items, nowMs == null \? Date\.now\(\) : nowMs, COUNT\)/);
  assert.match(script, /var COUNT = 3/);
  assert.equal(script.includes('matchMedia'), false);
  assert.ok(bots.includes('title = "Harmonizing Healer'));
  assert.ok(tools.includes('name = "TekTribe Audio Converter"'));
  assert.equal(layout.includes('Open template') && layout.includes('View on GitHub'), true);

  const pool = [
    { url: 'https://x.ai/bot/a', title: 'A' },
    { url: 'https://x.ai/bot/b', title: 'B' },
    { url: 'https://github.com/Napistu69/c', title: 'C' },
    { url: 'https://github.com/Napistu69/d', title: 'D' },
    { url: 'https://x.ai/bot/e', title: 'E' },
  ];
  const morning = Date.UTC(2026, 11, 6, 1, 0);
  const evening = Date.UTC(2026, 11, 6, 22, 0);
  const next = Date.UTC(2026, 11, 7, 0, 0);
  const first = selectThreads(pool, morning, 3);
  const second = selectThreads(pool.slice().reverse(), evening, 3);
  const tomorrow = selectThreads(pool, next, 3);
  assert.equal(first.length, 3);
  assert.deepEqual(first.map((item) => item.url), second.map((item) => item.url));
  assert.notDeepEqual(first.map((item) => item.url), tomorrow.map((item) => item.url));
  assert.equal(utcDayNumber(morning), utcDayNumber(evening));
  assert.notEqual(utcDayNumber(morning), utcDayNumber(next));
});
