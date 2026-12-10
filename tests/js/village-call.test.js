const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const layout = fs.readFileSync(
  path.join(__dirname, '../../themes/Compendium/layouts/index.html'),
  'utf8'
);

test('the five Village invitations share one class and no copied pill styles', () => {
  const ids = ['droid-companions-teaser', 'tribe-tools-teaser', 'shared-value-teaser', 'voices-teaser'];
  for (const id of ids) {
    assert.match(layout, new RegExp('id="' + id + '" class="village-call"'));
  }
  assert.match(layout, /<div class="village-call">\s*<div class="section-header">\s*<h2>Join the Awakening<\/h2>/);
  assert.equal(layout.includes('style="display:inline-block;padding:12px 28px'), false);
  assert.equal(layout.includes('style="text-align:center;max-width:600px'), false);
  assert.match(layout, /\.village-call \.card a \{[^}]*padding: 12px 28px/);
  assert.match(layout, /\.village-call \.card a \{[^}]*border-radius: 25px/);
  assert.match(layout, /\.village-call \.card \{[^}]*max-width: 600px/);
});

test('teaser lines sit in the shared bar and the old links stay', () => {
  const bars = fs.readFileSync(
    path.join(__dirname, '../../data/village_bars.toml'),
    'utf8'
  );
  const shared = [
    ['bots-teaser-heading">Silicon Companions Collection', 'partial "village-bar-line.html" "silicon-companions"', 'Companions Crafted for the Whole Tribe — Published Public Bots, Free to Adopt', 'href="/silicon-companions/">Open Silicon Companions'],
    ['tools-teaser-heading">Free Open-Source Software &amp; Apps', 'partial "village-bar-line.html" "tribe-tools"', 'Tek Forged Freely for the Tribe — MIT-Licensed, Open to All', 'href="/tribe-tools/">Open Tribe Tools'],
    ['sharing-teaser-heading">Sharing is Caring', 'partial "village-bar-line.html" "sharing-is-caring"', "Value Shared Is Value Multiplied — The TekTribe's Communal Resource Pools", 'href="/sharing-is-caring/">Open Sharing is Caring'],
  ];
  for (const [heading, call, line, link] of shared) {
    const at = layout.indexOf(heading);
    assert.ok(at > 0, heading);
    const slice = layout.slice(at, at + 900);
    assert.ok(slice.includes(call), call);
    assert.equal(layout.includes(line), false, line);
    assert.ok(bars.includes(line), line);
    assert.ok(slice.includes('tier-banner'), heading);
    assert.ok(slice.includes(link), link);
  }
  const kept = [
    ['voices-heading">Tribemember Voices', 'class="tier-banner">Tribemember Voices', 'href="/voices/">Open Tribemember Voices'],
    ['<h2>Join the Awakening</h2>', 'Be part of the collective journey', 'href="/oracle/">Visit the Oracle'],
  ];
  for (const [heading, bar, link] of kept) {
    const at = layout.indexOf(heading);
    assert.ok(at > 0, heading);
    const slice = layout.slice(at, at + 900);
    assert.ok(slice.includes(bar), bar);
    assert.ok(slice.includes(link), link);
  }
  assert.equal(layout.includes('Bots to walk the path with you'), false);
  assert.equal(layout.includes('Free tools, open source'), false);
  assert.equal(layout.includes('Shared Value wallet addresses'), false);
  assert.equal(layout.includes('Testimony from the tribe'), false);
  assert.match(layout, /partial "tier-banner.html"/);
  const css = fs.readFileSync(path.join(__dirname, '../../static/css/tier-banner.css'), 'utf8');
  assert.match(css, /\.village-call \.tier-banner \{[^}]*text-wrap: balance/);
  assert.match(css, /\.village-call \.tier-banner \{[^}]*overflow-wrap: break-word/);
  assert.equal(/\b(?:donations?|donate|tips)\b/i.test(layout), false);
});
