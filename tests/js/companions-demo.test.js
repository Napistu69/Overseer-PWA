const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const demo = require('../../static/js/companions-demo.js');

const root = path.join(__dirname, '../..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

const VIEWS = ['torus', 'roster', 'chip', 'detail'];

test('v6.4 Silicon Circle: 25 members + Covenant Counsellor, 13 pillars, and 144 Filaments across 13 layers', () => {
  assert.equal(demo.COMPANIONS.length, 26);
  const ids = demo.COMPANIONS.map((c) => c.id);
  assert.equal(new Set(ids).size, 26);
  const circleTiles = demo.COMPANIONS.filter((c) => c.tier !== 'covenant').map((c) => c.tile).sort((a, b) => a - b);
  assert.deepEqual(circleTiles, Array.from({ length: 25 }, (_, i) => i));
  assert.equal(demo.COMPANIONS.filter((c) => c.tier === 'apex').length, 1);
  assert.equal(demo.COMPANIONS.filter((c) => c.tier === 'core').length, 9);
  assert.equal(demo.COMPANIONS.filter((c) => c.tier === 'triad').length, 3);
  assert.equal(demo.COMPANIONS.filter((c) => c.tier === 'covenant').length, 1);
  assert.equal(demo.COMPANIONS.filter((c) => c.tier === 'wave1').length, 12);
  assert.equal(demo.HANDOFFS.length, 24);
  assert.equal(demo.EDGES.length, 144);
  assert.equal(demo.KINDS.length, 13);

  const expectedCounts = {
    spoke: 9, apexCC: 1, apexTriad: 3, apexWave1: 12,
    ccTriad: 3, ccCore: 5, ccWave1: 5, triad: 3,
    triadCore: 13, core: 17, coreWave1: 25, thread: 24, handoff: 24,
  };
  assert.deepEqual(demo.KCOUNT, expectedCounts);

  for (const edge of demo.EDGES) {
    assert.ok(demo.POS[edge.a] && demo.POS[edge.b], edge.a + ' ' + edge.b);
    assert.equal(demo.EPTS[demo.EDGES.indexOf(edge)].length, 29);
  }
  assert.equal(Object.keys(demo.POS).length, 26);

  // Covenant Counsellor at Triad Delta centroid [0, 0.9, 0], directly above Overseer [0, 0, 0]
  const ccPos = demo.POS['covenant-counsellor'];
  assert.ok(Math.abs(ccPos[0]) < 1e-9);
  assert.ok(Math.abs(ccPos[1] - 0.9) < 1e-9);
  assert.ok(Math.abs(ccPos[2]) < 1e-9);

  // Locked v6.4 pillar colors & Yogi Yantra on Master of the Machines
  assert.equal(demo.PILLARS.length, 13);
  assert.equal(demo.PILLAR_COL['Zero Point'], '#528756');
  assert.equal(demo.ringOf(demo.COMPANIONS.find((c) => c.id === 'overseer')), '#8ab57e');
  assert.equal(demo.PILLAR_COL['Chronicle & Archive'], '#bd9a5c');
  assert.equal(demo.PILLAR_COL['Creative Studio'], '#bc724b');
  assert.equal(demo.PILLAR_COL['Digital Sanctuary'], '#71928e');
  assert.equal(demo.PILLAR_COL['Forge & Fabrication'], '#806a59');
  assert.equal(demo.COMPANIONS.find((c) => c.id === 'yogi-yantra').pillar, 'Master of the Machines');
  assert.equal(demo.COMPANIONS.find((c) => c.id === 'covenant-counsellor').pillar, 'Master of the Mutual Mesh');

  const coreAngles = demo.COMPANIONS.filter((c) => c.tier === 'core').map((c) => (Math.atan2(demo.POS[c.id][2], demo.POS[c.id][0]) * 180) / Math.PI).map((a) => (a + 360) % 360).sort((a, b) => a - b);
  for (let i = 1; i < coreAngles.length; i++) assert.ok(Math.abs(coreAngles[i] - coreAngles[i - 1] - 40) < 0.01, 'Core inner orbit at 40 degree spacing');

  assert.equal(demo.CONNS.overseer.filter((k) => k.kind === 'spoke').length, 9);
  assert.equal(demo.CONNS.sensei.filter((k) => k.kind === 'thread').length, 12);
  assert.equal(demo.CONNS.librarian.filter((k) => k.kind === 'thread').length, 8);
  assert.equal(demo.CONNS.scholar.filter((k) => k.kind === 'thread').length, 4);
  for (const edge of demo.HANDOFFS) {
    assert.equal(demo.COMPANIONS.find((c) => c.id === edge.a).tier, 'wave1');
    assert.equal(demo.COMPANIONS.find((c) => c.id === edge.b).tier, 'wave1');
  }
  for (const edge of demo.EDGES.filter((e) => e.kind === 'thread')) {
    assert.equal(demo.COMPANIONS.find((c) => c.id === edge.a).tier, 'wave1');
    assert.equal(demo.COMPANIONS.find((c) => c.id === edge.b).tier, 'triad');
  }
});

test('icon size is strictly uniform across all 26 entries in every view', () => {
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
  assert.match(css, /covenant-counsellor-relic-384\.webp/);
  assert.equal(css.includes('relic-atlas.png'), false);
  assert.match(css, /\[data-theme="dark"\]/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
});

test('the torus sits below the v6.4 Silicon Circle mesh and above the platform sections', () => {
  const html = read('themes/Compendium/layouts/partials/published-bots.html');
  const feature = read('themes/Compendium/layouts/partials/feature-document.html');
  const page = read('content/silicon-companions/_index.md');
  const js = read('static/js/companions-demo.js');
  const mesh = html.indexOf('<figure class="handoff-mesh"');
  const figureEnd = html.indexOf('</figure>');
  const demoAt = html.indexOf('id="companions-demo"');
  const controls = html.indexOf('class="companion-fold-controls"');
  const sections = html.indexOf('id="companion-sections"');
  assert.ok(mesh !== -1 && figureEnd > mesh && demoAt > figureEnd);
  assert.ok(demoAt < controls && controls < sections);
  assert.match(html, /Companion Torus &amp; Triad Handoff-Mesh \(v6\.4\)/);
  assert.match(html, /data-tier="all"/);
  assert.match(html, /range \$circle\.tiers \}\}/);
  assert.match(html, /data-tier="\{\{ \.js_tier \}\}">\{\{ \.label \}\}/);
  assert.match(html, /site\.Data\.circle/);
  assert.match(html, /144 Filaments across 13 layers/);
  assert.match(html, /data-mesh-mode="dark"/);
  assert.match(html, /data-mesh-mode="light"/);
  assert.equal(/Core 7|Core Eight|TekTribe Circle/i.test(html + js), false);
  assert.match(html, /data-cd="pillar"/);
  assert.match(html, /data-cd="search"/);
  assert.match(html, /data-cd="detail"/);
  assert.match(html, /data-cd="layers"/);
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
  assert.match(page, /version: "1\.6"/);
  assert.match(page, /v1\.5 -> v1\.6/);
  assert.match(page, /2026-12-17:/);
  assert.match(page, /TribeCore/);
  assert.match(js, /TribeCore/);
  assert.match(js, /tribecore: true/);
  for (const name of ['relic-atlas.webp', 'relic-atlas-v6.4.webp', 'covenant-counsellor-relic-384.webp']) {
    const file = fs.readFileSync(path.join(root, 'static/images/companions', name));
    assert.equal(file.slice(0, 4).toString('ascii'), 'RIFF', name);
    assert.equal(file.slice(8, 12).toString('ascii'), 'WEBP', name);
    assert.ok(file.length < 200000, name);
  }
});

