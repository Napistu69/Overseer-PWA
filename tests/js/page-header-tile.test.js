const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '../..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

test('the three Village pages share one header tile and a single page title', () => {
  const feature = read('themes/Compendium/layouts/partials/feature-document.html');
  const tile = read('themes/Compendium/layouts/partials/page-header-tile.html');
  const css = read('static/css/village-sections.css');
  assert.equal(feature.includes('<h1>'), false);
  assert.match(tile, /<header class="page-header-tile">/);
  assert.match(tile, /<h1>\{\{ \.title \}\}<\/h1>/);
  assert.match(css, /font-size:\s*clamp\(2\.4rem,\s*6vw,\s*3\.8rem\)/);
  assert.match(css, /\.page-header-tile\s*\{[^}]*max-width:\s*900px/);
  assert.match(css, /\.page-header-tile\s*\{[^}]*border-radius:\s*16px/);
  assert.match(css, /\.page-header-tile\s*\{[^}]*border-top:\s*4px solid var\(--primary\)/);

  const pages = [
    ['themes/Compendium/layouts/partials/tribe-tools.html', 'tribe-tools', 'tribe-tools-heading', 'Free Open-Source Software &amp; Apps'],
    ['themes/Compendium/layouts/partials/published-bots.html', 'templates', 'templates-heading', 'Published Public Bots'],
    ['themes/Compendium/layouts/partials/shared-value.html', 'shared-value', 'shared-value-heading', 'Shared Value'],
  ];
  for (const [file, sectionId, headingId, subtitle] of pages) {
    const html = read(file);
    assert.match(html, new RegExp('id="' + sectionId + '"'));
    assert.match(html, new RegExp('aria-labelledby="' + headingId + '"'));
    assert.match(html, new RegExp('"headingID" "' + headingId + '"'));
    assert.ok(html.includes(subtitle), subtitle);
    assert.match(html, /partial "page-header-tile.html"/);
    assert.equal(html.includes('<h1'), false);
    assert.equal(html.includes('<h2 id="' + headingId + '"'), false);
  }
  assert.equal(/\b(?:donations?|donate|tips)\b/i.test(tile + read('themes/Compendium/layouts/partials/shared-value.html')), false);
});
