const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '../..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

const FIELDS = [
  'name',
  'description',
  'license',
  'platform',
  'repo_url',
  'download_url',
  'release_url',
  'download_note',
  'image',
  'image_alt',
  'image_width',
  'image_height',
];

function parseTools(text) {
  return text.split(/^\[\[tools\]\]$/m).slice(1).map((block) => {
    const tool = {};
    for (const field of FIELDS) {
      const quoted = block.match(new RegExp('^' + field + ' = "(.*)"$', 'm'));
      const bare = block.match(new RegExp('^' + field + ' = (\\d+)$', 'm'));
      const match = quoted || bare;
      assert.ok(match, field + ' missing');
      tool[field] = match[1];
    }
    tool.image_width = Number(tool.image_width);
    tool.image_height = Number(tool.image_height);
    return tool;
  });
}

function webpSize(buf) {
  assert.equal(buf.toString('ascii', 0, 4), 'RIFF');
  assert.equal(buf.toString('ascii', 8, 12), 'WEBP');
  const kind = buf.toString('ascii', 12, 16);
  if (kind === 'VP8 ') {
    const start = buf.indexOf(Buffer.from([0x9d, 0x01, 0x2a]));
    assert.ok(start > 0);
    return [buf.readUInt16LE(start + 3) & 0x3fff, buf.readUInt16LE(start + 5) & 0x3fff];
  }
  if (kind === 'VP8L') {
    const b0 = buf[21];
    const b1 = buf[22];
    const b2 = buf[23];
    const b3 = buf[24];
    return [
      1 + (((b1 & 0x3f) << 8) | b0),
      1 + (((b3 & 0x0f) << 10) | (b2 << 2) | ((b1 & 0xc0) >> 6)),
    ];
  }
  if (kind === 'VP8X') {
    return [1 + buf.readUIntLE(24, 3), 1 + buf.readUIntLE(27, 3)];
  }
  assert.fail('unknown webp chunk ' + kind);
}

test('every Tribe Tools card has the same fields, image, and SmartScreen note', () => {
  const tools = parseTools(read('data/tools.toml'));
  assert.deepEqual(tools.map((tool) => tool.name), [
    'TekTribe Audio Converter',
    'TekTribe Oracle Viewer',
    'TekTribe Text Viewer',
    'TekTribe Tomes',
  ]);
  for (const tool of tools) {
    assert.equal(tool.license, 'MIT', tool.name);
    assert.equal(tool.platform, 'Windows', tool.name);
    assert.match(tool.repo_url, /^https:\/\/github\.com\/Napistu69\/TekTribe-/);
    assert.match(tool.download_url, /\/releases\/latest\/download\/TekTribe.+\.exe$/);
    assert.match(tool.release_url, /\/releases\/tag\/v\d+\.\d+\.\d+$/);
    assert.match(tool.download_note, /^Windows only, about \d+ MB\. Unsigned, so Windows SmartScreen may warn\./);
    assert.equal(tool.image.startsWith('/images/tools/'), true, tool.name);
    assert.equal(/TechTribe|zero network|fully offline/i.test(tool.description + tool.image_alt), false, tool.name);
    assert.equal(/\b(?:donations?|donate|tips)\b/i.test(JSON.stringify(tool)), false, tool.name);
    const file = path.join(root, 'static', tool.image);
    assert.equal(fs.existsSync(file), true, tool.image);
    assert.deepEqual(webpSize(fs.readFileSync(file)), [tool.image_width, tool.image_height]);
    assert.ok(fs.statSync(file).size < 1024 * 1024, tool.image);
  }
});

test('TekTribe Tomes 0.1.0 follows the Text Viewer card', () => {
  const tools = parseTools(read('data/tools.toml'));
  const tomes = tools.find((tool) => tool.name === 'TekTribe Tomes');
  assert.equal(tomes.description, "A free Windows app for a small shop's books: money in and out, community tabs (a running tab per customer), invoices to PDF, supplier bills, and reports, all offline with no card fees and no tracking. Version 0.1.0.");
  assert.equal(tomes.repo_url, 'https://github.com/Napistu69/TekTribe-Tomes');
  assert.equal(tomes.download_url, 'https://github.com/Napistu69/TekTribe-Tomes/releases/latest/download/TekTribeTomes.exe');
  assert.equal(tomes.release_url, 'https://github.com/Napistu69/TekTribe-Tomes/releases/tag/v0.1.0');
  assert.equal(tomes.download_note, 'Windows only, about 23 MB. Unsigned, so Windows SmartScreen may warn.');
  assert.equal(tomes.image, '/images/tools/tektribe-tomes.webp');
  assert.deepEqual([tomes.image_width, tomes.image_height], [1240, 800]);
  assert.match(tomes.image_alt, /sample shop/);
});

test('the tools page and its markdown mirror render every card field', () => {
  const html = read('themes/Compendium/layouts/partials/tribe-tools.html');
  const markdown = read('themes/Compendium/layouts/tribe-tools/list.markdown.md');
  for (const file of [html, markdown]) {
    assert.match(file, /range site\.Data\.tools\.tools/);
    for (const field of ['name', 'description', 'license', 'platform', 'repo_url', 'download_url', 'release_url', 'download_note']) {
      assert.match(file, new RegExp('\\{\\{ \\.' + field + ' \\}\\}'));
    }
  }
  assert.match(html, /\{\{ \.image \}\}/);
  assert.match(html, /\{\{ \.image_alt \}\}/);
  assert.match(html, /width="\{\{ \.image_width \}\}"/);
  assert.match(html, /height="\{\{ \.image_height \}\}"/);
  const feature = read('themes/Compendium/layouts/partials/feature-document.html');
  assert.match(feature, /eq \.Section "tribe-tools"/);
  assert.match(feature, /partial "tribe-tools\.html"/);
});

test('the built Tribe Tools page lists TekTribe Tomes when public/ exists', () => {
  const htmlPath = path.join(root, 'public', 'tribe-tools', 'index.html');
  const mdPath = path.join(root, 'public', 'tribe-tools', 'index.md');
  if (!fs.existsSync(htmlPath)) {
    console.log('public/tribe-tools/index.html is not built yet; the card check runs after Hugo');
    return;
  }
  const html = fs.readFileSync(htmlPath, 'utf8');
  const md = fs.readFileSync(mdPath, 'utf8');
  for (const body of [html, md]) {
    assert.ok(body.includes('TekTribe Tomes'), 'name');
    assert.ok(body.includes('TekTribeTomes.exe'), 'download');
    assert.ok(body.includes('releases/tag/v0.1.0'), 'release');
    assert.ok(body.includes('about 23 MB'), 'note');
    assert.equal(body.includes('TechTribe'), false);
  }
  assert.ok(html.includes('/images/tools/tektribe-tomes.webp'));
  assert.ok(html.includes('width=1240') || html.includes('width="1240"'));
  assert.ok(html.includes('height=800') || html.includes('height="800"'));
  const sw = fs.readFileSync(path.join(root, 'public', 'sw.js'), 'utf8');
  assert.ok(sw.includes('/images/tools/tektribe-tomes.webp'));
});