test('tier, pillar, and search filters agree with the roster', () => {
  assert.equal(demo.filterCompanions({ tier: 'all', pillar: 'all', q: '' }).length, 26);
  assert.deepEqual(demo.filterCompanions({ tier: 'apex' }).map((c) => c.id), ['overseer']);
  assert.equal(demo.filterCompanions({ tier: 'core' }).length, 9);
  assert.equal(demo.filterCompanions({ tier: 'triad' }).length, 3);
  assert.deepEqual(demo.filterCompanions({ tier: 'covenant' }).map((c) => c.id), ['covenant-counsellor']);
  assert.equal(demo.filterCompanions({ tier: 'wave1' }).length, 12);
  assert.deepEqual(
    demo.filterCompanions({ pillar: 'Homestead' }).map((c) => c.id).sort(),
    ['feathered-shepherd', 'furry-shepherd']
  );
  assert.deepEqual(
    demo.filterCompanions({ pillar: 'Digital Sanctuary' }).map((c) => c.id).sort(),
    ['game-engineer', 'web-architect']
  );
  assert.deepEqual(
    demo.filterCompanions({ pillar: 'Master of the Machines' }).map((c) => c.id),
    ['yogi-yantra']
  );
  assert.deepEqual(
    demo.filterCompanions({ pillar: 'Master of the Mutual Mesh' }).map((c) => c.id),
    ['covenant-counsellor']
  );
  const cuneiform = demo.filterCompanions({ q: 'cuneiform' }).map((c) => c.id);
  assert.ok(cuneiform.includes('tablet-tutor'));
  assert.equal(demo.filterCompanions({ q: 'zzzz-not-a-companion' }).length, 0);
  const origin = demo.project([0, 0, 0], demo.PRESETS['Solar Oblique'], 0, 800, 600);
  assert.ok(Math.abs(origin[0] - 400) < 0.001);
  assert.ok(Math.abs(origin[1] - 300) < 0.001);
});

