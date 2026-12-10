const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '../..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

test('the footer, tokens, nav, and theme toggle are shared', () => {
  const footer = read('static/css/site-footer.css');
  const tokens = read('static/css/tokens.css');
  const nav = read('themes/Compendium/layouts/partials/nav.html');
  const single = read('themes/Compendium/layouts/_default/single.html');
  assert.match(footer, /footer p \{\s*color: var\(--text-muted\)/);
  assert.equal(footer.includes('color: white'), false);
  assert.match(tokens, /--text: #1A1A1A/);
  assert.match(tokens, /--border: #E8E8E8/);
  assert.match(tokens, /--bg-alt: #1A1A1A/);
  assert.match(tokens, /--card-bg: rgba\(255,255,255,0\.9\)/);
  assert.match(nav, /site\.Data\.nav\.items/);
  assert.match(nav, /hasPrefix \$here \.url/);
  assert.match(nav, /eq \$here "\/"/);
  assert.match(single, /<\/div>\s*\n\s*\{\{ partial "site-footer\.html"/);
  const layouts = [
    'themes/Compendium/layouts/index.html',
    'themes/Compendium/layouts/music/list.html',
    'themes/Compendium/layouts/oracle/list.html',
    'themes/Compendium/layouts/part1/list.html',
    'themes/Compendium/layouts/_default/single.html',
    'layouts/404.html',
  ];
  for (const file of layouts) {
    const html = read(file);
    assert.match(html, /css\/tokens\.css/, file);
    assert.match(html, /partial "theme-toggle\.html"/, file);
    assert.match(html, /partial "site-footer\.html"/, file);
    assert.equal(html.includes('function toggleTheme'), false, file);
    assert.equal(html.includes('footer p { color: white'), false, file);
  }
});

function walk(dir, found) {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) walk(full, found);
    else found.push(full);
  }
}

test('built pages use the shared footer, tokens, and an active tab', () => {
  const pub = path.join(root, 'public');
  assert.equal(fs.existsSync(pub), true);
  const files = [];
  walk(pub, files);
  const pages = files.filter((file) => {
    if (!file.endsWith('.html') || file.includes(`${path.sep}api${path.sep}`)) return false;
    const html = fs.readFileSync(file, 'utf8');
    return !html.includes('http-equiv=refresh') && !html.includes('http-equiv="refresh"');
  });
  assert.ok(pages.length > 90);
  for (const file of pages) {
    const html = fs.readFileSync(file, 'utf8');
    assert.equal(/footer p\s*\{[^}]*color:\s*white/.test(html), false, file);
    assert.match(html, /tokens\.[a-f0-9]+\.css|\/css\/tokens\.css/, file);
    if (!file.endsWith(`${path.sep}offline.html`)) assert.match(html, /function toggleTheme/, file);
  }
  const footerCss = files.find((file) => /site-footer(\.[a-f0-9]+)?\.css$/.test(file));
  assert.ok(footerCss);
  assert.equal(/footer p\s*\{[^}]*color:\s*white/.test(fs.readFileSync(footerCss, 'utf8')), false);
  const thread = fs.readFileSync(path.join(pub, 'part1/the_continuum/index.html'), 'utf8');
  const part = fs.readFileSync(path.join(pub, 'part1/index.html'), 'utf8');
  assert.match(thread, /<\/div>\s*<footer>/);
  assert.match(thread, /href=\/?["']?\/part1\/["']?[^>]*class=["']?active/);
  assert.match(part, /href=\/?["']?\/part1\/["']?[^>]*class=["']?active/);
  assert.equal((thread.match(/class=["']?active/g) || []).length, 1);
  assert.equal((part.match(/class=["']?active/g) || []).length, 1);
});
