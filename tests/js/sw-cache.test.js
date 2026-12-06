const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = path.join(__dirname, '../..');
const sw = fs.readFileSync(path.join(root, 'static/js/sw.js'), 'utf8');

test('a new service worker takes control and drops old caches', () => {
  assert.match(sw, /self\.skipWaiting\(\)/);
  assert.match(sw, /self\.clients\.claim\(\)/);
  assert.match(sw, /caches\.delete\(name\)/);
  assert.match(sw, /cache:\s*'reload'/);
});

test('navigations are network-first and subresources stay cache-first', () => {
  const navAt = sw.indexOf("event.request.mode === 'navigate'");
  assert.ok(navAt !== -1);
  const navBranch = sw.slice(navAt, sw.indexOf('Sub-resources'));
  const fetchAt = navBranch.indexOf('fetch(event.request)');
  const cacheAt = navBranch.indexOf('caches.match');
  assert.ok(fetchAt !== -1 && cacheAt !== -1 && fetchAt < cacheAt);
  assert.match(sw, /ignoreSearch:\s*true/);
  assert.match(sw, /response\.redirected/);
});

test('fingerprint gives css and js a new url and leaves sw.js alone', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sw-fp-'));
  fs.mkdirSync(path.join(dir, 'css'));
  fs.mkdirSync(path.join(dir, 'js'));
  fs.writeFileSync(path.join(dir, 'css/nav.css'), '.nav-collapse{display:none}\n');
  fs.writeFileSync(path.join(dir, 'js/nav.js'), '/* nav */\n');
  fs.writeFileSync(path.join(dir, 'js/sw.js'), 'const CACHE_VERSION = "keep";\n');
  fs.writeFileSync(path.join(dir, 'sw.js'), 'worker-root\n');
  fs.writeFileSync(
    path.join(dir, 'index.html'),
    '<link rel="stylesheet" href="/css/nav.css"><script src="/js/nav.js"></script><script src="/sw.js"></script>'
  );
  const py = spawnSync('python', ['-c', [
    'import json, sys',
    'sys.path.insert(0, sys.argv[1])',
    'from fingerprint_assets import fingerprint_tree',
    'print(json.dumps(fingerprint_tree(sys.argv[2])))',
  ].join('\n'), path.join(root, 'scripts'), dir], { encoding: 'utf8' });
  assert.equal(py.status, 0, py.stderr);
  const mapping = JSON.parse(py.stdout);
  assert.match(mapping['/css/nav.css'], /^\/css\/nav\.[0-9a-f]{8}\.css$/);
  assert.match(mapping['/js/nav.js'], /^\/js\/nav\.[0-9a-f]{8}\.js$/);
  assert.equal(mapping['/sw.js'], undefined);
  assert.equal(mapping['/js/sw.js'], undefined);
  const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  assert.ok(html.includes(mapping['/css/nav.css']));
  assert.ok(html.includes(mapping['/js/nav.js']));
  assert.ok(html.includes('src="/sw.js"'));
  assert.ok(fs.existsSync(path.join(dir, mapping['/css/nav.css'].slice(1))));
  assert.equal(fs.readFileSync(path.join(dir, 'sw.js'), 'utf8'), 'worker-root\n');
  const hashedCss = fs.readFileSync(path.join(dir, mapping['/css/nav.css'].slice(1)), 'utf8');
  assert.match(hashedCss, /\.nav-collapse/);
});
