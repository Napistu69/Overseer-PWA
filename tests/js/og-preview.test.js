const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '../..');
const imageName = 'ogpreview_tt-emblem_enlightenment-v2_1200x630.jpg';
const previousName = 'ogpreview_tt-emblem_enlightenment_1200x630.jpg';
const quote = '“There is no greater high… than Enlightenment.”';

function walk(dir, out) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

function jpegSize(buf) {
  let i = 2;
  while (i + 8 < buf.length) {
    if (buf[i] !== 0xff) break;
    const marker = buf[i + 1];
    const length = buf.readUInt16BE(i + 2);
    if (marker === 0xc0 || marker === 0xc2) {
      return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
    }
    i += 2 + length;
  }
  throw new Error('no JPEG frame');
}

test('the link preview is a new 1200x630 card with the enlightenment line', () => {
  const file = path.join(root, 'static/images', imageName);
  const size = jpegSize(fs.readFileSync(file));
  assert.deepEqual(size, { width: 1200, height: 630 });

  const ignore = fs.readFileSync(path.join(root, '.gitignore'), 'utf8');
  assert.ok(ignore.includes('!static/images/' + imageName));
  assert.equal(ignore.includes(previousName), false);
  assert.equal(fs.existsSync(path.join(root, 'static/images', previousName)), false);

  const script = fs.readFileSync(path.join(root, 'scripts/generate_og_preview.py'), 'utf8');
  assert.ok(script.includes(quote));
  assert.ok(script.includes('~ Napištu '));
  assert.ok(script.includes('ॐ'));
  assert.ok(script.includes('ogpreview_tt-emblem_graded-ground_1200x630.jpg'));
  assert.ok(script.includes(imageName));

  const layouts = walk(path.join(root, 'themes/Compendium/layouts'), []).filter((file) => file.endsWith('.html'));
  assert.ok(layouts.length > 0);
  for (const layout of layouts) {
    const text = fs.readFileSync(layout, 'utf8');
    assert.equal(text.includes('ogpreview_tt-emblem_graded-ground_1200x630.jpg'), false, layout);
    assert.equal(text.includes(previousName), false, layout);
    if (text.includes('og:image') || text.includes('twitter:image')) {
      assert.ok(text.includes(imageName), layout);
    }
  }
});
