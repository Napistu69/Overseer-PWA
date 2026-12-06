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