test('TribeCore on keeps all 26 and off leaves the 15 public companions at one icon size', () => {
  const on = demo.filterCompanions({ tier: 'all', pillar: 'all', q: '', tribecore: true });
  const off = demo.filterCompanions({ tier: 'all', pillar: 'all', q: '', tribecore: false });
  assert.equal(on.length, 26);
  assert.equal(off.length, 15);
  assert.equal(off.filter((c) => c.tier === 'triad').length, 3);
  assert.equal(off.filter((c) => c.tier === 'wave1').length, 12);
  assert.equal(off.some((c) => demo.isTribeCore(c)), false);
  assert.equal(on.filter((c) => demo.isTribeCore(c)).length, 11);
  const offEdges = demo.visibleEdges({ tribecore: false });
  assert.equal(offEdges.some((e) => e.kind === 'spoke'), false);
  assert.equal(offEdges.length, 3 + 24 + 24);
  for (const edge of offEdges) {
    const a = demo.COMPANIONS.find((c) => c.id === edge.a);
    const b = demo.COMPANIONS.find((c) => c.id === edge.b);
    assert.equal(demo.isTribeCore(a) || demo.isTribeCore(b), false);
  }
  assert.equal(demo.visibleEdges({ tribecore: true }).length, 144);
  assert.equal(demo.visibleEdges({ tribecore: true, layers: demo.defaultLayers() }).length, 9 + 1 + 3 + 17 + 24 + 24);
  assert.equal(demo.visibleConnections('overseer', { tribecore: true }).length, 25);
  assert.equal(demo.visibleConnections('overseer', { tribecore: false }).length, 0);
  const offState = { tier: 'all', pillar: 'all', q: '', tribecore: false };
  assert.equal(demo.selectionAfterTribeCore('overseer', offState), 'sensei');
  assert.equal(demo.selectionAfterTribeCore('covenant-counsellor', offState), 'sensei');
  assert.equal(demo.selectionAfterTribeCore('scholar', offState), 'scholar');
  assert.equal(demo.selectionAfterTribeCore('yogi-yantra', { tier: 'wave1', pillar: 'all', q: '', tribecore: false }), 'yogi-yantra');
  assert.equal(demo.selectionAfterTribeCore('overseer', { tier: 'core', pillar: 'all', q: '', tribecore: false }), null);
  assert.equal(demo.selectionAfterTribeCore('overseer', { tier: 'all', pillar: 'all', q: '', tribecore: true }), 'overseer');
});

test('an explicit Play click starts the orbit even when reduced motion is on', () => {
  assert.equal(demo.initialOrbitPlaying(true), false);
  assert.equal(demo.initialOrbitPlaying(false), true);
  assert.equal(demo.playControlDisabled(), false);
  const started = demo.afterPlayClick(false);
  assert.equal(started.play, true);
  assert.equal(started.disabled, false);
  assert.ok(demo.orbitStep(started.play, 0.016) > 0);
  const paused = demo.afterPlayClick(true);
  assert.equal(paused.play, false);
  assert.equal(paused.disabled, false);
  assert.equal(demo.orbitStep(paused.play, 0.016), 0);
  const js = read('static/js/companions-demo.js');
  assert.equal(/playBtn\.disabled\s*=\s*true/.test(js), false);
  assert.equal(/key === 'play' && !motionOK\(\)/.test(js), false);
  assert.match(js, /initialOrbitPlaying\(motionQuery\.matches\)/);
  assert.match(js, /orbitStep\(true, dt\)/);
  assert.match(js, /afterPlayClick\(toggles\.play\)/);
  assert.match(js, /playBtn\.disabled = playControlDisabled\(\)/);
});
