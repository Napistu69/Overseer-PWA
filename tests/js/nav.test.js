const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { KEY, isCollapsedValue, expanded, trapPointerEvents } = require('../../static/js/nav.js');

test('only the collapsed token closes the desktop nav', () => {
  assert.equal(KEY, 'tektribe-nav');
  assert.equal(isCollapsedValue('collapsed'), true);
  assert.equal(isCollapsedValue('open'), false);
  assert.equal(isCollapsedValue(null), false);
  assert.equal(isCollapsedValue(''), false);
});

test('desktop follows the saved choice and mobile follows the open class', () => {
  assert.equal(expanded(true, false, false), true);
  assert.equal(expanded(true, true, true), false);
  assert.equal(expanded(false, true, false), false);
  assert.equal(expanded(false, true, true), true);
});

test('a stale stylesheet cannot mark the open bar inert', () => {
  assert.equal(trapPointerEvents(false, true, true, false), false);
  assert.equal(trapPointerEvents(true, true, true, false), false);
  assert.equal(trapPointerEvents(true, false, true, true), false);
  assert.equal(trapPointerEvents(true, true, true, true), true);
  assert.equal(trapPointerEvents(true, true, false, true), false);
});

function parseNav(text) {
  return text.split('[[items]]').slice(1).map((block) => ({
    label: block.match(/^label = "(.*)"/m)[1],
    url: block.match(/^url = "(.*)"/m)[1],
    group: block.match(/^group = "(.*)"/m)[1],
  }));
}

test('core tabs come first, then the compendium, and nothing follows it', () => {
  const items = parseNav(fs.readFileSync(path.join(__dirname, '../../data/nav.toml'), 'utf8'));
  const core = [
    ['Village', '/'],
    ['Vision', '/about/'],
    ['Tribemember Voices', '/voices/'],
    ['Droid Companions', '/droid-companions/'],
    ['Tribe Tools', '/tribe-tools/'],
    ['Sharing is Caring', '/sharing-is-caring/'],
    ['Oracle & Overseer', '/oracle/'],
    ['Solitary Architect', '/solitary-architect/'],
    ['Governance', '/governance/'],
  ];
  const compendium = ['/preamble/', '/part1/', '/part2/', '/part3/', '/part4/', '/part5/', '/part6/', '/part7/', '/part8/', '/part9/', '/part10/'];
  let seenCompendium = false;
  for (const item of items) {
    assert.ok(item.group === 'core' || item.group === 'compendium', item.label);
    if (item.group === 'compendium') seenCompendium = true;
    else assert.equal(seenCompendium, false, item.label + ' sits after the compendium');
  }
  assert.deepEqual(items.filter((item) => item.group === 'core').map((item) => [item.label, item.url]), core);
  assert.deepEqual(items.filter((item) => item.group === 'compendium').map((item) => item.url), compendium);
  assert.equal(items.some((item) => item.group !== 'core' && item.group !== 'compendium'), false);
});

test('the compendium label is a heading in the nav partial, and mobile tiles keep the desktop gap', () => {
  const html = fs.readFileSync(path.join(__dirname, '../../themes/Compendium/layouts/partials/nav.html'), 'utf8');
  const section = fs.readFileSync(path.join(__dirname, '../../themes/Compendium/layouts/_default/section.html'), 'utf8');
  assert.match(html, /<h2 class="nav-compendium-title"[^>]*>Compendium of the Collective<\/h2>/);
  assert.equal(/<a[^>]*>\s*Compendium of the Collective\s*<\/a>/.test(html), false);
  assert.match(section, /partial "nav.html"/);
  assert.match(section, /Compendium of the Collective/);
  const css = fs.readFileSync(path.join(__dirname, '../../static/css/nav.css'), 'utf8');
  const mobile = css.split('@media (max-width: 768px)')[1];
  assert.match(mobile, /\.nav-container\s*\{[^}]*gap:\s*2px/);
});

test('the tools heading writes the ampersand as text', () => {
  const files = [
    'themes/Compendium/layouts/index.html',
    'themes/Compendium/layouts/partials/feature-document.html',
  ];
  for (const file of files) {
    const html = fs.readFileSync(path.join(__dirname, '../../', file), 'utf8');
    assert.match(html, /Free Open-Source Software &amp; Apps/);
    assert.equal(html.includes('Free Open-Source Software & Apps'), false, file);
  }
});

test('the nav partial names both controls and loads the script before the bar', () => {
  const html = fs.readFileSync(path.join(__dirname, '../../themes/Compendium/layouts/partials/nav.html'), 'utf8');
  const scriptAt = html.indexOf('src="/js/nav.js"');
  const navAt = html.indexOf('id="main-nav"');
  assert.ok(scriptAt !== -1 && scriptAt < navAt);
  assert.match(html, /aria-label="Collapse navigation"/);
  assert.match(html, /aria-label="Open navigation"/);
  assert.match(html, /aria-controls="main-nav"/);
  assert.equal(html.includes('onclick="toggleMenu()"'), false);
});
