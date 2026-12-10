const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '../..');

test('every published search url is a built page', () => {
  const indexPath = path.join(root, 'public/compendium-index.json');
  const oracle = fs.readFileSync(path.join(root, 'themes/Compendium/layouts/oracle/list.html'), 'utf8');
  assert.match(oracle, /fetch\('\/compendium-index\.json'\)/);
  assert.equal(oracle.includes('akashic-index'), false);
  assert.equal(oracle.includes("replace(/\\.md$/, '')"), false);
  assert.equal(fs.existsSync(indexPath), true);
  const data = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
  assert.ok(data.files.length > 0);
  for (const entry of data.files) {
    assert.ok(entry.url, entry.path);
    const rel = entry.url.replace(/^\/|\/$/g, '');
    const page = path.join(root, 'public', rel, 'index.html');
    assert.equal(fs.existsSync(page), true, entry.url);
  }
});
