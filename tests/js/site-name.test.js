const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

// Naming ruling, Dec 14, 2026, 12:37 PM ET: the site and app are
// "Compendium of the Collective"; "TekTribe Chronicles" is only the root lore section.
const root = path.join(__dirname, '../..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const SITE = 'Compendium of the Collective';

test('the site and app identity is Compendium of the Collective', () => {
  assert.match(read('hugo.toml'), /^title = 'Compendium of the Collective'$/m);
  const manifest = JSON.parse(read('static/manifest.json'));
  assert.equal(manifest.name, SITE);
  assert.equal(manifest.short_name, 'CotC');
  assert.equal(manifest.description, SITE + ' · home of the TekTribe Chronicles, its root lore — A Living Archive of Awakening');
  const pwa = read('themes/Compendium/layouts/partials/pwa-name.html');
  assert.match(pwa, /name="application-name" content="Compendium of the Collective"/);
  assert.match(pwa, /name="apple-mobile-web-app-title" content="Compendium of the Collective"/);
  assert.match(read('static/js/registerSW.js'), />Install Compendium of the Collective<\/p>/);
  assert.match(read('static/offline.html'), /<title>Offline - Compendium of the Collective<\/title>/);
  const sw = read('static/js/sw.js');
  assert.match(sw, /<title>Offline - Compendium of the Collective<\/title>/);
  assert.match(sw, />Compendium of the Collective<\/h1>/);
  assert.match(sw, /const CACHE_VERSION = 'tektribe-v\{\{VERSION\}\}';/);
  assert.match(read('static/llms.txt'), /^# Compendium of the Collective$/m);
  assert.match(read('themes/Compendium/layouts/index.html'), /class="hero-logo"/);
  assert.match(read('themes/Compendium/layouts/index.html'), /alt="Compendium of the Collective" class="hero-logo"/);
});

test('og and twitter title suffixes name the site, and the nav headings are unchanged', () => {
  const layouts = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
      const rel = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(rel);
      else if (entry.name.endsWith('.html')) layouts.push(rel);
    }
  };
  walk('themes/Compendium/layouts');
  walk('layouts');
  for (const rel of layouts) {
    assert.equal(read(rel).includes(' - TekTribe Chronicles"'), false, rel);
  }
  const nav = read('themes/Compendium/layouts/partials/nav.html');
  assert.match(nav, /id="nav-cotc-title">Compendium of The Collective<\/h2>/);
  assert.match(nav, /id="nav-compendium-title">TekTribe Chronicles<\/h2>/);
});

test('the canopy lines name CotC as the site and the Chronicles as its root lore', () => {
  const footer = '© 2026 Compendium of the Collective · home of the TekTribe Chronicles, its root lore.';
  assert.ok(read('themes/Compendium/layouts/partials/site-footer.html').includes(footer));
  assert.ok(read('themes/Compendium/layouts/_default/section.html').includes(footer));
  const home = read('themes/Compendium/layouts/index.html');
  assert.ok(home.includes('<p class="hero-subtitle">Compendium of the Collective — A Decentralized Archive of Awakening</p>'));
  assert.ok(home.includes('<p class="hero-lore">Home of the TekTribe Chronicles, its root lore.</p>'));
  assert.ok(home.includes('content="Compendium of the Collective · home of the TekTribe Chronicles, its root lore"'));
  // Lore-facing labels from 0d88955 stay "Chronicles".
  assert.ok(home.includes('>Explore the Chronicles</a>'));
  assert.ok(home.includes('>Daily Chronicles</h2>'));
  assert.ok(read('themes/Compendium/layouts/partials/roadmap-counts.html').includes('%d Chronicles Threads live'));
});

test('built pages carry the new site name when public/ exists', () => {
  const pub = path.join(root, 'public');
  if (!fs.existsSync(path.join(pub, 'index.html'))) return;
  const home = fs.readFileSync(path.join(pub, 'index.html'), 'utf8');
  assert.match(home, /<title>Compendium of the Collective<\/title>/);
  assert.ok(home.includes('content="Compendium of the Collective"'));
  const tools = fs.readFileSync(path.join(pub, 'tektools', 'index.html'), 'utf8');
  assert.match(tools, /<title>TekTools - Compendium of the Collective<\/title>/);
  assert.equal(fs.readFileSync(path.join(pub, 'index.md'), 'utf8').split('\n')[0], '# Compendium of the Collective');
});
