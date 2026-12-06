const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const layout = fs.readFileSync(
  path.join(__dirname, '../../themes/Compendium/layouts/index.html'),
  'utf8'
);

const quote = '“There is no greater high… than Enlightenment.” <cite>~ Napištu ॐ</cite>';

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
