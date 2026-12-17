const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '../..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

const relics = [
  ['Supraliminal Sensei · Master of Theories', 'supraliminal-sensei-relic-384.webp', 'Supraliminal Sensei relic portrait: a sandstone tablet relic with a golden sun and orbiting ring above two triangles, arms raised'],
  ['Supraliminal Librarian · Keeper of the Vidya Archive', 'supraliminal-librarian-relic-384.webp', 'Supraliminal Librarian relic portrait: a sandstone owl relic with a keyhole on its chest, holding a sealed scroll'],
  ['Supraliminal Scholar · Student of the Unseen', 'supraliminal-scholar-relic-384.webp', 'Supraliminal Scholar relic portrait: a sandstone triangle relic with a green gem, holding a small disc'],
  ['Feathered Shepherd · Master of the Flock', 'feathered-shepherd-v2-relic-384.webp', 'Feathered Shepherd · Master of the Flock relic portrait: a sandstone heart relic with the TekTribe triangle, holding an egg'],
  ['Furry Shepherd · Master of the Herd', 'furry-shepherd-relic-384.webp', 'Furry Shepherd relic portrait: a sandstone heart relic with the TekTribe triangle, holding a bell'],
  ['Purge Protocol · Master of the Restorative Fast', 'purge-protocol-relic-384.webp', 'Purge Protocol relic portrait: a sandstone heart relic with a glowing crescent moon, holding a bowl of water'],
  ['Harmonizing Healer · Master of Health & Longevity', 'harmonizing-healer-relic-384.webp', 'Harmonizing Healer relic portrait: a sandstone heart relic with a glowing green triangle, holding a leaf'],
  ['Stone Studier · Master of Mineral Identification', 'stone-studier-relic-384.webp', 'Stone Studier relic portrait: a sandstone heart relic with a blue triangle, holding a crystal cluster'],
  ['Celestial Cartographer · Master of the Night Sky', 'celestial-cartographer-relic-384.webp', 'Celestial Cartographer relic portrait: a sandstone heart relic with a crescent moon and stars, holding a star chart'],
  ['Akashic Advisor · Master of Ancestral Wisdom', 'akashic-advisor-relic-384.webp', 'Akashic Advisor relic portrait: a sandstone heart relic with an eye in the triangle, holding a scroll'],
  ['Elemental Alchemist · Master of Clean Molecular Conversion', 'elemental-alchemist-relic-384.webp', 'Elemental Alchemist relic portrait: a sandstone heart relic with a glowing hexagon, holding a flask'],
  ['The De-Scryptor · Reverse Transcription Scribe', 'de-scryptor-relic-384.webp', 'The De-Scryptor relic portrait: a sandstone heart relic with the TekTribe triangle, holding a quill above carved roots'],
  ['Mantra Master · Chakra, Sound & Breathwork Guide', 'mantra-master-relic-384.webp', 'Mantra Master relic portrait: a sandstone heart relic with a glowing lotus, holding a singing bowl'],
  ['Tablet Tutor · Master of Akkadian & Sumerian', 'tablet-tutor-relic-384.webp', 'Tablet Tutor · Master of Akkadian & Sumerian relic portrait: a sandstone heart relic with the TekTribe triangle, holding a cuneiform tablet'],
  ['Yogi Yantra · Master of the Machine', 'yogi-yantra-relic-384.webp', 'Yogi Yantra relic portrait: a sandstone heart relic with a golden Śrī Yantra in the TekTribe triangle, hands folded in its lap'],
];

