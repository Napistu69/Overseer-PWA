const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '../..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

test('the roadmap page is a versioned Site Page driven by site.Data.roadmap', () => {
  const page = read('content/roadmap/_index.md');
  assert.match(page, /title: "Roadmap & Milestones"/);
  assert.match(page, /version: "1\.0\.2"/);
  assert.match(page, /changelog:\n  - "\d{4}-\d{2}-\d{2}: /);
  assert.match(page, /- \/milestones\//);
  for (const rel of ['themes/Compendium/layouts/partials/roadmap.html', 'themes/Compendium/layouts/roadmap/list.markdown.md', 'themes/Compendium/layouts/partials/roadmap-counts.html']) {
    const file = read(rel);
    assert.match(file, /site\.Data\.roadmap/, rel);
    assert.equal(file.includes('hugo.Data'), false, rel);
    assert.equal(/https?:\/\/(?!github\.com)[^"' ]*\.(?:js|css)\b/.test(file), false, rel + ' loads nothing external');
  }
  assert.match(read('themes/Compendium/layouts/roadmap/list.html'), /partial "feature-document\.html"/);
  assert.match(read('themes/Compendium/layouts/partials/feature-document.html'), /eq \.Section "roadmap"[\s\S]{0,80}partial "roadmap\.html"/);
});

test('roadmap data keeps the four public tracks in order and nothing private', () => {
  const toml = read('data/roadmap.toml');
  const ids = [...toml.matchAll(/^\[\[tracks\]\]\nid = "([a-z]+)"/gm)].map((m) => m[1]);
  assert.deepEqual(ids, ['compendium', 'site', 'tektools', 'companions']);
  assert.equal(/C:\\\\|\/workspace\/|bridge|WEAVE-|TekVault|TekTunnel|Continuum environment/i.test(toml.replace(/^#.*$/gm, '')), false);
  assert.equal(/\b(?:donations?|donate|tips)\b/i.test(toml), false);
});

test('the built roadmap shows computed counts when public/ exists', () => {
  const htmlPath = path.join(root, 'public', 'roadmap', 'index.html');
  if (!fs.existsSync(htmlPath)) {
    console.log('public/roadmap/index.html is not built yet; the count check runs after Hugo');
    return;
  }
  const html = fs.readFileSync(htmlPath, 'utf8');
  const md = fs.readFileSync(path.join(root, 'public', 'roadmap', 'index.md'), 'utf8');
  for (const body of [html, md]) {
    assert.match(body, /\d+ TekTools shipped · \d+ Silicon Companions · \d+ Chronicles Threads live · Parts I–[IVX]+ live/);
    assert.ok(body.includes('Version 1.0'));
    assert.ok(body.includes('Next up'));
  }
});
