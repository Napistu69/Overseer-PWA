const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {
  hashId,
  memberIds,
  defaultOpen,
  sectionIdForHash,
  nextOpen,
  revealTarget,
  scrollOffset,
} = require('../../static/js/companion-sections.js');

const root = path.join(__dirname, '../..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

function platforms(toml) {
  return toml.split('[[bot_platforms]]').slice(1).map((block) => {
    const cut = block.indexOf('[[public_bots]]');
    const body = cut === -1 ? block : block.slice(0, cut);
    const id = body.match(/^id = "(.*)"/m);
    const heading = body.match(/^heading = "(.*)"/m);
    if (!id || !heading) return null;
    return { id: id[1], heading: heading[1] };
  }).filter(Boolean);
}

const ORDER = ['grok', 'hermes', 'deepseek'];

test('platform sections stay Grok Bot, Hermes Desktop, DeepSeek Harness', () => {
  const rows = platforms(read('data/homepage.toml'));
  assert.deepEqual(rows.map((row) => row.id), ORDER);
  assert.deepEqual(rows.map((row) => row.heading), [
    'Grok Bot',
    'Hermes Desktop',
    'DeepSeek Harness',
  ]);
});

test('each platform is a disclosure and all three start closed', () => {
  const html = read('themes/Compendium/layouts/partials/published-bots.html');
  const css = read('static/css/village-sections.css');
  const feature = read('themes/Compendium/layouts/partials/feature-document.html');
  const page = read('content/companions/_index.md');
  assert.match(html, /range \$platform := site\.Data\.homepage\.bot_platforms/);
  assert.equal(html.includes('hugo.Data'), false);
  assert.match(html, /<details class="companion-section" id="platform-\{\{ \$platform\.id \}\}">/);
  assert.equal(/<details class="companion-section"[^>]*\sopen/.test(html), false);
  const demoAt = html.indexOf('id="companions-demo"');
  const controlsAt = html.indexOf('companion-fold-controls');
  const sectionsAt = html.indexOf('id="companion-sections"');
  assert.ok(demoAt !== -1 && demoAt < controlsAt && controlsAt < sectionsAt);
  assert.equal(html.includes('handoff-mesh'), false);
  assert.match(html, /<summary class="companion-section-summary">/);
  assert.match(html, /<h2 id="platform-\{\{ \$platform\.id \}\}-heading">\{\{ \$platform\.heading \}\}<\/h2>/);
  assert.match(html, /class="companion-section-chevron"/);
  assert.match(html, /id="companion-expand-all"/);
  assert.match(html, /id="companion-collapse-all"/);
  assert.match(html, /<article class="card template-card">/);
  assert.match(html, /class="relic"/);
  assert.match(html, /class="scope"/);
  assert.match(html, /class="outbound"/);
  assert.equal(html.includes('sort'), false);
  const grok = html.indexOf('platform-{{ $platform.id }}');
  const hermesHeading = html.indexOf('$platform.heading');
  assert.ok(grok !== -1 && hermesHeading > grok);
  assert.match(css, /\.companion-section:not\(\[open\]\) \.companion-section-chevron/);
  assert.match(css, /summary:focus-visible/);
  assert.match(css, /min-height:\s*44px/);
  assert.match(css, /@media \(max-width: 768px\)/);
  assert.match(feature, /eq \.Section "companions"/);
  assert.match(feature, /\/js\/companion-sections\.js/);
  assert.match(page, /version: "1\.7"/);
  assert.match(page, /Supraliminal Sensei, Supraliminal Librarian, and Supraliminal Scholar/);
  assert.match(page, /15 Silicon Companions/);
  assert.match(page, /All 15 Silicon Companions now have Grok Bot, Hermes Desktop, and DeepSeek Harness links/);
  assert.match(page, /handoff mesh is now v4, in cream and dark/);
  assert.match(page, /TribeCore toggle \(Overseer and the 7 Core companions\)/);
  assert.match(page, /explicit Play click starts the torus orbit even when reduced motion is enabled/);
  assert.match(page, /v1\.3 -> v1\.4/);
  assert.match(page, /all three start closed/);
  assert.match(page, /v3 handoff mesh sits above them/);
  assert.equal(page.includes('TechTribe'), false);
});

test('all three sections start closed and a hash opens its own section', () => {
  assert.equal(defaultOpen(0), false);
  assert.equal(defaultOpen(1), false);
  assert.equal(defaultOpen(2), false);
  assert.deepEqual(nextOpen(ORDER, null, '', null), {
    'platform-grok': false,
    'platform-hermes': false,
    'platform-deepseek': false,
  });
  assert.equal(sectionIdForHash('#platform-hermes', ORDER), 'platform-hermes');
  assert.equal(sectionIdForHash('#platform-deepseek-heading', ORDER), 'platform-deepseek');
  assert.equal(sectionIdForHash('#platform-grok-panel', ORDER), 'platform-grok');
  assert.equal(sectionIdForHash('#platform-hermes-heading', ['deepseek', 'hermes', 'grok']), 'platform-hermes');
  assert.deepEqual(memberIds('hermes'), [
    'platform-hermes',
    'platform-hermes-heading',
    'platform-hermes-panel',
  ]);
  assert.equal(hashId('#platform-deepseek%2Dheading'), 'platform-deepseek-heading');
  assert.equal(sectionIdForHash('', ORDER), null);
  assert.equal(sectionIdForHash('#handoff-mesh', ORDER), null);

  const fromHash = nextOpen(ORDER, null, '#platform-deepseek', 'hash');
  assert.equal(fromHash['platform-grok'], false);
  assert.equal(fromHash['platform-hermes'], false);
  assert.equal(fromHash['platform-deepseek'], true);

  const collapsed = nextOpen(ORDER, fromHash, '', 'collapse');
  assert.deepEqual(Object.values(collapsed), [false, false, false]);
  const expanded = nextOpen(ORDER, collapsed, '#platform-hermes-heading', 'expand');
  assert.deepEqual(Object.values(expanded), [true, true, true]);
  const kept = nextOpen(ORDER, {
    'platform-grok': false,
    'platform-hermes': true,
    'platform-deepseek': false,
  }, '#not-a-section', 'hash');
  assert.deepEqual(kept, {
    'platform-grok': false,
    'platform-hermes': true,
    'platform-deepseek': false,
  });
});

test('a hash target inside a closed disclosure opens that disclosure', () => {
  const outer = { tagName: 'DETAILS', open: false, parentElement: null };
  const inner = { tagName: 'DETAILS', open: false, parentElement: outer };
  const heading = { tagName: 'H2', parentElement: inner };
  assert.equal(revealTarget(heading), true);
  assert.equal(inner.open, true);
  assert.equal(outer.open, true);
  assert.equal(revealTarget(heading), false);
  const section = { tagName: 'DETAILS', open: true, parentElement: null };
  assert.equal(revealTarget(section), false);
  assert.equal(section.open, true);
  assert.equal(scrollOffset(298), 310);
  assert.equal(scrollOffset(0), 16);
  assert.equal(scrollOffset(-120), 16);
});

test('a #tool-tekstudio alias inside the TekCut card opens the closed tool section', () => {
  const section = { tagName: 'DETAILS', open: false, parentElement: null };
  const card = { tagName: 'ARTICLE', parentElement: section };
  const alias = { tagName: 'SPAN', parentElement: card };
  assert.equal(hashId('#tool-tekstudio'), 'tool-tekstudio');
  assert.equal(revealTarget(alias), true);
  assert.equal(section.open, true);
});
