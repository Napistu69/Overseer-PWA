const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const layout = fs.readFileSync(
  path.join(__dirname, '../../themes/Compendium/layouts/index.html'),
  'utf8'
);

const quote = '<span class="village-pullquote-line">“There is no greater high… than Enlightenment.”</span> <cite>~ Napištu ॐ</cite>';

test('the enlightenment quote renders between the hero and Daily Compendium', () => {
  const hero = layout.indexOf('class="hero"');
  const quoteAt = layout.indexOf('<blockquote class="village-pullquote">');
  const daily = layout.indexOf('>Daily Compendium<');
  assert.ok(hero > 0, 'hero');
  assert.ok(quoteAt > hero, 'quote follows the hero');
  assert.ok(daily > quoteAt, 'Daily Compendium follows the quote');
  const block = layout.slice(quoteAt, layout.indexOf('</blockquote>', quoteAt));
  assert.ok(block.includes(quote), quote);
  assert.equal(block.includes('class="card"'), false);
});

test('the quote tile stays dark and the words take the spectra gradient', () => {
  const tile = layout.slice(layout.indexOf('.village-pullquote {'), layout.indexOf('.village-pullquote::before'));
  assert.match(tile, /background: #1A2420/);
  assert.match(tile, /border-radius: 16px/);
  assert.match(tile, /box-shadow:/);
  const dark = layout.slice(layout.indexOf('[data-theme="dark"] .village-pullquote {'), layout.indexOf('.village-pullquote::before'));
  assert.match(dark, /background: #1A2420/);
  const line = layout.slice(layout.indexOf('.village-pullquote-line {'), layout.indexOf('@supports'));
  assert.match(line, /color: #fff/);
  assert.match(layout, /background-image: linear-gradient\(90deg, #FF4D3A 0%, #FFD84A 50%, #3DDB67 100%\)/);
  assert.match(layout, /-webkit-background-clip: text/);
  assert.match(layout, /background-clip: text/);
  assert.match(layout, /-webkit-text-fill-color: transparent/);
  const cite = layout.slice(layout.indexOf('.village-pullquote cite {'), layout.indexOf('.village-pullquote + #daily'));
  assert.match(cite, /color: #fff/);
});