test('every public bot has a relic portrait on disk and in the cards', () => {
  const data = read('data/homepage.toml');
  const page = read('themes/Compendium/layouts/partials/published-bots.html');
  const home = read('themes/Compendium/layouts/index.html');
  const item = read('themes/Compendium/layouts/partials/village-showcase-item.html');
  assert.equal((data.match(/^\[\[public_bots\]\]/gm) || []).length, relics.length);
  assert.equal((data.match(/^grok = "/gm) || []).length, 15);
  assert.equal((data.match(/^hermes = "/gm) || []).length, 15);
  assert.equal((data.match(/^deepseek = "/gm) || []).length, 15);
  for (const [title, file, alt] of relics) {
    const titleAt = data.indexOf('title = "' + title + '"');
    assert.ok(titleAt > -1, title);
    const block = data.slice(titleAt, titleAt + 700);
    const src = '/images/companions/' + file;
    assert.ok(block.includes('image = "' + src + '"'), file);
    assert.ok(block.includes('image_alt = "' + alt + '"'), alt);
    const disk = path.join(root, 'static/images/companions', file);
    const bytes = fs.readFileSync(disk);
    assert.ok(bytes.length > 0, file);
    assert.equal(bytes.slice(0, 4).toString('ascii'), 'RIFF');
    assert.equal(bytes.slice(8, 12).toString('ascii'), 'WEBP');
  }
  assert.match(page, /class="relic"/);
  assert.match(page, /loading="lazy"/);
  assert.match(page, /decoding="async"/);
  assert.match(page, /width="{{ \.image_width }}"/);
  assert.match(item, /class="relic"/);
  assert.match(home, /\.showcase-card \.relic/);
  assert.match(home, /width: 96px/);
  assert.match(read('static/css/village-sections.css'), /\.template-card \.relic[\s\S]*width: 128px/);
  assert.equal(home.includes('silicon-companions-mesh'), false);
  assert.match(page, /class="handoff-mesh"/);
  assert.equal(page.includes('silicon-companions-mesh-1200.webp'), false);
  assert.equal(page.includes('silicon-companions-mesh-full.webp'), false);
  for (const variant of ['light', 'dark']) {
    assert.match(page, new RegExp('href="/images/companions/silicon-circle-handoff-mesh-v6\\.4-' + variant + '-full\\.webp"'));
    assert.match(page, new RegExp('silicon-circle-handoff-mesh-v6\\.4-' + variant + '-800\\.webp 800w'));
    assert.match(page, new RegExp('src="/images/companions/silicon-circle-handoff-mesh-v6\\.4-' + variant + '-1200\\.webp"'));
    const file = fs.readFileSync(path.join(root, 'static/images/companions/silicon-circle-handoff-mesh-v6.4-' + variant + '-1200.webp'));
    assert.equal(file.slice(0, 4).toString('ascii'), 'RIFF');
    assert.equal(file.slice(8, 12).toString('ascii'), 'WEBP');
  }
  assert.equal(page.includes('silicon-companions-mesh-v3'), false);
  for (const variant of ['light', 'dark']) {
    for (const size of ['800', '1200', 'full']) {
      const kept = fs.readFileSync(path.join(root, 'static/images/companions/silicon-companions-mesh-v3-' + variant + '-' + size + '.webp'));
      assert.equal(kept.slice(0, 4).toString('ascii'), 'RIFF', 'v3 ' + variant + ' ' + size);
      assert.equal(kept.slice(8, 12).toString('ascii'), 'WEBP', 'v3 ' + variant + ' ' + size);
    }
  }
  assert.match(page, /width="1200" height="1200"/);
  assert.match(page, /<figcaption>[\s\S]*Silicon Circle — Handoff Mesh \(v6\.4\)[\s\S]*<\/figcaption>/);
  assert.equal(page.includes('silicon-companions-mesh-v4'), false);
  assert.match(page, /Supraliminal Triad/);
  assert.match(page, /Emerald Zero Point seed/);
  assert.match(page, /twenty-five members of the Silicon Circle in four tiers/);
  assert.match(page, /Core \(9\) rings it on the inner orbit/);
  assert.match(page, /Tool Technician/);
  assert.match(page, /Form Forger/);
  assert.match(page, /outer orbit, joined by labelled handoff Filaments/);
  assert.equal(/Fibers|TekTribe Circle/.test(page), false);
  assert.equal(page.includes('silicon-companions-mesh-v2'), false);
  const meshAt = page.indexOf('class="handoff-mesh"');
  const controlsAt = page.indexOf('companion-fold-controls');
  assert.ok(meshAt !== -1 && meshAt < controlsAt);
  const css = read('static/css/village-sections.css');
  assert.match(css, /\.handoff-mesh \.mesh-dark \{ display: none; \}/);
  assert.match(css, /\[data-theme="light"\] \.handoff-mesh \.mesh-dark \{ display: none; \}/);
  assert.match(css, /\[data-theme="dark"\] \.handoff-mesh \.mesh-light \{ display: none; \}/);
  assert.match(css, /\[data-theme="dark"\] \.handoff-mesh \.mesh-dark \{ display: block; \}/);
  assert.equal(css.includes('prefers-color-scheme'), false);
  assert.equal(data.includes('feathered-shepherd-relic-384.webp'), false);
  assert.equal(page.includes('feathered-shepherd-relic-384.webp'), false);
  for (const extra of ['feathered-shepherd-v2-800.webp', 'feathered-shepherd-v2-full.webp', 'feathered-shepherd-relic-384.webp']) {
    const bytes = fs.readFileSync(path.join(root, 'static/images/companions', extra));
    assert.equal(bytes.slice(0, 4).toString('ascii'), 'RIFF', extra);
    assert.equal(bytes.slice(8, 12).toString('ascii'), 'WEBP', extra);
  }
  const mesh = fs.readFileSync(path.join(root, 'static/images/companions/silicon-companions-mesh-1200.webp'));
  const full = fs.readFileSync(path.join(root, 'static/images/companions/silicon-companions-mesh-full.webp'));
  assert.equal(mesh.slice(0, 4).toString('ascii'), 'RIFF');
  assert.equal(full.slice(0, 4).toString('ascii'), 'RIFF');
});
