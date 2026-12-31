import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

test('pre-rename Part III and /vision redirects point at the live canonical paths', () => {
  const redirects = read('static/_redirects');
  const target = '/part3/the_collective_mind_and_suppressed_receiver/';
  for (const from of [
    '/part3/hive_mind_and_the_suppressed_receiver',
    '/part3/hive_mind_and_the_suppressed_receiver/',
    '/part3/the_hive_mind_and_suppressed_receiver',
    '/part3/the_hive_mind_and_suppressed_receiver/',
    '/part3/the_hive_mind_and_the_suppressed_receiver',
    '/part3/the_hive_mind_and_the_suppressed_receiver/',
  ]) {
    assert.match(redirects, new RegExp('^' + from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ' ' + target.replace(/\//g, '\\/') + ' 301$', 'm'), from);
  }
  assert.match(redirects, /^\/vision \/about\/ 301$/m);
  assert.match(redirects, /^\/vision\/ \/about\/ 301$/m);
});

test('security headers and sw.js cache policy are declared', () => {
  const headers = read('static/_headers');
  assert.match(headers, /^\/sw\.js\r?\n  Cache-Control: no-cache, must-revalidate$/m);
  assert.match(headers, /^\/\*\r?\n/m);
  for (const line of [
    'Strict-Transport-Security: max-age=31536000; includeSubDomains',
    'X-Frame-Options: DENY',
    'X-Content-Type-Options: nosniff',
    'Referrer-Policy: strict-origin-when-cross-origin',
    'Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()',
  ]) {
    assert.equal(headers.includes(line), true, line);
  }
  const csp = headers.split(/\r?\n/).find((line) => line.includes('Content-Security-Policy:'));
  assert.ok(csp, 'CSP line');
  for (const bit of [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline'",
    'img-src',
    'data:',
    'blob:',
    "connect-src 'self' https://api.overseer.ae https://id.overseer.ae",
    "frame-ancestors 'none'",
    "object-src 'none'",
  ]) {
    assert.equal(csp.includes(bit), true, bit);
  }
});

test('tektools screenshot alts name the current releases and light titles meet AA', () => {
  const tools = read('data/tools.toml');
  assert.equal(tools.includes('TekShift Convert window on Audio, version 2.1.2.'), true);
  assert.equal(tools.includes('TekGrab Download window, version 0.2.2.'), true);
  assert.equal(tools.includes('TekLedger home, version 0.4.3,'), true);
  assert.equal(tools.includes('TekSQL search, version 0.3.2,'), true);
  assert.equal(tools.includes('version 2.0.0.'), false);
  assert.equal(tools.includes('TekGrab Download window, version 0.1.0.'), false);
  assert.equal(tools.includes('TekLedger home, version 0.3.0,'), false);
  assert.equal(tools.includes('TekSQL search, version 0.2.0,'), false);

  const page = read('content/tektools/_index.md');
  assert.match(page, /^version: "1\.5\.8"$/m);

  const lin = (c) => {
    c /= 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const contrast = (a, b) => {
    const L1 = lum(a);
    const L2 = lum(b);
    const lighter = Math.max(L1, L2);
    const darker = Math.min(L1, L2);
    return (lighter + 0.05) / (darker + 0.05);
  };
  // Light card: rgba(255,255,255,0.9) over page #F5F1E6.
  const pageBg = hex('#F5F1E6');
  const card = [255, 255, 255].map((c, i) => 0.9 * c + 0.1 * pageBg[i]);
  for (const color of ['#986D1E', '#D73B1D', '#AA6419']) {
    assert.equal(tools.includes(color), true, color);
    assert.ok(contrast(hex(color), card) > 4.5, color + ' ' + contrast(hex(color), card));
  }
});
