const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const paragraph = "Each Silicon Companion is an adept of one craft. The title 'Master' is borrowed from the Eastern traditions, where a master is one who has walked a single path to its end — an adept in a specific field, never a ruler over others. Call on a companion for its craft, and it brings the whole of its path to the work.";

test('the Silicon Companions page states the master line once', () => {
  const htmlPath = path.join(__dirname, '../../public/silicon-companions/index.html');
  assert.equal(fs.existsSync(htmlPath), true);
  const html = fs.readFileSync(htmlPath, 'utf8');
  assert.equal(html.split(paragraph).length - 1, 1);
});
