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

test('teaser subtitles sit under the headings and the old links stay', () => {
  const expected = [
    ['bots-teaser-heading">Droid Companions', 'Bots to walk the path with you', 'href="/droid-companions/">Open Droid Companions'],
    ['tools-teaser-heading">Free Open-Source Software &amp; Apps', 'Free tools, open source', 'href="/tribe-tools/">Open Tribe Tools'],
    ['sharing-teaser-heading">Sharing is Caring', 'Shared Value wallet addresses', 'href="/sharing-is-caring/">Open Sharing is Caring'],
    ['voices-heading">Tribemember Voices', 'Testimony from the tribe', 'href="/voices/">Open Tribemember Voices'],
  ];
  for (const [heading, subtitle, link] of expected) {
    const at = layout.indexOf(heading);
    assert.ok(at > 0, heading);
    const slice = layout.slice(at, at + 700);
    assert.ok(slice.includes(subtitle), subtitle);
    assert.ok(slice.includes(link), link);
  }
  assert.match(layout, /class="tier-banner">Tribemember Voices/);
  assert.match(layout, /<p>Be part of the collective journey<\/p>/);
  assert.match(layout, /href="\/oracle\/">Visit the Oracle/);
  assert.equal(/\b(?:donations?|donate|tips)\b/i.test(layout), false);
});
