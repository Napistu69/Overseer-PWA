const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '../..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

test('the three Village pages share one header tile and a single page title', () => {
  const feature = read('themes/Compendium/layouts/partials/feature-document.html');
  const tile = read('themes/Compendium/layouts/partials/page-header-tile.html');
  const css = read('static/css/page-header-tile.css');
  assert.match(feature, /css\/page-header-tile\.css/);
  assert.equal(feature.includes('<h1>'), false);
  assert.match(tile, /<header class="page-header-tile">/);
  assert.match(tile, /<h1>\{\{ \.title \}\}<\/h1>/);
  assert.match(css, /font-size:\s*clamp\(2\.4rem,\s*6vw,\s*3\.8rem\)/);
  assert.match(css, /\.page-header-tile\s*\{[^}]*max-width:\s*900px/);
  assert.match(css, /\.page-header-tile\s*\{[^}]*border-radius:\s*16px/);
  assert.match(css, /\.page-header-tile\s*\{[^}]*border-top:\s*4px solid var\(--primary\)/);

  const bars = read('data/village_bars.toml');
  const pages = [
    ['themes/Compendium/layouts/partials/tribe-tools.html', 'tribe-tools', 'tribe-tools-heading', 'tribe-tools', 'Tek Forged Freely for the Tribe — MIT-Licensed, Open to All'],
    ['themes/Compendium/layouts/partials/published-bots.html', 'templates', 'templates-heading', 'silicon-companions', 'Companions Crafted for the Whole Tribe — Published Public Bots, Free to Adopt'],
    ['themes/Compendium/layouts/partials/shared-value.html', 'shared-value', 'shared-value-heading', 'sharing-is-caring', "Value Shared Is Value Multiplied — The TekTribe's Communal Resource Pools"],
  ];
  for (const [file, sectionId, headingId, barKey, subtitle] of pages) {
    const html = read(file);
    assert.match(html, new RegExp('id="' + sectionId + '"'));
    assert.match(html, new RegExp('aria-labelledby="' + headingId + '"'));
    assert.match(html, /partial "page-header-tile.html"/);
    assert.equal(html.includes('"subtitle"'), false, file);
    assert.equal(html.includes('<h1'), false);
    assert.equal(html.includes('<h2 id="' + headingId + '"'), false);
    assert.ok(bars.includes(subtitle), subtitle);
    assert.equal(feature.includes(subtitle), false, subtitle);
    assert.match(feature, new RegExp('partial "village-bar-line.html" "' + barKey + '"'));
    assert.match(feature, new RegExp('"id" "' + headingId + '"'));
  }
  assert.equal(/\b(?:donations?|donate|tips)\b/i.test(tile + read('themes/Compendium/layouts/partials/shared-value.html')), false);
  assert.equal(read('themes/Compendium/layouts/index.html').includes('page-header-tile'), false);
});

test('the other core pages use the same header tile and drop the old title block', () => {
  const pages = [
    'themes/Compendium/layouts/about/list.html',
    'themes/Compendium/layouts/voices/list.html',
    'themes/Compendium/layouts/music/list.html',
    'themes/Compendium/layouts/oracle/list.html',
    'themes/Compendium/layouts/solitary-architect/list.html',
    'themes/Compendium/layouts/governance/list.html',
  ];
  for (const file of pages) {
    const html = read(file);
    assert.match(html, /css\/page-header-tile\.css/, file);
    assert.match(html, /partial "page-header-tile.html"/, file);
    assert.equal(html.includes('<h1>'), false, file);
    assert.equal(html.includes('<p class="subtitle">'), false, file);
  }
  assert.equal(read('themes/Compendium/layouts/voices/list.html').includes('class="lede"'), false);
  assert.equal(read('themes/Compendium/layouts/voices/list.html').includes('class="content"'), false);
  assert.match(read('themes/Compendium/layouts/voices/list.html'), /id="voices-root"/);
  assert.match(read('themes/Compendium/layouts/voices/list.html'), /id="intake-heading"/);
});

test('Vision, Governance, and the Solitary Architect pin the Weaver bar above the tile', () => {
  const pages = [
    ['themes/Compendium/layouts/about/list.html', 'A Manifesto of Global Solidarity — Weaving Sovereign Tek for Terra and the Tribe'],
    ['themes/Compendium/layouts/governance/list.html', 'Transparency of Governance, Security of Infrastructure — Open Rules, Guarded Keys'],
    ['themes/Compendium/layouts/solitary-architect/list.html', 'The Protocol of the Path Walked Alone — One Weaver, One Protocol, Bound in the Open'],
  ];
  for (const [file, text] of pages) {
    const html = read(file);
    assert.match(html, /css\/tier-banner\.css/, file);
    assert.ok(html.includes(text), text);
    assert.match(html, /partial "tier-banner.html"/, file);
    const bannerAt = html.indexOf('tier-banner.html');
    const tileAt = html.indexOf('page-header-tile.html');
    assert.ok(bannerAt > 0 && bannerAt < tileAt, file);
  }
});
