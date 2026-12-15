const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '../..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

const FIELDS = [
  'name',
  'category',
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

test('every TekTools card has the same fields, image, and SmartScreen note', () => {
  const tools = parseTools(read('data/tools.toml'));
  assert.deepEqual(tools.map((tool) => tool.name), [
    'TekDoc',
    'TekSheet',
    'TekPDF',
    'TekNote',
    'TekPad',
    'TekWave',
    'TekCut',
    'TekPix',
    'TekShift',
    'TekGrab',
    'TekStream',
    'TekMusic',
    'TekVideo',
    'TekCast',
    'TekLedger',
    'TekSQL',
  ]);
  const sections = [
    ['productivity', 'Productivity', ['TekDoc', 'TekSheet', 'TekPDF', 'TekNote', 'TekPad']],
    ['media', 'Music, Video & Photo', ['TekWave', 'TekCut', 'TekPix', 'TekShift', 'TekGrab', 'TekStream', 'TekMusic', 'TekVideo', 'TekCast']],
    ['books-data', 'Books & Data', ['TekLedger', 'TekSQL']],
  ];
  const toml = read('data/tools.toml');
  const categoryBlocks = toml.split(/^\[\[categories\]\]$/m).slice(1).map((block) => {
    const id = block.match(/^id = "(.*)"/m);
    const heading = block.match(/^heading = "(.*)"/m);
    return { id: id[1], heading: heading[1] };
  });
  assert.deepEqual(categoryBlocks.map((row) => row.id), sections.map((row) => row[0]));
  assert.deepEqual(categoryBlocks.map((row) => row.heading), sections.map((row) => row[1]));
  for (const [id, , names] of sections) {
    assert.deepEqual(tools.filter((tool) => tool.category === id).map((tool) => tool.name), names);
  }
  for (const tool of tools) {
    assert.equal(tool.license, 'MIT', tool.name);
    assert.equal(tool.platform, 'Windows', tool.name);
    assert.match(tool.repo_url, /^https:\/\/github\.com\/Napistu69\/Tek[A-Za-z0-9-]+$/);
    // TekCut 0.2.0 pins its download to the v0.2.0 release; the other cards follow the latest release.
    if (tool.name.startsWith('TekCut')) assert.match(tool.download_url, /\/releases\/download\/v0\.2\.0\/TekCut-0\.2\.0-win64-setup\.exe$/);
    else assert.match(tool.download_url, /\/releases\/(?:latest\/download|download\/v[0-9.]+)\/[A-Za-z0-9._-]+\.(?:exe|zip)$/);
    assert.match(tool.release_url, /\/releases\/tag\/v\d+\.\d+\.\d+$/);
    assert.match(tool.download_note, /^Windows only, about \d+(?:\.\d+)? MB(?:, [^.]*)?\. Unsigned, so Windows SmartScreen may warn\./);
    assert.equal(tool.image.startsWith('/images/tools/'), true, tool.name);
    assert.equal(/TechTribe|zero network|fully offline/i.test(tool.description + tool.image_alt), false, tool.name);
    assert.equal(/\b(?:donations?|donate|tips)\b/i.test(JSON.stringify(tool)), false, tool.name);
    const file = path.join(root, 'static', tool.image);
    assert.equal(fs.existsSync(file), true, tool.image);
    assert.deepEqual(webpSize(fs.readFileSync(file)), [tool.image_width, tool.image_height]);
    assert.ok(fs.statSync(file).size < 1024 * 1024, tool.image);
  }
});

test('TekLedger 0.3.0 and TekPad 0.3.1 keep the card shape', () => {
  const tools = parseTools(read('data/tools.toml'));
  const shift = tools.find((tool) => tool.name === 'TekShift');
  const sql = tools.find((tool) => tool.name === 'TekSQL');
  const ledger = tools.find((tool) => tool.name === 'TekLedger');
  const viewer = tools.find((tool) => tool.name === 'TekPad');
  assert.match(shift.description, /Version 2\.0\.0\.$/);
  assert.equal(shift.download_url, 'https://github.com/Napistu69/TekShift/releases/latest/download/TekShift.exe');
  assert.equal(shift.release_url, 'https://github.com/Napistu69/TekShift/releases/tag/v2.0.0');
  assert.equal(shift.download_note, 'Windows only, about 2.7 MB. Unsigned, so Windows SmartScreen may warn. Requires ffmpeg installed.');
  assert.match(sql.description, /Version 0\.2\.0\.$/);
  assert.equal(sql.download_note, 'Windows only, about 28.5 MB. Unsigned, so Windows SmartScreen may warn. Portable zip — unzip and run TekSQL.exe.');
  assert.equal(ledger.description, 'A free, local-first Windows app for a small shop\'s books — money in and out, customer tabs, invoices, bills, PDF invoices, reports, and single-file .tekledger backups in the Tribe\'s Ember glass UI. Version 0.3.0.');
  assert.equal(ledger.repo_url, 'https://github.com/Napistu69/TekLedger');
  assert.equal(ledger.download_url, 'https://github.com/Napistu69/TekLedger/releases/latest/download/TekLedger.exe');
  assert.equal(ledger.release_url, 'https://github.com/Napistu69/TekLedger/releases/tag/v0.3.0');
  assert.equal(ledger.download_note, 'Windows only, about 4.8 MB. Unsigned, so Windows SmartScreen may warn.');
  assert.equal(ledger.image, '/images/tools/tekledger.webp');
  assert.deepEqual([ledger.image_width, ledger.image_height], [1480, 900]);
  assert.match(ledger.image_alt, /Corner Market/);
  assert.equal(viewer.description, 'A free Windows notepad with tabs, Plain, Syntax, and Rendered Markdown views, a 16-button quick-action toolbar with overflow menu, and the Tribe\'s glass look. Version 0.3.1.');
  assert.equal(viewer.download_url, 'https://github.com/Napistu69/TekPad/releases/latest/download/TekPad-0.3.1-win64-setup.exe');
  assert.equal(viewer.release_url, 'https://github.com/Napistu69/TekPad/releases/tag/v0.3.1');
  assert.equal(viewer.download_note, 'Windows only, about 25.2 MB. Unsigned, so Windows SmartScreen may warn. Portable zip also on the release page.');
  assert.equal(/version 0\.3\.0/i.test(viewer.image_alt), false);
  assert.equal(viewer.image, '/images/tools/tekpad.webp');
  assert.match(viewer.image_alt, /Rendered view/);
  const grab = tools.find((tool) => tool.name === 'TekGrab');
  const note = tools.find((tool) => tool.name === 'TekNote');
  assert.match(grab.description, /Version 0\.1\.0\.$/);
  assert.equal(grab.download_url, 'https://github.com/Napistu69/TekGrab/releases/latest/download/TekGrab-0.1.0-win64.zip');
  assert.equal(grab.release_url, 'https://github.com/Napistu69/TekGrab/releases/tag/v0.1.0');
  assert.equal(grab.download_note, 'Windows only, about 230.5 MB. Unsigned, so Windows SmartScreen may warn. Portable zip with ffmpeg and Deno included — unzip and run TekGrab.exe.');
  assert.equal(grab.image, '/images/tools/tekgrab.webp');
  assert.deepEqual([grab.image_width, grab.image_height], [2400, 1500]);
  assert.match(note.description, /Version 0\.1\.0\.$/);
  assert.equal(note.download_url, 'https://github.com/Napistu69/TekNote/releases/latest/download/TekNote_0.1.0_x64-setup.exe');
  assert.equal(note.release_url, 'https://github.com/Napistu69/TekNote/releases/tag/v0.1.0');
  assert.equal(note.download_note, 'Windows only, about 2.9 MB. Unsigned, so Windows SmartScreen may warn. Portable zip also on the release page.');
  assert.equal(note.image, '/images/tools/teknote.webp');
  assert.deepEqual([note.image_width, note.image_height], [2160, 1350]);
  const sheet = tools.find((tool) => tool.name === 'TekSheet');
  assert.match(sheet.description, /Version 0\.1\.0\.$/);
  assert.equal(sheet.download_url, 'https://github.com/Napistu69/TekSheet/releases/latest/download/TekSheet_0.1.0_x64-setup.exe');
  assert.equal(sheet.release_url, 'https://github.com/Napistu69/TekSheet/releases/tag/v0.1.0');
  assert.equal(sheet.download_note, 'Windows only, about 3.6 MB. Unsigned, so Windows SmartScreen may warn. Portable zip also on the release page.');
  assert.equal(sheet.image, '/images/tools/teksheet.webp');
  assert.deepEqual([sheet.image_width, sheet.image_height], [2880, 1800]);
  assert.match(sheet.image_alt, /sample-harvest\.xlsx/);
  const added = [
    ['TekDoc', 'https://github.com/Napistu69/TekDoc/releases/latest/download/TekDoc_0.1.0_x64-setup.exe', 'https://github.com/Napistu69/TekDoc/releases/tag/v0.1.0', 'Windows only, about 2.2 MB. Unsigned, so Windows SmartScreen may warn. Portable zip also on the release page.', '/images/tools/tekdoc.webp', [2880, 1800], /Pageless/],
    ['TekPDF', 'https://github.com/Napistu69/TekPDF/releases/latest/download/TekPDF_0.1.0_x64-setup.exe', 'https://github.com/Napistu69/TekPDF/releases/tag/v0.1.0', 'Windows only, about 5.2 MB. Unsigned, so Windows SmartScreen may warn. Portable zip also on the release page.', '/images/tools/tekpdf.webp', [2040, 1350], /Merge PDFs/],
    ['TekPix', 'https://github.com/Napistu69/TekPix/releases/latest/download/TekPix_0.1.0_x64-setup.exe', 'https://github.com/Napistu69/TekPix/releases/tag/v0.1.0', 'Windows only, about 2.6 MB. Unsigned, so Windows SmartScreen may warn. Portable zip also on the release page.', '/images/tools/tekpix.webp', [2160, 1350], /YouTube Thumbnail/],
    ['TekCut', 'https://github.com/Napistu69/TekCut/releases/download/v0.2.0/TekCut-0.2.0-win64-setup.exe', 'https://github.com/Napistu69/TekCut/releases/tag/v0.2.0', 'Windows only, about 129.4 MB, FFmpeg included. Unsigned, so Windows SmartScreen may warn. Portable zip also on the release page.', '/images/tools/tekcut.webp', [2160, 1350], /Lossless Stream Copy/],
    ['TekStream', 'https://github.com/Napistu69/TekStream/releases/latest/download/TekStream_0.1.0_x64-setup.exe', 'https://github.com/Napistu69/TekStream/releases/tag/v0.1.0', 'Windows only, about 2.3 MB. Unsigned, so Windows SmartScreen may warn. Portable zip also on the release page. Requires FFmpeg installed separately.', '/images/tools/tekstream.webp', [512, 512], /app icon/],
    ['TekMusic', 'https://github.com/Napistu69/TekMusic/releases/latest/download/TekMusic_0.1.0_x64-setup.exe', 'https://github.com/Napistu69/TekMusic/releases/tag/v0.1.0', 'Windows only, about 6.2 MB. Unsigned, so Windows SmartScreen may warn. Portable zip also on the release page.', '/images/tools/tekmusic.webp', [2160, 1350], /Albums view/],
    ['TekVideo', 'https://github.com/Napistu69/TekVideo/releases/latest/download/TekVideo-0.1.0-win64-setup.exe', 'https://github.com/Napistu69/TekVideo/releases/tag/v0.1.0', 'Windows only, about 57.7 MB. Unsigned, so Windows SmartScreen may warn. Portable zip also on the release page.', '/images/tools/tekvideo.webp', [1600, 900], /sample\.mkv/],
    ['TekCast', 'https://github.com/Napistu69/TekCast/releases/latest/download/TekCast-0.1.0-win64-setup.exe', 'https://github.com/Napistu69/TekCast/releases/tag/v0.1.0', 'Windows only, about 58.6 MB. Unsigned, so Windows SmartScreen may warn. Portable zip also on the release page.', '/images/tools/tekcast.webp', [1600, 900], /Seeds and signals/],
    ['TekWave', 'https://github.com/Napistu69/TekWave/releases/download/v0.2.0/TekWave_0.2.0_x64-setup.exe', 'https://github.com/Napistu69/TekWave/releases/tag/v0.2.0', 'Windows only, about 2.9 MB. Unsigned, so Windows SmartScreen may warn. Portable zip also on the release page.', '/images/tools/tekwave.webp', [2880, 1800], /Music bed/],
  ];
  for (const [name, download, release, note, image, size, alt] of added) {
    const tool = tools.find((item) => item.name === name);
    assert.ok(tool, name);
    assert.match(tool.description, name.startsWith('TekCut') ? /Version 0\.2\.0\.$/ : /Version 0\.1\.0\.$/, name);
    assert.equal(tool.download_url, download);
    assert.equal(tool.release_url, release);
    assert.equal(tool.download_note, note);
    assert.equal(tool.image, image);
    assert.deepEqual([tool.image_width, tool.image_height], size);
    assert.match(tool.image_alt, alt);
  }
  assert.equal(tools.some((tool) => /tomes/i.test(tool.name + tool.download_url + tool.image)), false);
});

test('the tools page and its markdown mirror render every card field', () => {
  const html = read('themes/Compendium/layouts/partials/tribe-tools.html');
  const markdown = read('themes/Compendium/layouts/tektools/list.markdown.md');
  const css = read('static/css/village-sections.css');
  const script = read('static/js/companion-sections.js');
  for (const file of [html, markdown]) {
    assert.match(file, /range \$cat := site\.Data\.tools\.categories/);
    assert.match(file, /where site\.Data\.tools\.tools "category" \$cat\.id/);
    assert.equal(file.includes('hugo.Data'), false);
    for (const field of ['name', 'description', 'license', 'platform', 'repo_url', 'download_url', 'release_url', 'download_note']) {
      assert.match(file, new RegExp('\\{\\{ \\.' + field + ' \\}\\}'));
    }
  }
  assert.match(html, /\{\{ \.image \}\}/);
  assert.match(html, /\{\{ \.image_alt \}\}/);
  assert.match(html, /width="\{\{ \.image_width \}\}"/);
  assert.match(html, /height="\{\{ \.image_height \}\}"/);
  assert.match(html, /<details class="companion-section tool-section" id="section-\{\{ \$cat\.id \}\}">/);
  assert.equal(/<details class="companion-section tool-section"[^>]*\sopen/.test(html), false);
  assert.match(html, /<summary class="companion-section-summary">/);
  assert.match(html, /<h2 id="section-\{\{ \$cat\.id \}\}-heading">\{\{ \$cat\.heading \}\}<\/h2>/);
  assert.match(html, /class="tool-section-count">\{\{ len \$items \}\}<\/span>/);
  assert.match(html, /class="companion-section-chevron"/);
  assert.match(html, /id="tool-expand-all"/);
  assert.match(html, /id="tool-collapse-all"/);
  assert.match(html, /aria-controls="tool-sections"/);
  assert.match(html, /id="tool-\{\{ \.id \}\}"/);
  assert.match(markdown, /## \{\{ \$cat\.heading \}\}/);
  assert.match(css, /\.companion-section:not\(\[open\]\) \.companion-section-chevron/);
  assert.match(css, /\.tool-section-count/);
  assert.match(css, /min-height:\s*44px/);
  assert.match(script, /rootId: 'tool-sections'/);
  assert.match(script, /prefix: 'section-'/);
  assert.match(script, /revealTarget\(target\)/);
  const feature = read('themes/Compendium/layouts/partials/feature-document.html');
  assert.match(feature, /eq \.Section "tektools"/);
  assert.match(feature, /partial "tribe-tools\.html"/);
  assert.match(feature, /eq \.Section "tektools"/);
  assert.match(feature, /\/js\/companion-sections\.js/);
  const page = read('content/tektools/_index.md');
  assert.match(page, /version: "1\.5\.4"/);
  assert.match(page, /renamed TekCut \(formerly TekStudio\) 0\.1\.0/);
  assert.match(page, /2026-12-14: added TekStream 0\.1\.0, TekMusic 0\.1\.0, TekVideo 0\.1\.0, and TekCast 0\.1\.0/);
  assert.match(page, /collapsible category sections: Productivity, Music, Video & Photo, and Books & Data/);
});

test('the built TekTools page lists TekLedger and TekPad when public/ exists', () => {
  const htmlPath = path.join(root, 'public', 'tektools', 'index.html');
  const mdPath = path.join(root, 'public', 'tektools', 'index.md');
  if (!fs.existsSync(htmlPath)) {
    console.log('public/tektools/index.html is not built yet; the card check runs after Hugo');
    return;
  }
  const html = fs.readFileSync(htmlPath, 'utf8');
  const md = fs.readFileSync(mdPath, 'utf8');
  for (const body of [html, md]) {
    assert.ok(body.includes('TekLedger'), 'ledger name');
    assert.ok(body.includes('TekLedger.exe'), 'ledger download');
    assert.ok(body.includes('TekLedger/releases/tag/v0.3.0'), 'ledger release');
    assert.ok(body.includes('about 4.8 MB'), 'ledger note');
    assert.ok(body.includes('TekPad'), 'viewer name');
    assert.ok(body.includes('TekPad/releases/tag/v0.3.1'), 'viewer release');
    assert.ok(body.includes('TekPad-0.3.1-win64-setup.exe'), 'viewer installer');
    assert.ok(body.includes('about 25.2 MB'), 'viewer note');
    for (const file of ['TekStream_0.1.0_x64-setup.exe', 'TekMusic_0.1.0_x64-setup.exe', 'TekVideo-0.1.0-win64-setup.exe', 'TekCast-0.1.0-win64-setup.exe']) assert.ok(body.includes(file), file);
    assert.ok(body.includes('TekGrab-0.1.0-win64.zip'), 'grab download');
    assert.ok(body.includes('about 230.5 MB'), 'grab note');
    assert.ok(body.includes('TekNote_0.1.0_x64-setup.exe'), 'note download');
    assert.ok(body.includes('about 2.9 MB'), 'note size');
    assert.ok(body.includes('Portable zip also on the release page.'), 'note zip');
    assert.ok(body.includes('TekSheet_0.1.0_x64-setup.exe'), 'sheet download');
    assert.ok(body.includes('TekSheet/releases/tag/v0.1.0'), 'sheet release');
    assert.ok(body.includes('about 3.6 MB'), 'sheet size');
    assert.ok(body.includes('TekDoc_0.1.0_x64-setup.exe'), 'doc download');
    assert.ok(body.includes('TekDoc/releases/tag/v0.1.0'), 'doc release');
    assert.ok(body.includes('about 2.2 MB'), 'doc size');
    assert.ok(body.includes('TekPDF_0.1.0_x64-setup.exe'), 'pdf download');
    assert.ok(body.includes('TekPDF/releases/tag/v0.1.0'), 'pdf release');
    assert.ok(body.includes('about 5.2 MB'), 'pdf size');
    assert.ok(body.includes('TekPix_0.1.0_x64-setup.exe'), 'pix download');
    assert.ok(body.includes('TekPix/releases/tag/v0.1.0'), 'pix release');
    assert.ok(body.includes('about 2.6 MB'), 'pix size');
    assert.ok(body.includes('TekCut-0.2.0-win64-setup.exe'), 'tekcut download');
    assert.ok(body.includes('TekCut/releases/tag/v0.2.0'), 'tekcut release');
    assert.equal(body.includes('github.com/Napistu69/TekStudio'), false, 'old TekStudio repo path');
    assert.ok(body.includes('about 129.4 MB'), 'studio size');
    assert.ok(body.includes('TekWave_0.1.0_x64-setup.exe'), 'wave download');
    assert.ok(body.includes('TekWave/releases/tag/v0.2.0'), 'wave release');
    assert.ok(body.includes('about 2.7 MB'), 'wave size');
    assert.equal(body.includes('TekTribe Ledger'), false);
    assert.equal(body.includes('TekTribe Text Viewer'), false);
    assert.equal(body.includes('TekTribe Audio Converter'), false);
    assert.equal(body.includes('TekTribe Oracle Viewer'), false);
    assert.equal(body.includes('Version 1.1.2'), false);
    assert.equal(body.includes('TekTribe Tomes'), false);
    assert.equal(body.includes('TekTribeTomes.exe'), false);
    assert.equal(body.includes('TechTribe'), false);
  }
  assert.ok(html.includes('/images/tools/tekledger.webp'));
  assert.ok(html.includes('/images/tools/tekpad.webp'));
  assert.ok(html.includes('/images/tools/tekshift.webp'));
  assert.ok(html.includes('/images/tools/teksql.webp'));
  assert.ok(html.includes('/images/tools/tekgrab.webp'));
  assert.ok(html.includes('/images/tools/teknote.webp'));
  assert.ok(html.includes('/images/tools/teksheet.webp'));
  assert.ok(html.includes('/images/tools/tekdoc.webp'));
  assert.ok(html.includes('/images/tools/tekpdf.webp'));
  assert.ok(html.includes('/images/tools/tekpix.webp'));
  assert.ok(html.includes('/images/tools/tekcut.webp'));
  assert.ok(html.includes('/images/tools/tekwave.webp'));
  assert.ok(html.includes('Version 1.5.4'));
  for (const img of ['tekstream', 'tekmusic', 'tekvideo', 'tekcast']) assert.ok(html.includes('/images/tools/' + img + '.webp'), img);
  assert.equal((html.match(/class="?tool-icon"?/g) || []).length, 1);
  assert.equal((html.match(/<details class="companion-section tool-section"/g) || []).length, 3);
  assert.equal(/<details class="companion-section tool-section"[^>]*\sopen/.test(html), false);
  const attr = (name, value) => html.includes(name + '="' + value + '"') || html.includes(name + '=' + value);
  assert.ok(attr('id', 'tool-expand-all'));
  assert.ok(attr('id', 'tool-collapse-all'));
  assert.ok(attr('id', 'section-productivity'));
  assert.ok(attr('id', 'section-media'));
  assert.ok(attr('id', 'section-books-data'));
  assert.ok(html.includes('>Productivity</h2>'));
  assert.ok(html.includes('>Music, Video &amp; Photo</h2>') || html.includes('>Music, Video & Photo</h2>'));
  assert.ok(html.includes('>Books &amp; Data</h2>') || html.includes('>Books & Data</h2>'));
  assert.ok(attr('id', 'tool-tekdoc'));
  assert.ok(attr('id', 'tool-tekwave'));
  assert.ok(attr('id', 'tool-tekledger'));
  assert.ok(html.includes('companion-sections'));
  const at = (id) => {
    const quoted = html.indexOf('id="' + id + '"');
    return quoted === -1 ? html.indexOf('id=' + id) : quoted;
  };
  const productivity = html.slice(at('section-productivity'), at('section-media'));
  const media = html.slice(at('section-media'), at('section-books-data'));
  const books = html.slice(at('section-books-data'));
  for (const name of ['TekDoc', 'TekSheet', 'TekPDF', 'TekNote', 'TekPad']) {
    assert.ok(productivity.includes(name), name);
  }
  for (const name of ['TekWave', 'TekCut', 'TekPix', 'TekShift', 'TekGrab', 'TekStream', 'TekMusic', 'TekVideo', 'TekCast']) {
    assert.ok(media.includes(name), name);
  }
  for (const name of ['TekLedger', 'TekSQL']) {
    assert.ok(books.includes(name), name);
    assert.equal(productivity.includes('>' + name + '<'), false, name);
    assert.equal(media.includes('>' + name + '<'), false, name);
  }
  assert.ok(md.includes('Version 1.5.4'));
  assert.ok(md.includes('added TekDoc 0.1.0, TekPDF 0.1.0, TekPix 0.1.0, TekStudio 0.1.0, and TekWave 0.1.0'));
  assert.ok(md.includes('collapsible category sections: Productivity, Music, Video & Photo, and Books & Data'));
  const mdProductivity = md.slice(md.indexOf('\n## Productivity'), md.indexOf('\n## Music, Video & Photo'));
  const mdMedia = md.slice(md.indexOf('\n## Music, Video & Photo'), md.indexOf('\n## Books & Data'));
  const mdBooks = md.slice(md.indexOf('\n## Books & Data'));
  assert.ok(mdProductivity.includes('### TekDoc') && mdProductivity.includes('### TekPad'));
  assert.ok(mdMedia.includes('### TekWave') && mdMedia.includes('### TekGrab'));
  assert.ok(mdBooks.includes('### TekLedger') && mdBooks.includes('### TekSQL'));
  assert.equal(mdProductivity.includes('### TekShift'), false);
  assert.equal(mdBooks.includes('### TekDoc'), false);
  for (const image of ['tekdoc.webp', 'tekpdf.webp', 'tekpix.webp', 'tekcut.webp', 'tekwave.webp']) {
    assert.equal(fs.existsSync(path.join(root, 'public', 'images', 'tools', image)), true, image);
  }
  assert.equal(html.includes('tektribe-audio-converter.webp'), false);
  assert.equal(html.includes('tektribe-tomes.webp'), false);
  assert.ok(html.includes('width=1480') || html.includes('width="1480"'));
  assert.ok(html.includes('height=900') || html.includes('height="900"'));
  assert.ok(html.includes('width=1920') || html.includes('width="1920"'));
  const sw = fs.readFileSync(path.join(root, 'public', 'sw.js'), 'utf8');
  assert.ok(sw.includes('/images/tools/tekledger.webp'));
  assert.ok(sw.includes('/images/tools/tekpad.webp'));
  assert.ok(sw.includes('/images/tools/tekgrab.webp'));
  assert.ok(sw.includes('/images/tools/teknote.webp'));
  assert.ok(sw.includes('/images/tools/teksheet.webp'));
  assert.ok(sw.includes('/images/tools/tekdoc.webp'));
  assert.ok(sw.includes('/images/tools/tekpdf.webp'));
  assert.ok(sw.includes('/images/tools/tekpix.webp'));
  assert.ok(sw.includes('/images/tools/tekcut.webp'));
  assert.ok(sw.includes('/images/tools/tekwave.webp'));
  assert.ok(html.includes('width="2880"') || html.includes('width=2880'));
  assert.ok(html.includes('height="1800"') || html.includes('height=1800'));
  assert.equal(sw.includes('tektribe-ledger.webp'), false);
  assert.equal(sw.includes('tektribe-tomes.webp'), false);
});


function toolsWithIds(text) {
  return text.split(/^\[\[tools\]\]$/m).slice(1).map((block) => ({
    name: (block.match(/^name = "(.*)"$/m) || [])[1],
    id: (block.match(/^id = "(.*)"$/m) || [])[1],
    anchor_aliases: JSON.parse((block.match(/^anchor_aliases = (\[.*\])$/m) || [null, '[]'])[1]),
  }));
}

test('every card anchor comes from its stable id, and old #tool-tekstudio links land on TekCut', () => {
  const tools = toolsWithIds(read('data/tools.toml'));
  for (const tool of tools) {
    assert.match(tool.id || '', /^[a-z0-9-]+$/, tool.name + ' has a stable id');
  }
  const ids = tools.map((tool) => tool.id);
  assert.equal(new Set(ids).size, ids.length, 'ids are unique');
  const tekcut = tools.find((tool) => tool.name.startsWith('TekCut'));
  assert.equal(tekcut.id, 'tekcut');
  assert.deepEqual(tekcut.anchor_aliases, ['tool-tekstudio']);
  // Every other card keeps the anchor its display name gave it before.
  for (const tool of tools) {
    if (tool !== tekcut) assert.equal(tool.id, tool.name.toLowerCase(), tool.name);
  }
  const partial = read('themes/Compendium/layouts/partials/tribe-tools.html');
  assert.equal(partial.includes('.name | lower'), false);
  const htmlPath = path.join(root, 'public', 'tektools', 'index.html');
  if (!fs.existsSync(htmlPath)) return;
  const built = fs.readFileSync(htmlPath, 'utf8');
  const cards = [...built.matchAll(/<article class="?card tool-card"? id="?([^" >]+)"?>/g)].map((m) => m[1]);
  assert.deepEqual(cards, ids.map((id) => 'tool-' + id));
  assert.ok(cards.includes('tool-tekcut'));
  assert.equal(built.includes('tool-tekcut (formerly tekstudio)'), false);
  const card = built.slice(built.search(/id="?tool-tekcut"?/), built.indexOf('</article>', built.search(/id="?tool-tekcut"?/)));
  assert.match(card, /<span id="?tool-tekstudio"? hidden aria-hidden="?true"?>/);
  assert.equal((built.match(/id="?tool-tekstudio"?/g) || []).length, 1);
});

test('card titles are split-colour, every card has its app icon in the header row, and TekCut reads just TekCut', () => {
  const toml = read('data/tools.toml');
  const partial = read('themes/Compendium/layouts/partials/tribe-tools.html');
  const css = read('static/css/village-sections.css');
  assert.equal(toml.includes('formerly TekStudio'), false, 'data/tools.toml still says formerly TekStudio');
  assert.match(toml, /^name = "TekCut"$/m);
  assert.match(partial, /site\.Data\.tools/);
  assert.equal(partial.includes('hugo.Data'), false);
  assert.match(partial, /<div class="tool-card-head">/);
  assert.match(partial, /with \.icon/);
  assert.match(partial, /alt="\{\{ \$tool\.name \}\} app icon"/);
  assert.match(partial, /loading="lazy"/);
  assert.match(partial, /<h3>\{\{ \.name \}\}<\/h3>/, 'plain title fallback');
  assert.match(css, /\.tool-card-head \{[^}]*display: flex/);
  assert.match(css, /\.tool-card-head \{[^}]*justify-content: space-between/);
  assert.match(css, /\.tool-card-icon \{[^}]*border-radius/);
  assert.match(css, /\[data-theme="dark"\] \.tool-card h3\.tool-title-split/);
  const blocks = toml.split(/^\[\[tools\]\]$/m).slice(1);
  assert.equal(blocks.length, 16);
  for (const block of blocks) {
    const id = block.match(/^id = "(.*)"$/m)[1];
    const name = block.match(/^name = "(.*)"$/m)[1];
    const split = JSON.parse(block.match(/^title_split = (.*)$/m)[1]);
    assert.deepEqual(split, ['Tek', name.slice(3)], id);
    assert.equal(split.join(''), name, id);
    const light = JSON.parse(block.match(/^title_colors_light = (.*)$/m)[1]);
    const dark = JSON.parse(block.match(/^title_colors_dark = (.*)$/m)[1]);
    const want = id === 'tekgrab' ? ['#E08A2E', '#D9A441'] : ['#D9A441', '#E5573B'];
    assert.deepEqual(light, want, id);
    assert.deepEqual(dark, want, id);
    for (const [field, size] of [['icon', 128], ['icon_2x', 256]]) {
      const rel = block.match(new RegExp('^' + field + ' = "(.*)"$', 'm'))[1];
      assert.equal(rel.startsWith('/images/tools/icons/' + id), true, rel);
      const file = path.join(root, 'static', rel);
      assert.equal(fs.existsSync(file), true, rel);
      assert.deepEqual(webpSize(fs.readFileSync(file)), [size, size], rel);
    }
  }
  const builtPath = path.join(root, 'public/tektools/index.html');
  if (fs.existsSync(builtPath)) {
    const built = fs.readFileSync(builtPath, 'utf8');
    assert.equal((built.match(/class="?tool-card-icon"?/g) || []).length, 16);
    assert.equal((built.match(/class="?tool-title-split"?/g) || []).length, 16);
    assert.equal(built.includes('ZgotmplZ'), false);
    assert.equal(built.includes('formerly TekStudio'), false);
    assert.match(built, /<span class="?tool-title-first"?>Tek<\/span><span class="?tool-title-second"?>Cut<\/span>/);
    assert.match(built, /id="?tool-tekstudio"? hidden/);
    assert.match(built, /alt="?TekCut app icon"?|alt="TekCut app icon"/);
  }
});
