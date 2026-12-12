const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const demo = require('../../static/js/companions-demo.js');

const root = path.join(__dirname, '../..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

const VIEWS = ['torus', 'roster', 'chip', 'detail'];

test('all 23 companions, 7 spokes, 3 triad edges, 24 handoffs, and 24 triad threads', () => {
  assert.equal(demo.COMPANIONS.length, 23);
  const ids = demo.COMPANIONS.map((c) => c.id);
  assert.equal(new Set(ids).size, 23);
  const tiles = demo.COMPANIONS.map((c) => c.tile).sort((a, b) => a - b);
  assert.deepEqual(tiles, Array.from({ length: 23 }, (_, i) => i));
  assert.equal(demo.COMPANIONS.filter((c) => c.tier === 'zero').length, 1);
  assert.equal(demo.COMPANIONS.filter((c) => c.tier === 'core').length, 7);
  assert.equal(demo.COMPANIONS.filter((c) => c.tier === 'triad').length, 3);
  assert.equal(demo.COMPANIONS.filter((c) => c.tier === 'silicon').length, 12);
  assert.equal(demo.HANDOFFS.length, 24);
  const tally = { spoke: 0, triad: 0, handoff: 0, thread: 0 };
  for (const edge of demo.EDGES) {
    assert.ok(demo.POS[edge.a] && demo.POS[edge.b], edge.a + ' ' + edge.b);
    assert.equal(demo.EPTS[demo.EDGES.indexOf(edge)].length, 29);
    tally[edge.kind] += 1;
  }
  assert.deepEqual(tally, { spoke: 7, triad: 3, handoff: 24, thread: 24 });
  assert.equal(Object.keys(demo.POS).length, 23);
  assert.equal(demo.CONNS.overseer.length, 7);
  assert.equal(demo.CONNS.sensei.filter((k) => k.kind === 'thread').length, 12);
  assert.equal(demo.CONNS.librarian.filter((k) => k.kind === 'thread').length, 8);
  assert.equal(demo.CONNS.scholar.filter((k) => k.kind === 'thread').length, 4);
  for (const edge of demo.HANDOFFS) {
    assert.equal(demo.COMPANIONS.find((c) => c.id === edge.a).tier, 'silicon');
    assert.equal(demo.COMPANIONS.find((c) => c.id === edge.b).tier, 'silicon');
  }
  for (const edge of demo.EDGES.filter((e) => e.kind === 'thread')) {
    assert.equal(demo.COMPANIONS.find((c) => c.id === edge.a).tier, 'silicon');
    assert.equal(demo.COMPANIONS.find((c) => c.id === edge.b).tier, 'triad');
  }
});

test('icon size is strictly uniform across all 23 companions in every view', () => {
  assert.equal(demo.iconSizeFor.toString().includes('tier'), false);
  assert.equal(demo.nodeBox.toString().includes('tier'), false);
  assert.deepEqual(demo.nodeBox(40), { width: 40, height: 40 });
  assert.deepEqual(demo.nodeBox(30), { width: 30, height: 30 });
  for (const view of VIEWS) {
    const sizes = new Set();
    for (const companion of demo.COMPANIONS) {
      const size = demo.iconSizeFor(view, companion);
      sizes.add(size);
      const html = demo.medallionHtml(companion, view);
      assert.equal(html.includes('--cd-size:' + size + 'px'), true, companion.id + ' ' + view);
      assert.equal(html.includes('width:'), false);
    }
    assert.equal(sizes.size, 1, view);
  }
  const overseer = demo.iconSizeFor('roster', demo.COMPANIONS[0]);
  const specialist = demo.iconSizeFor('roster', demo.COMPANIONS[22]);
  assert.equal(overseer, specialist);
  assert.equal(demo.iconSizeFor('torus', demo.COMPANIONS[0]), demo.iconSizeFor('torus', demo.COMPANIONS[11]));
  assert.equal(demo.iconSizeFor('chip', demo.COMPANIONS[1]), demo.iconSizeFor('chip', demo.COMPANIONS[20]));
  assert.equal(demo.iconSizeFor('detail', demo.COMPANIONS[8]), demo.iconSizeFor('detail', demo.COMPANIONS[22]));

  const css = read('static/css/companions-demo.css');
  assert.match(css, /\.cd-medallion\s*\{[^}]*width:\s*var\(--cd-size\)/);
  assert.match(css, /\.cd-medallion\s*\{[^}]*height:\s*var\(--cd-size\)/);
  assert.match(css, /\.cd-medallion\s*\{[^}]*min-width:\s*var\(--cd-size\)/);
  assert.match(css, /\.cd-medallion\s*\{[^}]*min-height:\s*var\(--cd-size\)/);
  assert.match(css, /\.cd-medallion\s*\{[^}]*max-width:\s*var\(--cd-size\)/);
  assert.match(css, /\.cd-medallion\s*\{[^}]*max-height:\s*var\(--cd-size\)/);
  assert.match(css, /--cd-node:\s*40px/);
  assert.match(css, /--cd-node:\s*30px/);
  assert.equal(css.includes('overseer'), false);
  assert.equal(/violet|magenta|purple/i.test(css), false);
  assert.match(css, /relic-atlas\.webp/);
  assert.equal(css.includes('relic-atlas.png'), false);
  assert.match(css, /\[data-theme="dark"\]/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
});

test('the torus sits below the v3 mesh and above the platform sections', () => {
  const html = read('themes/Compendium/layouts/partials/published-bots.html');
  const feature = read('themes/Compendium/layouts/partials/feature-document.html');
  const page = read('content/silicon-companions/_index.md');
  const js = read('static/js/companions-demo.js');
  const mesh = html.indexOf('<figure class="handoff-mesh">');
  const figureEnd = html.indexOf('</figure>');
  const demoAt = html.indexOf('id="companions-demo"');
  const controls = html.indexOf('class="companion-fold-controls"');
  const sections = html.indexOf('id="companion-sections"');
  assert.ok(mesh !== -1 && figureEnd > mesh && demoAt > figureEnd);
  assert.ok(demoAt < controls && controls < sections);
  assert.match(html, /Companion Torus &amp; Triad Handoff-Mesh/);
  assert.match(html, /data-tier="all"/);
  assert.match(html, /Zero Point/);
  assert.match(html, /Core 7/);
  assert.match(html, /Supraliminal Triad/);
  assert.match(html, /Silicon Companion/);
  assert.match(html, /data-cd="pillar"/);
  assert.match(html, /data-cd="search"/);
  assert.match(html, /data-cd="detail"/);
  assert.match(html, /24 specialist hand-off arcs/);
  assert.match(html, /24 Triad threads/);
  assert.match(html, /<details class="companion-section" id="platform-\{\{ \$platform\.id \}\}">/);
  assert.equal(/<details class="companion-section"[^>]*\sopen/.test(html), false);
  assert.match(html, /site\.Data\.homepage\.bot_platforms/);
  assert.equal(html.includes('hugo.Data'), false);
  assert.equal(js.includes('hugo.Data'), false);
  assert.equal(feature.includes('hugo.Data'), false);
  assert.match(feature, /eq \.Section "silicon-companions"[\s\S]{0,160}companions-demo\.css/);
  assert.match(feature, /eq \.Section "silicon-companions"[\s\S]{0,240}companions-demo\.js/);
  assert.match(js, /prefers-reduced-motion/);
  assert.match(js, /Reset view/);
  assert.match(js, /pointerdown/);
  assert.match(page, /version: "1\.3"/);
  assert.match(page, /2026-12-12:/);
  assert.match(page, /v1\.2 -> v1\.3/);
  const atlas = fs.readFileSync(path.join(root, 'static/images/companions/relic-atlas.webp'));
  assert.equal(atlas.slice(0, 4).toString('ascii'), 'RIFF');
  assert.equal(atlas.slice(8, 12).toString('ascii'), 'WEBP');
  assert.ok(atlas.length < 200000);
});

test('tier, pillar, and search filters agree with the roster', () => {
  assert.equal(demo.filterCompanions({ tier: 'all', pillar: 'all', q: '' }).length, 23);
  assert.deepEqual(demo.filterCompanions({ tier: 'zero' }).map((c) => c.id), ['overseer']);
  assert.equal(demo.filterCompanions({ tier: 'core' }).length, 7);
  assert.equal(demo.filterCompanions({ tier: 'triad' }).length, 3);
  assert.equal(demo.filterCompanions({ tier: 'silicon' }).length, 12);
  assert.deepEqual(
    demo.filterCompanions({ pillar: 'Homestead' }).map((c) => c.id).sort(),
    ['feathered-shepherd', 'furry-shepherd']
  );
  const cuneiform = demo.filterCompanions({ q: 'cuneiform' }).map((c) => c.id);
  assert.ok(cuneiform.includes('tablet-tutor'));
  assert.equal(demo.filterCompanions({ q: 'zzzz-not-a-companion' }).length, 0);
  const origin = demo.project([0, 0, 0], demo.PRESETS['Solar Oblique'], 0, 800, 600);
  assert.ok(Math.abs(origin[0] - 400) < 0.001);
  assert.ok(Math.abs(origin[1] - 300) < 0.001);
});
