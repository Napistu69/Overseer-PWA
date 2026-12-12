const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {
  KEY,
  CORE_KEY,
  CHRONICLES_KEY,
  isCollapsedValue,
  expanded,
  trapPointerEvents,
  chroniclesPath,
  initialSectionOpen,
  readStored,
  writeStored,
} = require('../../static/js/nav.js');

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
    ['Silicon Companions', '/silicon-companions/'],
    ['TekTools', '/tektools/'],
        ['TekTribe Music', '/music/'],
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
  const cotc = html.indexOf('<h2 class="nav-cotc-title" id="nav-cotc-title">Compendium of The Collective</h2>');
  const divider = html.indexOf('class="nav-divider"');
  const chronicles = html.indexOf('<h2 class="nav-compendium-title" id="nav-compendium-title">TekTribe Chronicles</h2>');
  assert.ok(cotc !== -1 && divider !== -1 && chronicles !== -1);
  assert.ok(cotc < divider && divider < chronicles);
  assert.equal(html.includes('hugo.Data.nav'), false);
  assert.match(html, /range site\.Data\.nav\.items/);
  assert.equal(/<a[^>]*>\s*Compendium of The Collective\s*<\/a>/.test(html), false);
  assert.equal(/<a[^>]*>\s*TekTribe Chronicles\s*<\/a>/.test(html), false);
  assert.match(section, /partial "nav.html"/);
  assert.match(section, /Compendium of The Collective/);
  assert.match(section, /TekTribe Chronicles/);
  const css = fs.readFileSync(path.join(__dirname, '../../static/css/nav.css'), 'utf8');
  const mobile = css.split('@media (max-width: 768px)')[1];
  assert.match(mobile, /\.nav-container\s*\{[^}]*gap:\s*2px/);
  assert.match(mobile, /\.nav-cotc-title/);
  assert.match(css, /\[data-theme="dark"\] #main-nav \.nav-cotc-title/);
});

test('the tools teaser heading is TekTools', () => {
  const html = fs.readFileSync(path.join(__dirname, '../../themes/Compendium/layouts/index.html'), 'utf8');
  assert.match(html, /tools-teaser-heading">TekTools/);
  assert.equal(html.includes('Free Open-Source Software & Apps'), false);
  assert.equal(html.includes('Open Tribe Tools'), false);
});

test('the nav partial names both controls and loads the script before the bar', () => {
  const html = fs.readFileSync(path.join(__dirname, '../../themes/Compendium/layouts/partials/nav.html'), 'utf8');
  const scriptAt = html.indexOf('src="/js/nav.js"');
  const navAt = html.indexOf('id="main-nav"');
  assert.ok(scriptAt !== -1 && scriptAt < navAt);
  assert.match(html, /aria-label="Collapse navigation"/);
  assert.match(html, /aria-label="Open navigation"/);
  assert.match(html, /aria-controls="main-nav"/);
  assert.match(html, /aria-controls="nav-core-panel"/);
  assert.match(html, /aria-controls="nav-chronicles-panel"/);
  assert.equal(html.includes('onclick="toggleMenu()"'), false);
});

test('CotC starts open and Chronicles starts collapsed on a Core page', () => {
  assert.equal(initialSectionOpen(null, true, true), true);
  assert.equal(initialSectionOpen(null, false, false), false);
  assert.equal(chroniclesPath('/'), false);
  assert.equal(chroniclesPath('/about/'), false);
  assert.equal(chroniclesPath('/tektools/'), false);
});

test('a Preamble or Part page opens Chronicles', () => {
  for (const path of ['/preamble/', '/preamble/index.html', '/part1/', '/part10/', '/part3/some-thread/']) {
    assert.equal(chroniclesPath(path), true, path);
    assert.equal(initialSectionOpen(null, false, true), true);
  }
  assert.equal(chroniclesPath('/part/'), false);
  assert.equal(chroniclesPath('/part11/'), false);
  assert.equal(chroniclesPath('/partition/'), false);
  assert.equal(initialSectionOpen('collapsed', false, true), true);
});

test('section toggles persist independently, and a blocked store is ignored', () => {
  const memory = {
    values: {},
    getItem(key) { return Object.prototype.hasOwnProperty.call(this.values, key) ? this.values[key] : null; },
    setItem(key, value) { this.values[key] = String(value); },
  };
  writeStored(memory, CORE_KEY, false);
  writeStored(memory, CHRONICLES_KEY, true);
  assert.equal(readStored(memory, CORE_KEY), 'collapsed');
  assert.equal(readStored(memory, CHRONICLES_KEY), 'open');
  assert.equal(readStored(memory, KEY), null);
  assert.equal(initialSectionOpen(readStored(memory, CHRONICLES_KEY), false, false), true);
  assert.equal(initialSectionOpen(readStored(memory, CORE_KEY), true, false), false);
  const blocked = {
    getItem() { throw new Error('blocked'); },
    setItem() { throw new Error('blocked'); },
  };
  assert.equal(readStored(blocked, CORE_KEY), null);
  writeStored(blocked, CHRONICLES_KEY, false);
  assert.equal(initialSectionOpen(null, true, false), true);
  assert.equal(initialSectionOpen(null, false, false), false);
});
