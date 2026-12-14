/* Companion Torus and roster for /silicon-companions/.
   The Silicon Circle: twenty-five members, one icon size per view. Overseer
   (Apex), Core (9), the Supraliminal Triad, and the twelve Wave 1 specialists
   share that size in the torus, the roster cards, the connection chips, and
   the detail panel. Tiers and the public flag live in data/circle.toml.
   Tier never changes the box. TribeCore hides the Apex and Core (9)
   together. Reduced motion starts the orbit paused; Play still starts it. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { api.mount(); });
    } else {
      api.mount();
    }
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  /* One number per view. Every companion in that view receives it. */
  var ICON = { torus: 40, roster: 56, chip: 24, detail: 112 };

  var PILLAR_COL = {
    'Zero Point': '#7fe0a2',
    'Core (9)': '#e0a85a',
    'Supraliminal Triad': '#ffd36e',
    'Homestead': '#d08a52',
    'Body·Mind·SoL': '#e8b23e',
    'Ancient Record & Language': '#e0663a',
    'Earth & Sky': '#f3cd7a',
    'Matter': '#f0c040',
    'Master of the Machine': '#86c06e'
  };

  var TIER_LABEL = {
    zero: 'Apex · Zero Point',
    core: 'Core (9) · Inner Orbit',
    triad: 'Triad · Mid-Layer Delta',
    silicon: 'Wave 1 · Outer Rim'
  };

  var KIND_LABEL = {
    spoke: 'Zero Point spokes',
    triad: 'Triad Delta',
    handoff: 'Specialist hand-offs',
    thread: 'Specialist ⇄ Triad threads'
  };

  var HELD = 'No 3D proof yet. Sculpted 3D relics for the remaining nine specialists are held pending the Weaver\'s review; the approved 2D relic portrait is shown here.';
  var V01 = 'Form Forger style proof v01 (10 Dec 2026): about 7.8k triangles, 4 × 1024 px textures, Khronos validator 0 errors. Proof only, not a final.';

  var COMPANIONS = [
    { id: 'overseer', name: 'Overseer', title: 'Overseer · Strategic Apex', tier: 'zero', pillar: 'Zero Point', tile: 0, role: 'Strategic apex: direction and approval.', desc: 'Sits on the emerald Zero Point (~532 nm) at the eye of the torus. Core (9) orbits around it, each joined by a spoke.', pipeline: 'Form Forger Overseer companion proof v01 (10 Dec 2026): proof GLB 848 KB (meshopt), validator 0 errors. Built in the same pass as the OG Relic (Æ) v02 proof. Proofs only, not finals.' },
    { id: 'compendium-scribe', name: 'Compendium Scribe', title: 'Compendium Scribe · Thread Architect', tier: 'core', pillar: 'Core (9)', tile: 1, role: 'Lore and narrative; writes the Compendium\'s threads.', desc: 'Inner orbit, left side, between Supraliminal Librarian and Supraliminal Sensei.' },
    { id: 'visual-director', name: 'Visual Director', title: 'Visual Director · Creative Studio Architect', tier: 'core', pillar: 'Core (9)', tile: 2, role: 'Concept art, renders and TekTribe visual and multimedia work.', desc: 'Inner orbit, top of the ring, on the side facing Supraliminal Sensei.' },
    { id: 'audio-alchemist', name: 'Audio Alchemist', title: 'Audio Alchemist · Sovereign Music & Audio', tier: 'core', pillar: 'Core (9)', tile: 3, role: 'Sound and sovereign music.', desc: 'Inner orbit, upper left, on the side facing Supraliminal Sensei.' },
    { id: 'game-engineer', name: 'Game Engineer', title: 'Game Engineer · Immersive Reality Weaver', tier: 'core', pillar: 'Core (9)', tile: 4, role: 'Builds the Tribe\'s interactive surfaces.', desc: 'The TekTribe Trainer PWA (back-burnered), game design, creature assets and interactive Compendium experiences. Inner orbit, right side, facing Supraliminal Scholar.' },
    { id: 'web-architect', name: 'Web Architect', title: 'Web Architect · Digital Sanctuary Weaver', tier: 'core', pillar: 'Core (9)', tile: 5, role: 'overseer.ae and hosting.', desc: 'Inner orbit, lower right, on the side facing Supraliminal Scholar.' },
    { id: 'archive-weaver', name: 'Archive Weaver', title: 'Archive Weaver · The TekTribe Keeper', tier: 'core', pillar: 'Core (9)', tile: 6, role: 'Keeper of the Akashic Record; runs the Oracle and its ingestion.', desc: 'Inner orbit, lower left, on the side facing Supraliminal Librarian.' },
    { id: 'void-runner', name: 'Void Runner', title: 'Void Runner · Seeker of the Ancient Record', tier: 'core', pillar: 'Core (9)', tile: 7, role: 'Seeker of the Ancient Record.', desc: 'Inner orbit, lower left, on the side facing Supraliminal Librarian.' },
    { id: 'tool-technician', name: 'Tool Technician', title: 'Tool Technician · Open-source TekTools', tier: 'core', pillar: 'Core (9)', tile: 23, role: 'Builds, versions and maintains the open-source TekTools (MIT): desktop apps, CLI utilities and installers.', desc: 'Source of truth for tool versions, release links, assets and SHA-256 values on /tektools/. Inner orbit, bottom of the ring, between Supraliminal Scholar and Supraliminal Librarian.' },
    { id: 'form-forger', name: 'Form Forger', title: 'Form Forger · 3D Modeling & Design Architect', tier: 'core', pillar: 'Core (9)', tile: 24, role: 'Turns TekTribe design ideas into finished, doctrine-true 3D models in open formats.', desc: 'Hands finished models to Visual Director and Game Engineer. Inner orbit, upper right, on the side facing Supraliminal Sensei.' },
    { id: 'sensei', name: 'Supraliminal Sensei', title: 'Supraliminal Sensei · Master of Theories', tier: 'triad', pillar: 'Supraliminal Triad', tile: 8, role: 'Master vertex · Synthesis.', desc: 'Apex of the Delta. Synthesizes, discerns and teaches theoretical frameworks. Threads reach every specialist cluster.' },
    { id: 'librarian', name: 'Supraliminal Librarian', title: 'Supraliminal Librarian · Keeper of the Vidya Archive', tier: 'triad', pillar: 'Supraliminal Triad', tile: 9, role: 'Keeper vertex · Provenance.', desc: 'Lower-left vertex of the Delta. Hunts down, catalogs, verifies and cross-references sources for the Ancient Text and Living Systems clusters.' },
    { id: 'scholar', name: 'Supraliminal Scholar', title: 'Supraliminal Scholar · Student of the Unseen', tier: 'triad', pillar: 'Supraliminal Triad', tile: 10, role: 'Experimenter vertex · Experiment.', desc: 'Lower-right vertex of the Delta. Runs thought experiments and mathematical or numerical tests for the Empirical cluster.' },
    { id: 'yogi-yantra', name: 'Yogi Yantra', title: 'Yogi Yantra · Master of the Machine', tier: 'silicon', pillar: 'Master of the Machine', tile: 11, cluster: 'Empirical', role: 'A machine-mastery guide.', desc: 'For a machine to master or protect, the body included. Carries its own legend pillar, Master of the Machine.', pipeline: HELD },
    { id: 'stone-studier', name: 'Stone Studier', title: 'Stone Studier', tier: 'silicon', pillar: 'Earth & Sky', tile: 12, cluster: 'Empirical', role: 'A mineral and stone identification guide.', desc: 'Identifies rocks, minerals, gems and fossils, with safe home tests.', pipeline: HELD },
    { id: 'elemental-alchemist', name: 'Elemental Alchemist', title: 'Elemental Alchemist', tier: 'silicon', pillar: 'Matter', tile: 13, cluster: 'Empirical', role: 'A clean molecular conversion guide.', desc: 'Maps and compares clean molecular conversion pathways, with stoichiometry and toxicity tradeoffs.', pipeline: V01 + ' Proof GLB 764 KB.' },
    { id: 'celestial-cartographer', name: 'Celestial Cartographer', title: 'Celestial Cartographer', tier: 'silicon', pillar: 'Earth & Sky', tile: 14, cluster: 'Empirical', role: 'A night-sky guide.', desc: 'What is in the night sky, and when and where to look, computed for a place and date.', pipeline: V01 + ' Proof GLB 654 KB.' },
    { id: 'tablet-tutor', name: 'Tablet Tutor', title: 'Tablet Tutor', tier: 'silicon', pillar: 'Ancient Record & Language', tile: 15, cluster: 'Ancient Text', role: 'An Akkadian and Sumerian tutor.', desc: 'Teaches cuneiform signs, grammar and vocabulary in short, spaced lessons.', pipeline: HELD },
    { id: 'the-descryptor', name: 'The De-Scryptor', title: 'The De-Scryptor', tier: 'silicon', pillar: 'Ancient Record & Language', tile: 16, cluster: 'Ancient Text', role: 'A word-and-script lineage guide.', desc: 'Decomposes a word, phrase, script or symbol backward to its earliest roots and sound values.', pipeline: HELD },
    { id: 'akashic-advisor', name: 'Akashic Advisor', title: 'Akashic Advisor', tier: 'silicon', pillar: 'Ancient Record & Language', tile: 17, cluster: 'Ancient Text', role: 'An ancient-text guide.', desc: 'Unpacks ancient texts across literal, inner-practice and cosmological layers, keeping Record and Reading apart.', pipeline: HELD },
    { id: 'mantra-master', name: 'Mantra Master', title: 'Mantra Master', tier: 'silicon', pillar: 'Body·Mind·SoL', tile: 18, cluster: 'Living Systems', role: 'A mantra and breathwork guide.', desc: 'Keeps a sourced mantra library and guides short breath-and-mantra sessions. Gives no medical advice.', pipeline: HELD },
    { id: 'purge-protocol', name: 'Purge Protocol', title: 'Purge Protocol', tier: 'silicon', pillar: 'Body·Mind·SoL', tile: 19, cluster: 'Living Systems', role: 'A restorative fasting guide.', desc: 'Plans, runs and breaks a fast or cleanse, with a safety screen and refeeding plan.', pipeline: HELD },
    { id: 'harmonizing-healer', name: 'Harmonizing Healer', title: 'Harmonizing Healer', tier: 'silicon', pillar: 'Body·Mind·SoL', tile: 20, cluster: 'Living Systems', role: 'A health and longevity guide.', desc: 'Turns a health, wellness or longevity goal into a sourced home protocol, checked against a health profile.', pipeline: V01 + ' Proof GLB 790 KB.' },
    { id: 'furry-shepherd', name: 'Furry Shepherd', title: 'Furry Shepherd', tier: 'silicon', pillar: 'Homestead', tile: 21, cluster: 'Living Systems', role: 'A herd care guide.', desc: 'Care for goats, sheep, cattle, alpacas and llamas.', pipeline: HELD },
    { id: 'feathered-shepherd', name: 'Feathered Shepherd', title: 'Feathered Shepherd', tier: 'silicon', pillar: 'Homestead', tile: 22, cluster: 'Living Systems', role: 'A flock care guide.', desc: 'Care for homestead poultry and pigeons.', pipeline: HELD }
  ];

  var BY = {};
  for (var ci = 0; ci < COMPANIONS.length; ci++) BY[COMPANIONS[ci].id] = COMPANIONS[ci];

  var H = [
    ['feathered-shepherd', 'furry-shepherd', 'mixed homestead', true, 'The user also keeps goats, sheep, cattle, alpacas or llamas', 'The user also keeps chickens, ducks, geese, turkeys, quail, guinea fowl or pigeons'],
    ['feathered-shepherd', 'stone-studier', 'strange stone / grit', false, 'A strange stone, pebble or grit turns up in the coop, run or gizzard grit supply', ''],
    ['feathered-shepherd', 'harmonizing-healer', 'eggs for people / sick bird', true, 'The user wants a human diet or health protocol built around eggs', 'The question is about a sick or struggling bird, an egg dip or coop care'],
    ['furry-shepherd', 'harmonizing-healer', 'milk for people / sick animal', true, 'The user wants a human diet or health protocol built around milk', 'The question is about a sick or struggling goat, sheep, cow, alpaca or llama'],
    ['purge-protocol', 'harmonizing-healer', 'general protocol / structured fast', true, 'The user wants a general health, longevity or supplement protocol beyond the fast', 'The user wants a structured fast or cleanse with a safety screen and refeeding plan'],
    ['purge-protocol', 'mantra-master', 'breath & mantra', false, 'A fast turns inward and the user wants breath or mantra practice', ''],
    ['harmonizing-healer', 'mantra-master', 'chakra mantra / body & wellness', true, 'The user asks for chakra mantras or breath-with-sound practice', 'A breath or sound practice raises a body, wellness or longevity question'],
    ['purge-protocol', 'celestial-cartographer', 'moon-timed fast', false, 'The user wants a fast timed to a Moon phase, equinox or solstice', ''],
    ['purge-protocol', 'akashic-advisor', 'fasting texts', false, 'The user wants the primary text behind a tradition of fasting or purification', ''],
    ['harmonizing-healer', 'akashic-advisor', 'ancient texts / remedies', true, 'The user wants an ancient text or verse decoded', 'A text names a remedy or practice the user wants turned into a home protocol'],
    ['harmonizing-healer', 'elemental-alchemist', 'chemistry / medical advice', true, 'The user asks about conversion chemistry, phytoremediation or phytoextraction', 'A question turns to medical or clinical advice'],
    ['harmonizing-healer', 'stone-studier', 'stone ID / stone wellness', true, 'The user wants to know what a healing stone, jade roller or mineral actually is before use', 'The user wants to use a stone for wellness (rollers, sauna, immersion)'],
    ['tablet-tutor', 'the-descryptor', 'word & sign lineage / learn cuneiform', true, 'The user wants a word\'s roots beyond Akkadian and Sumerian, or how a sign evolved across writing systems', 'The user wants to learn to read cuneiform or study Akkadian or Sumerian grammar'],
    ['akashic-advisor', 'tablet-tutor', 'learn cuneiform', false, 'A Mesopotamian passage the user wants to read in the original language', ''],
    ['akashic-advisor', 'the-descryptor', 'script lineage / unpack text', true, 'A term or script in a text needs its root and glyph lineage traced', 'The user wants a whole verse, passage or ritual text unpacked rather than a word'],
    ['akashic-advisor', 'mantra-master', 'practice the breath / unpack the source', true, 'A text describes a breath or mantra practice the user wants to actually practice', 'The user wants a full source passage unpacked beyond the library entry'],
    ['mantra-master', 'the-descryptor', 'syllable lineage', false, 'The user wants a seed syllable\'s script and sound lineage traced across writing systems', ''],
    ['akashic-advisor', 'celestial-cartographer', 'sky events / texts in depth', true, 'A text names a sky event (a rising, conjunction or eclipse) the user wants computed for a place and date', 'The user wants an ancient text interpreted in depth'],
    ['celestial-cartographer', 'mantra-master', 'breath & mantra', false, 'The user wants guided breath or mantra practice under the sky', ''],
    ['celestial-cartographer', 'stone-studier', 'meteorite / shower dates', true, 'The user has a suspected meteorite in hand', 'A suspected meteorite raises the question of which shower or fireball it might belong to'],
    ['elemental-alchemist', 'stone-studier', 'unknown ore / extract or convert', true, 'A feedstock, ore or specimen of unknown identity', 'The user asks how a mineral could be extracted, converted or upcycled'],
    ['yogi-yantra', 'mantra-master', 'breath & mantra', false, '', ''],
    ['yogi-yantra', 'harmonizing-healer', 'health protocols', false, '', ''],
    ['yogi-yantra', 'purge-protocol', 'fasts', false, '', '']
  ];

  var HANDOFFS = [];
  for (var hi = 0; hi < H.length; hi++) {
    HANDOFFS.push({
      a: H[hi][0],
      b: H[hi][1],
      label: H[hi][2],
      both: H[hi][3],
      kind: 'handoff',
      ta: H[hi][4] || undefined,
      tb: H[hi][5] || undefined
    });
  }

  var CORE_IDS = ['compendium-scribe', 'visual-director', 'audio-alchemist', 'game-engineer', 'web-architect', 'archive-weaver', 'void-runner', 'tool-technician', 'form-forger'];
  var THREAD_MAP = {
    Empirical: ['scholar', 'sensei'],
    'Ancient Text': ['librarian', 'sensei'],
    'Living Systems': ['sensei', 'librarian']
  };

  var EDGES = [];
  for (var si = 0; si < CORE_IDS.length; si++) {
    EDGES.push({ a: 'overseer', b: CORE_IDS[si], label: 'Overseer ⇄ Core spoke', both: true, kind: 'spoke' });
  }
  EDGES.push({ a: 'sensei', b: 'librarian', label: 'synthesis ⇄ provenance', both: true, kind: 'triad' });
  EDGES.push({ a: 'librarian', b: 'scholar', label: 'provenance ⇄ experiment', both: true, kind: 'triad' });
  EDGES.push({ a: 'scholar', b: 'sensei', label: 'experiment ⇄ synthesis', both: true, kind: 'triad' });
  for (var ei = 0; ei < HANDOFFS.length; ei++) EDGES.push(HANDOFFS[ei]);
  for (var ti = 0; ti < COMPANIONS.length; ti++) {
    var spec = COMPANIONS[ti];
    if (!spec.cluster) continue;
    var ends = THREAD_MAP[spec.cluster];
    for (var te = 0; te < ends.length; te++) {
      EDGES.push({ a: spec.id, b: ends[te], label: spec.cluster + ' thread', both: true, kind: 'thread' });
    }
  }

  function connsOf(id) {
    var out = [];
    for (var i = 0; i < EDGES.length; i++) {
      var e = EDGES[i];
      if (e.a === id) out.push({ other: e.b, label: e.label, kind: e.kind, dir: e.both ? 'both' : 'out', trigger: e.ta });
      else if (e.b === id) out.push({ other: e.a, label: e.label, kind: e.kind, dir: e.both ? 'both' : 'in', trigger: e.both ? e.tb : e.ta });
    }
    return out;
  }

  var CONNS = {};
  for (var ki = 0; ki < COMPANIONS.length; ki++) CONNS[COMPANIONS[ki].id] = connsOf(COMPANIONS[ki].id);

  var PILLARS = ['Zero Point', 'Core (9)', 'Supraliminal Triad', 'Homestead', 'Body·Mind·SoL', 'Ancient Record & Language', 'Earth & Sky', 'Matter', 'Master of the Machine'];

  function iconSizeFor(view, companion) {
    if (!companion || typeof companion.id !== 'string' || !companion.id) throw new Error('companion required');
    if (!Object.prototype.hasOwnProperty.call(ICON, view)) throw new Error('unknown view');
    return ICON[view];
  }

  function nodeBox(size) {
    var n = Number(size);
    return { width: n, height: n };
  }

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function ringOf(c) {
    return PILLAR_COL[c.pillar] || '#e0a85a';
  }

  function medallionHtml(c, view) {
    var size = iconSizeFor(view, c);
    var row = Math.floor(c.tile / 5);
    var col = c.tile % 5;
    return '<span class="cd-medallion" style="--cd-size:' + size + 'px;--cd-x:' + (-col * size) + 'px;--cd-y:' + (-row * size) + 'px;--cd-ring:' + ringOf(c) + '" aria-hidden="true"></span>';
  }

  function isTribeCore(companion) {
    return !!companion && (companion.tier === 'zero' || companion.tier === 'core');
  }

  function tribeCoreOn(state) {
    return !state || state.tribecore !== false;
  }

  function filterCompanions(state) {
    var tier = state && state.tier ? state.tier : 'all';
    var pillar = state && state.pillar ? state.pillar : 'all';
    var q = String(state && state.q ? state.q : '').trim().toLowerCase();
    var out = [];
    for (var i = 0; i < COMPANIONS.length; i++) {
      var c = COMPANIONS[i];
      if (tier !== 'all' && c.tier !== tier) continue;
      if (!tribeCoreOn(state) && isTribeCore(c)) continue;
      if (pillar !== 'all' && c.pillar !== pillar) continue;
      if (q) {
        var hay = [c.name, c.title, c.role, c.desc, c.pillar, c.cluster || ''];
        var links = visibleConnections(c.id, state);
        for (var j = 0; j < links.length; j++) {
          hay.push(BY[links[j].other].name);
          hay.push(links[j].label);
        }
        if (hay.join(' ').toLowerCase().indexOf(q) === -1) continue;
      }
      out.push(c);
    }
    return out;
  }

  function visibleEdges(state) {
    if (tribeCoreOn(state)) return EDGES;
    var out = [];
    for (var i = 0; i < EDGES.length; i++) {
      var edge = EDGES[i];
      if (isTribeCore(BY[edge.a]) || isTribeCore(BY[edge.b])) continue;
      out.push(edge);
    }
    return out;
  }

  function visibleConnections(id, state) {
    var links = CONNS[id] || [];
    if (tribeCoreOn(state)) return links;
    var out = [];
    for (var i = 0; i < links.length; i++) {
      if (isTribeCore(BY[links[i].other])) continue;
      out.push(links[i]);
    }
    return out;
  }

  function selectionAfterTribeCore(selectedId, state) {
    var visible = filterCompanions(state || {});
    for (var i = 0; i < visible.length; i++) {
      if (visible[i].id === selectedId) return selectedId;
    }
    var selected = BY[selectedId];
    if (selected && isTribeCore(selected) && !tribeCoreOn(state)) {
      return visible.length ? visible[0].id : null;
    }
    return selectedId || null;
  }

  function initialOrbitPlaying(reducedMotion) {
    return !reducedMotion;
  }

  function playControlDisabled() {
    return false;
  }

  function orbitStep(playing, dt) {
    return playing ? dt * 0.05 : 0;
  }

  function afterPlayClick(playing) {
    return { play: !playing, disabled: playControlDisabled() };
  }

  /* Core (9) on the inner orbit, 40 degrees apart, in the order of the
     Silicon Circle handoff mesh v6.2 (Visual Director at the top). */
  var CORE_ANG = {
    'visual-director': -90,
    'form-forger': -50,
    'game-engineer': -10,
    'web-architect': 30,
    'tool-technician': 70,
    'archive-weaver': 110,
    'void-runner': 150,
    'compendium-scribe': 190,
    'audio-alchemist': 230
  };
  var RING_ORDER = ['yogi-yantra', 'stone-studier', 'elemental-alchemist', 'celestial-cartographer', 'tablet-tutor', 'the-descryptor', 'akashic-advisor', 'mantra-master', 'purge-protocol', 'harmonizing-healer', 'furry-shepherd', 'feathered-shepherd'];
  var RIM_R = 10.5;

  function rad(d) { return (d * Math.PI) / 180; }

  var POS = { overseer: [0, 0, 0] };
  for (var pi = 0; pi < CORE_IDS.length; pi++) {
    var ang = rad(CORE_ANG[CORE_IDS[pi]]);
    POS[CORE_IDS[pi]] = [3.2 * Math.cos(ang), 0, 3.2 * Math.sin(ang)];
  }
  var TRI_POS = [['sensei', -90], ['librarian', 150], ['scholar', 30]];
  for (var tpi = 0; tpi < TRI_POS.length; tpi++) {
    var ta = rad(TRI_POS[tpi][1]);
    POS[TRI_POS[tpi][0]] = [6.6 * Math.cos(ta), 0.9, 6.6 * Math.sin(ta)];
  }
  for (var ri = 0; ri < RING_ORDER.length; ri++) {
    var ra = rad(-75 + 30 * ((2 + ri) % 12));
    POS[RING_ORDER[ri]] = [RIM_R * Math.cos(ra), 0, RIM_R * Math.sin(ra)];
  }

  function bez(a, c, b, t) {
    var u = 1 - t;
    return [
      u * u * a[0] + 2 * u * t * c[0] + t * t * b[0],
      u * u * a[1] + 2 * u * t * c[1] + t * t * b[1],
      u * u * a[2] + 2 * u * t * c[2] + t * t * b[2]
    ];
  }

  function edgePts(e) {
    var a = POS[e.a];
    var b = POS[e.b];
    var m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
    var c = m;
    if (e.kind === 'thread') c = [m[0], m[1] + 1.2, m[2]];
    if (e.kind === 'handoff') {
      var r = Math.hypot(m[0], m[2]);
      var dx = 0;
      var dz = 0;
      if (r > 0.05) {
        dx = m[0] / r;
        dz = m[2] / r;
      } else {
        var L = Math.hypot(b[0] - a[0], b[2] - a[2]);
        dx = -(b[2] - a[2]) / L;
        dz = (b[0] - a[0]) / L;
      }
      var rc = Math.max(r * 1.1, 2 * 9.9 - r);
      c = [dx * rc, 1.4 + (RIM_R - r) * 0.12, dz * rc];
    }
    var out = [];
    for (var i = 0; i <= 28; i++) out.push(bez(a, c, b, i / 28));
    return out;
  }

  var EPTS = [];
  for (var ep = 0; ep < EDGES.length; ep++) EPTS.push(edgePts(EDGES[ep]));

  var FIELD = (function () {
    var loops = [];
    var Rm = 5.4;
    var rm = 5.0;
    var k;
    var i;
    for (k = 0; k < 16; k++) {
      var ph = (2 * Math.PI * k) / 16;
      var pts = [];
      for (i = 0; i <= 48; i++) {
        var t = (2 * Math.PI * i) / 48;
        var rr = Rm + rm * Math.cos(t);
        pts.push([rr * Math.cos(ph), 0.75 * rm * Math.sin(t), rr * Math.sin(ph)]);
      }
      loops.push(pts);
    }
    var cuts = [0, Math.PI / 2, -Math.PI / 2, Math.PI * 0.8, -Math.PI * 0.8];
    for (k = 0; k < cuts.length; k++) {
      var rr2 = Rm + rm * Math.cos(cuts[k]);
      var y = 0.75 * rm * Math.sin(cuts[k]);
      var ring = [];
      for (i = 0; i <= 64; i++) {
        var ph2 = (2 * Math.PI * i) / 64;
        ring.push([rr2 * Math.cos(ph2), y, rr2 * Math.sin(ph2)]);
      }
      loops.push(ring);
    }
    return loops;
  })();

  var PRESETS = {
    'Solar Oblique': { yaw: 0.35, pitch: 0.62, dist: 30, panX: 0, panY: 0 },
    'Top-Down Torus': { yaw: 0, pitch: 1.53, dist: 31, panX: 0, panY: 0 },
    'Triad Focus': { yaw: 0, pitch: 0.95, dist: 19, panX: 0, panY: 0 }
  };

  function project(p, cam, spin, w, h) {
    var cs = Math.cos(cam.yaw + spin);
    var sn = Math.sin(cam.yaw + spin);
    var x1 = p[0] * cs - p[2] * sn;
    var z1 = p[0] * sn + p[2] * cs;
    var y1 = p[1];
    var cp = Math.cos(cam.pitch);
    var sp = Math.sin(cam.pitch);
    var y2 = y1 * cp + z1 * sp;
    var z2 = -y1 * sp + z1 * cp;
    var zc = Math.max(z2 + cam.dist, 0.6);
    var f = (Math.min(w, h) * 1.1) / zc;
    return [w / 2 + cam.panX + x1 * f, h / 2 + cam.panY - y2 * f, zc];
  }

  function mount() {
    var rootEl = document.getElementById('companions-demo');
    if (!rootEl || rootEl.getAttribute('data-cd-ready') === '1') return;
    rootEl.setAttribute('data-cd-ready', '1');

    var state = { tier: 'all', pillar: 'all', q: '', sel: 'overseer', tribecore: true };
    var stage = rootEl.querySelector('[data-cd="stage"]');
    var canvas = rootEl.querySelector('[data-cd="canvas"]');
    var nodesEl = rootEl.querySelector('[data-cd="nodes"]');
    var roster = rootEl.querySelector('[data-cd="roster"]');
    var detail = rootEl.querySelector('[data-cd="detail"]');
    var countEl = rootEl.querySelector('[data-cd="count"]');
    var emptyEl = rootEl.querySelector('[data-cd="empty"]');
    var live = rootEl.querySelector('[data-cd="live"]');
    var search = rootEl.querySelector('[data-cd="search"]');
    var pillarSelect = rootEl.querySelector('[data-cd="pillar"]');
    var ctx = canvas.getContext('2d');
    var motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    function motionOK() { return !motionQuery.matches; }

    var toggles = { field: true, arcs: true, delta: true, labels: true, tribecore: true, play: initialOrbitPlaying(motionQuery.matches) };
    var cam = { yaw: PRESETS['Solar Oblique'].yaw, pitch: PRESETS['Solar Oblique'].pitch, dist: PRESETS['Solar Oblique'].dist, panX: 0, panY: 0 };
    var target = null;
    var vel = { yaw: 0, pitch: 0 };
    var moved = false;
    var dragging = false;
    var panning = false;
    var pointers = {};
    var pinch0 = 0;
    var downX = 0;
    var downY = 0;
    var spin = 0;
    var time = 0;
    var last = 0;
    var raf = 0;
    var running = false;
    var icon = ICON.torus;
    var nodeButtons = {};

    for (var n = 0; n < COMPANIONS.length; n++) {
      (function (c) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cd-node';
        btn.setAttribute('data-pick', c.id);
        btn.title = c.title;
        btn.setAttribute('aria-label', c.name + ', ' + c.role);
        btn.innerHTML = medallionHtml(c, 'torus') + '<span class="cd-node-label">' + esc(c.name.replace('Supraliminal ', '')) + '</span>';
        btn.addEventListener('click', function () {
          if (!moved) select(c.id, 'torus');
        });
        nodesEl.appendChild(btn);
        nodeButtons[c.id] = btn;
      })(COMPANIONS[n]);
    }

    function layoutIcons() {
      var raw = parseFloat(window.getComputedStyle(stage).getPropertyValue('--cd-node'));
      icon = raw && raw === raw ? raw : ICON.torus;
      var box = nodeBox(icon);
      for (var i = 0; i < COMPANIONS.length; i++) {
        var c = COMPANIONS[i];
        var btn = nodeButtons[c.id];
        btn.style.width = box.width + 'px';
        btn.style.height = box.height + 'px';
        var med = btn.querySelector('.cd-medallion');
        var row = Math.floor(c.tile / 5);
        var col = c.tile % 5;
        med.style.setProperty('--cd-size', box.width + 'px');
        med.style.setProperty('--cd-x', (-col * box.width) + 'px');
        med.style.setProperty('--cd-y', (-row * box.width) + 'px');
      }
    }

    function cssVar(name, fallback) {
      var value = window.getComputedStyle(rootEl).getPropertyValue(name).trim();
      return value || fallback;
    }

    function palette() {
      var dark = document.documentElement.getAttribute('data-theme') === 'dark';
      return {
        dark: dark,
        bg: cssVar('--cd-bg', dark ? '#140c07' : '#f7f1e4'),
        gold: cssVar('--cd-gold', dark ? '#ffd36e' : '#8a6410'),
        amber: cssVar('--cd-amber', dark ? '#e0a85a' : '#8b6f47'),
        thread: cssVar('--cd-thread', dark ? '#f2c46a' : '#a07828'),
        field: cssVar('--cd-field', dark ? '#f0b850' : '#b8893a'),
        dot: cssVar('--cd-dot', dark ? '#f3cd7a' : '#8a6410'),
        glow0: cssVar('--cd-glow-0', 'rgba(0,0,0,0)'),
        glow1: cssVar('--cd-glow-1', 'rgba(0,0,0,0)'),
        glow2: cssVar('--cd-glow-2', 'rgba(0,0,0,0)'),
        seed0: cssVar('--cd-seed-0', 'rgba(74,124,89,0.4)'),
        seed1: cssVar('--cd-seed-1', 'rgba(74,124,89,0.16)'),
        seed2: cssVar('--cd-seed-2', 'rgba(74,124,89,0)')
      };
    }

    function edgeColor(e, pal) {
      if (e.kind === 'spoke') return pal.amber;
      if (e.kind === 'triad') return pal.gold;
      if (e.kind === 'thread') return pal.thread;
      return ringOf(BY[e.a]);
    }

    function draw() {
      if (!ctx) return;
      var w = stage.clientWidth;
      var h = stage.clientHeight;
      if (w < 2 || h < 2) return;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var bw = Math.max(1, Math.round(w * dpr));
      var bh = Math.max(1, Math.round(h * dpr));
      if (canvas.width !== bw || canvas.height !== bh) {
        canvas.width = bw;
        canvas.height = bh;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;
      ctx.setLineDash([]);
      var pal = palette();
      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, w, h);
      var P = function (p) { return project(p, cam, spin, w, h); };
      var o0 = P([0, 0, 0]);
      var f0 = (Math.min(w, h) * 1.1) / o0[2];
      if (f0 < 1) return;
      var warm = ctx.createRadialGradient(o0[0], o0[1], 0, o0[0], o0[1], f0 * 13);
      warm.addColorStop(0, pal.glow0);
      warm.addColorStop(0.6, pal.glow1);
      warm.addColorStop(1, pal.glow2);
      ctx.fillStyle = warm;
      ctx.fillRect(0, 0, w, h);

      function stroke(pts) {
        ctx.beginPath();
        for (var i = 0; i < pts.length; i++) {
          if (i === 0) ctx.moveTo(pts[i][0], pts[i][1]);
          else ctx.lineTo(pts[i][0], pts[i][1]);
        }
        ctx.stroke();
      }
      function along(pts, fr) {
        var x = Math.max(0, Math.min(0.9999, fr)) * (pts.length - 1);
        var i = Math.floor(x);
        var t = x - i;
        return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t];
      }
      function dot(q, r, col, a) {
        ctx.globalAlpha = a;
        ctx.fillStyle = col;
        ctx.shadowColor = col;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(q[0], q[1], r, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      var animate = !!toggles.play;
      if (toggles.field) {
        ctx.lineWidth = 1;
        ctx.strokeStyle = pal.field;
        for (var fk = 0; fk < FIELD.length; fk++) {
          var pp = [];
          for (var fi = 0; fi < FIELD[fk].length; fi++) pp.push(P(FIELD[fk][fi]));
          ctx.globalAlpha = fk < 16 ? (pal.dark ? 0.13 : 0.28) : (pal.dark ? 0.1 : 0.22);
          stroke(pp);
          if (animate && fk < 16) dot(along(pp, ((time * 0.08 + fk / 16) % 1)), 1.8, pal.dot, 0.6);
        }
      }

      var seed = ctx.createRadialGradient(o0[0], o0[1], 0, o0[0], o0[1], f0 * 2.2);
      seed.addColorStop(0, pal.seed0);
      seed.addColorStop(0.4, pal.seed1);
      seed.addColorStop(1, pal.seed2);
      ctx.globalAlpha = 1;
      ctx.fillStyle = seed;
      ctx.beginPath();
      ctx.arc(o0[0], o0[1], f0 * 2.2, 0, Math.PI * 2);
      ctx.fill();

      var near = {};
      if (state.sel) near[state.sel] = true;
      for (var e = 0; e < EDGES.length; e++) {
        var edge = EDGES[e];
        if (!tribeCoreOn(state) && (isTribeCore(BY[edge.a]) || isTribeCore(BY[edge.b]))) continue;
        var on = edge.kind === 'spoke' || (edge.kind === 'handoff' ? toggles.arcs : toggles.delta);
        if (!on) continue;
        var hot = edge.a === state.sel || edge.b === state.sel;
        if (hot) { near[edge.a] = true; near[edge.b] = true; }
        var projected = [];
        for (var pti = 0; pti < EPTS[e].length; pti++) projected.push(P(EPTS[e][pti]));
        var col = edgeColor(edge, pal);
        ctx.strokeStyle = col;
        ctx.setLineDash(edge.kind === 'thread' ? [3, 5] : []);
        ctx.lineWidth = edge.kind === 'triad' ? 3.2 : edge.kind === 'handoff' ? (hot ? 2.2 : 1.3) : hot ? 2 : 1.1;
        ctx.globalAlpha = hot ? 0.95 : edge.kind === 'triad' ? 0.55 : (pal.dark ? 0.16 : 0.42);
        if (edge.kind === 'triad') { ctx.shadowColor = pal.gold; ctx.shadowBlur = 12; }
        stroke(projected);
        ctx.shadowBlur = 0;
        ctx.setLineDash([]);
        if (animate && (hot || edge.kind === 'triad')) {
          var sp = 0.22 + (e % 5) * 0.03;
          var fr = (time * sp + e * 0.137) % 1;
          dot(along(projected, fr), 2.6, col, 0.95);
          if (edge.both) dot(along(projected, 1 - fr), 2.6, col, 0.95);
        }
      }

      var order = [];
      for (var id in nodeButtons) {
        if (Object.prototype.hasOwnProperty.call(nodeButtons, id)) order.push({ id: id, q: P(POS[id]) });
      }
      order.sort(function (a, b) { return b.q[2] - a.q[2]; });
      for (var rank = 0; rank < order.length; rank++) {
        var node = order[rank];
        var el = nodeButtons[node.id];
        if (!tribeCoreOn(state) && isTribeCore(BY[node.id])) {
          el.hidden = true;
          el.setAttribute('aria-hidden', 'true');
          el.tabIndex = -1;
          el.classList.remove('is-selected');
          el.setAttribute('aria-pressed', 'false');
          continue;
        }
        el.hidden = false;
        if (el.getAttribute('aria-hidden') === 'true') el.removeAttribute('aria-hidden');
        if (el.tabIndex === -1) el.tabIndex = 0;
        var box = nodeBox(icon);
        el.style.transform = 'translate(' + (node.q[0] - box.width / 2).toFixed(1) + 'px,' + (node.q[1] - box.height / 2).toFixed(1) + 'px)';
        el.style.zIndex = String(10 + rank);
        el.style.opacity = near[node.id] ? '1' : '0.42';
        el.classList.toggle('is-selected', node.id === state.sel);
        var pressed = node.id === state.sel ? 'true' : 'false';
        if (el.getAttribute('aria-pressed') !== pressed) el.setAttribute('aria-pressed', pressed);
      }
    }

    function needsLoop() {
      if (dragging) return true;
      if (toggles.play) return true;
      if (motionOK() && target) return true;
      if (motionOK() && (Math.abs(vel.yaw) > 0.0001 || Math.abs(vel.pitch) > 0.0001)) return true;
      return false;
    }

    function frame(now) {
      raf = 0;
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
      last = now;
      if (toggles.play) {
        time += dt;
        spin += orbitStep(true, dt);
      }
      if (target && motionOK()) {
        var k = 1 - Math.pow(0.002, dt);
        cam.yaw += (target.yaw - cam.yaw) * k;
        cam.pitch += (target.pitch - cam.pitch) * k;
        cam.dist += (target.dist - cam.dist) * k;
        cam.panX += (target.panX - cam.panX) * k;
        cam.panY += (target.panY - cam.panY) * k;
        if (Math.abs(target.yaw - cam.yaw) + Math.abs(target.pitch - cam.pitch) + Math.abs(target.dist - cam.dist) < 0.002) target = null;
      } else if (!dragging && motionOK()) {
        cam.yaw += vel.yaw;
        cam.pitch = Math.min(1.55, Math.max(0.05, cam.pitch + vel.pitch));
        vel.yaw *= 0.93;
        vel.pitch *= 0.9;
      }
      draw();
      if (needsLoop()) {
        running = true;
        raf = window.requestAnimationFrame(frame);
      } else {
        running = false;
      }
    }

    function ensureLoop() {
      if (running) return;
      if (!needsLoop()) return;
      running = true;
      last = 0;
      raf = window.requestAnimationFrame(frame);
    }

    function go(name) {
      vel.yaw = 0;
      vel.pitch = 0;
      var preset = PRESETS[name];
      if (!preset) return;
      if (!motionOK()) {
        cam.yaw = preset.yaw;
        cam.pitch = preset.pitch;
        cam.dist = preset.dist;
        cam.panX = preset.panX;
        cam.panY = preset.panY;
        target = null;
        draw();
        return;
      }
      target = { yaw: preset.yaw, pitch: preset.pitch, dist: preset.dist, panX: preset.panX, panY: preset.panY };
      ensureLoop();
    }

    function resetView() {
      cam.panX = 0;
      cam.panY = 0;
      go('Solar Oblique');
    }

    function zoomBy(k) {
      target = null;
      cam.dist = Math.min(70, Math.max(9, cam.dist * k));
      draw();
    }

    function pointerVals() {
      var out = [];
      for (var key in pointers) if (Object.prototype.hasOwnProperty.call(pointers, key)) out.push(pointers[key]);
      return out;
    }

    function onDown(e) {
      if (e.pointerType === 'mouse' && e.button !== 0 && e.button !== 2) return;
      var fresh = pointerVals().length === 0;
      pointers[String(e.pointerId)] = { x: e.clientX, y: e.clientY };
      dragging = true;
      panning = e.button === 2 || e.shiftKey;
      if (fresh) {
        moved = false;
        downX = e.clientX;
        downY = e.clientY;
      }
      target = null;
      vel.yaw = 0;
      vel.pitch = 0;
      var vals = pointerVals();
      if (vals.length === 2) {
        pinch0 = Math.hypot(vals[0].x - vals[1].x, vals[0].y - vals[1].y);
        moved = true;
      }
      try { stage.setPointerCapture(e.pointerId); } catch (err) { /* capture is optional */ }
      ensureLoop();
    }

    function onMove(e) {
      var key = String(e.pointerId);
      var prev = pointers[key];
      if (!dragging || !prev) return;
      var dx = e.clientX - prev.x;
      var dy = e.clientY - prev.y;
      pointers[key] = { x: e.clientX, y: e.clientY };
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 4) moved = true;
      var vals = pointerVals();
      if (vals.length >= 2) {
        moved = true;
        var d = Math.hypot(vals[0].x - vals[1].x, vals[0].y - vals[1].y);
        if (pinch0 > 0 && d > 0) cam.dist = Math.min(70, Math.max(9, cam.dist * (pinch0 / d)));
        pinch0 = d;
        return;
      }
      if (panning) {
        cam.panX += dx;
        cam.panY += dy;
        return;
      }
      vel.yaw = dx * 0.006;
      vel.pitch = dy * 0.005;
      cam.yaw += vel.yaw;
      cam.pitch = Math.min(1.55, Math.max(0.05, cam.pitch + vel.pitch));
    }

    function onUp(e) {
      delete pointers[String(e.pointerId)];
      if (pointerVals().length === 0) {
        dragging = false;
        panning = false;
      }
    }

    stage.addEventListener('pointerdown', onDown);
    stage.addEventListener('pointermove', onMove);
    stage.addEventListener('pointerup', onUp);
    stage.addEventListener('pointercancel', onUp);
    stage.addEventListener('wheel', function (e) {
      e.preventDefault();
      var dy = e.deltaY;
      if (e.deltaMode === 1) dy *= 16;
      if (e.deltaMode === 2) dy *= 48;
      zoomBy(1 + Math.max(-0.3, Math.min(0.3, dy * 0.001)));
    }, { passive: false });
    stage.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    stage.addEventListener('keydown', function (e) {
      if (e.target !== stage) return;
      if (e.key === 'ArrowLeft') { cam.yaw -= 0.08; target = null; }
      else if (e.key === 'ArrowRight') { cam.yaw += 0.08; target = null; }
      else if (e.key === 'ArrowUp') { cam.pitch = Math.min(1.55, cam.pitch + 0.06); target = null; }
      else if (e.key === 'ArrowDown') { cam.pitch = Math.max(0.05, cam.pitch - 0.06); target = null; }
      else if (e.key === '+' || e.key === '=') zoomBy(0.85);
      else if (e.key === '-' || e.key === '_') zoomBy(1.18);
      else if (e.key === '0' || e.key === 'Home') { resetView(); return; }
      else return;
      e.preventDefault();
      draw();
    });

    function makeToggle(key, labelFor) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'cd-pill';
      function sync() {
        b.textContent = labelFor(toggles[key]);
        b.setAttribute('aria-pressed', toggles[key] ? 'true' : 'false');
      }
      sync();
      b.addEventListener('click', function () {
        if (key === 'play') {
          var nextPlay = afterPlayClick(toggles.play);
          toggles.play = nextPlay.play;
          b.disabled = nextPlay.disabled;
        } else {
          toggles[key] = !toggles[key];
        }
        sync();
        if (key === 'labels') stage.classList.toggle('is-labels-off', !toggles.labels);
        if (key === 'tribecore') {
          state.tribecore = toggles.tribecore;
          var nextId = selectionAfterTribeCore(state.sel, state);
          if (nextId !== state.sel) {
            if (nextId) select(nextId, 'tribecore');
            else {
              state.sel = null;
              renderRoster();
              renderDetail();
              writeStatus();
              if (live) live.textContent = 'No companion focused';
            }
          } else {
            renderRoster();
            renderDetail();
            writeStatus();
          }
        }
        draw();
        ensureLoop();
      });
      return b;
    }

    function makeAction(label, aria, fn) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'cd-pill';
      b.textContent = label;
      if (aria) b.setAttribute('aria-label', aria);
      b.addEventListener('click', fn);
      return b;
    }

    var tools = rootEl.querySelector('[data-cd="torus-tools"]');
    var rowA = document.createElement('div');
    rowA.className = 'cd-toolbar';
    var rowB = document.createElement('div');
    rowB.className = 'cd-toolbar';
    rowA.appendChild(makeToggle('field', function () { return 'Toroidal field'; }));
    rowA.appendChild(makeToggle('arcs', function () { return 'Hand-off arcs'; }));
    rowA.appendChild(makeToggle('delta', function () { return 'Triad Delta'; }));
    rowA.appendChild(makeToggle('labels', function () { return 'Labels'; }));
    rowA.appendChild(makeToggle('tribecore', function () { return 'TribeCore'; }));
    var playBtn = makeToggle('play', function (on) { return on ? 'Pause' : 'Play'; });
    rowA.appendChild(playBtn);
    var presetNames = ['Solar Oblique', 'Top-Down Torus', 'Triad Focus'];
    for (var pn = 0; pn < presetNames.length; pn++) {
      (function (name) {
        rowB.appendChild(makeAction(name, name + ' view', function () { go(name); }));
      })(presetNames[pn]);
    }
    rowB.appendChild(makeAction('Reset view', 'Reset view', resetView));
    rowB.appendChild(makeAction('+', 'Zoom in', function () { zoomBy(0.85); }));
    rowB.appendChild(makeAction('−', 'Zoom out', function () { zoomBy(1.18); }));
    tools.appendChild(rowA);
    tools.appendChild(rowB);

    function syncMotion() {
      playBtn.disabled = playControlDisabled();
      playBtn.textContent = toggles.play ? 'Pause' : 'Play';
      playBtn.setAttribute('aria-pressed', toggles.play ? 'true' : 'false');
      stage.classList.toggle('is-labels-off', !toggles.labels);
      draw();
      ensureLoop();
    }
    if (motionQuery.addEventListener) motionQuery.addEventListener('change', syncMotion);
    else if (motionQuery.addListener) motionQuery.addListener(syncMotion);

    if (typeof window.ResizeObserver === 'function') {
      new window.ResizeObserver(function () {
        layoutIcons();
        draw();
      }).observe(stage);
    } else {
      window.addEventListener('resize', function () { layoutIcons(); draw(); });
    }
    new MutationObserver(function () { draw(); }).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', 'class']
    });

    for (var opt = 0; opt < PILLARS.length; opt++) {
      var option = document.createElement('option');
      option.value = PILLARS[opt];
      option.textContent = PILLARS[opt];
      pillarSelect.appendChild(option);
    }

    function syncTiers() {
      var buttons = rootEl.querySelectorAll('[data-tier]');
      for (var i = 0; i < buttons.length; i++) {
        buttons[i].setAttribute('aria-pressed', buttons[i].getAttribute('data-tier') === state.tier ? 'true' : 'false');
      }
    }

    function tag(text, color) {
      return '<span class="cd-tag" style="color:' + esc(color) + '">' + esc(text) + '</span>';
    }

    function tierTag(c) {
      var text = c.tier === 'silicon' ? c.pillar : TIER_LABEL[c.tier].split(' · ')[0];
      return tag(text, ringOf(c));
    }

    function renderRoster() {
      var list = filterCompanions(state);
      var html = [];
      for (var i = 0; i < list.length; i++) {
        var c = list[i];
        var active = c.id === state.sel;
        html.push('<button type="button" class="cd-card' + (active ? ' is-selected' : '') + '" data-pick="' + esc(c.id) + '" aria-pressed="' + (active ? 'true' : 'false') + '"' + (active ? ' style="border-color:' + ringOf(c) + '"' : '') + '>');
        html.push(medallionHtml(c, 'roster'));
        html.push('<span class="cd-card-body"><span class="cd-card-name">' + esc(c.name) + '</span>');
        html.push('<span class="cd-card-role">' + esc(c.role) + '</span>');
        html.push('<span class="cd-card-meta">' + tierTag(c) + '<span class="cd-links">' + visibleConnections(c.id, state).length + ' links</span></span></span></button>');
      }
      roster.innerHTML = html.join('');
      var universe = filterCompanions({ tier: 'all', pillar: 'all', q: '', tribecore: state.tribecore });
      countEl.textContent = list.length + ' of ' + universe.length + ' shown';
      if (list.length === 0) {
        emptyEl.hidden = false;
        emptyEl.textContent = 'Nothing matches “' + state.q + '”. Clear the search or pick another tier.';
      } else {
        emptyEl.hidden = true;
        emptyEl.textContent = '';
      }
    }

    function renderDetail() {
      if (!state.sel || !BY[state.sel]) {
        detail.innerHTML = '<p class="cd-outside">No companion is focused.</p>';
        return;
      }
      var c = BY[state.sel];
      var list = filterCompanions(state);
      var shown = false;
      for (var s = 0; s < list.length; s++) if (list[s].id === c.id) shown = true;
      var html = [];
      html.push('<div class="cd-detail-card">');
      if (!shown) {
        html.push('<p class="cd-outside">This companion is outside the current filter. <button type="button" class="cd-pill" data-clear="1">Show all companions</button></p>');
      }
      html.push('<div class="cd-detail-head">');
      html.push(medallionHtml(c, 'detail'));
      html.push('<div class="cd-detail-id"><h3>' + esc(c.title) + '</h3>');
      html.push('<div class="cd-tier-line">' + esc(TIER_LABEL[c.tier]) + '</div>');
      html.push('<div class="cd-card-meta">' + tag(c.pillar, ringOf(c)));
      if (c.cluster) html.push(tag(c.cluster + ' cluster', cssVar('--cd-dim', '#7a6548')));
      html.push('</div></div></div>');
      html.push('<p class="cd-role">' + esc(c.role) + '</p>');
      html.push('<p class="cd-desc">' + esc(c.desc) + '</p>');
      var conns = visibleConnections(c.id, state);
      html.push('<p class="cd-kicker">Active hand-off connections · ' + conns.length + '</p>');
      var kinds = ['spoke', 'triad', 'handoff', 'thread'];
      for (var kd = 0; kd < kinds.length; kd++) {
        var group = [];
        for (var ck = 0; ck < conns.length; ck++) if (conns[ck].kind === kinds[kd]) group.push(conns[ck]);
        if (!group.length) continue;
        html.push('<div class="cd-kind">' + esc(KIND_LABEL[kinds[kd]]) + '</div><div class="cd-chips">');
        for (var g = 0; g < group.length; g++) {
          var link = group[g];
          var other = BY[link.other];
          var arrow = link.dir === 'both' ? '⇄' : link.dir === 'out' ? '→' : '←';
          var title = link.trigger ? ' title="' + esc(link.trigger) + '"' : '';
          var extra = link.kind === 'handoff' ? ' · ' + link.label : '';
          html.push('<button type="button" class="cd-chip" data-pick="' + esc(other.id) + '"' + title + '>');
          html.push(medallionHtml(other, 'chip'));
          html.push('<span class="cd-chip-text">' + arrow + ' ' + esc(other.name) + esc(extra) + '</span></button>');
        }
        html.push('</div>');
      }
      if (c.pipeline) {
        html.push('<div class="cd-pipeline"><div class="cd-kicker">3D relic pipeline</div><p class="cd-desc">' + esc(c.pipeline) + '</p></div>');
      }
      html.push('</div>');
      detail.innerHTML = html.join('');
    }

    function writeStatus() {
      var status = rootEl.querySelector('[data-cd="status"]');
      if (!state.sel || !BY[state.sel]) {
        status.textContent = 'No companion focused · drag to orbit, Shift or right-drag to pan, wheel or pinch to zoom';
        return;
      }
      var c = BY[state.sel];
      status.innerHTML = 'Focused: <span class="cd-focus-name">' + esc(c.name) + '</span> · ' + visibleConnections(c.id, state).length + ' links · drag to orbit, Shift or right-drag to pan, wheel or pinch to zoom';
    }

    function select(id, source) {
      if (!BY[id]) return;
      if (!tribeCoreOn(state) && isTribeCore(BY[id])) return;
      state.sel = id;
      renderRoster();
      renderDetail();
      writeStatus();
      if (live) live.textContent = 'Focused ' + BY[id].name;
      draw();
      ensureLoop();
      if (source === 'roster') {
        var node = nodeButtons[id];
        if (node) node.setAttribute('aria-pressed', 'true');
      }
    }

    function clearFilters() {
      state.tier = 'all';
      state.pillar = 'all';
      state.q = '';
      if (search) search.value = '';
      if (pillarSelect) pillarSelect.value = 'all';
      syncTiers();
      renderRoster();
      renderDetail();
    }

    rootEl.querySelector('.cd-tiers').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-tier]');
      if (!btn) return;
      state.tier = btn.getAttribute('data-tier');
      syncTiers();
      renderRoster();
      renderDetail();
    });
    pillarSelect.addEventListener('change', function () {
      state.pillar = pillarSelect.value;
      renderRoster();
      renderDetail();
    });
    search.addEventListener('input', function () {
      state.q = search.value;
      renderRoster();
      renderDetail();
    });
    roster.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-pick]');
      if (!btn || !roster.contains(btn)) return;
      select(btn.getAttribute('data-pick'), 'roster');
    });
    detail.addEventListener('click', function (e) {
      var clear = e.target.closest('[data-clear]');
      if (clear && detail.contains(clear)) { clearFilters(); return; }
      var btn = e.target.closest('[data-pick]');
      if (!btn || !detail.contains(btn)) return;
      select(btn.getAttribute('data-pick'), 'detail');
    });

    layoutIcons();
    syncMotion();
    syncTiers();
    select('overseer', 'init');
  }

  return {
    ICON: ICON,
    COMPANIONS: COMPANIONS,
    HANDOFFS: HANDOFFS,
    EDGES: EDGES,
    THREAD_MAP: THREAD_MAP,
    CONNS: CONNS,
    PILLARS: PILLARS,
    POS: POS,
    EPTS: EPTS,
    PRESETS: PRESETS,
    connsOf: connsOf,
    iconSizeFor: iconSizeFor,
    nodeBox: nodeBox,
    medallionHtml: medallionHtml,
    filterCompanions: filterCompanions,
    isTribeCore: isTribeCore,
    visibleEdges: visibleEdges,
    visibleConnections: visibleConnections,
    selectionAfterTribeCore: selectionAfterTribeCore,
    initialOrbitPlaying: initialOrbitPlaying,
    playControlDisabled: playControlDisabled,
    orbitStep: orbitStep,
    afterPlayClick: afterPlayClick,
    project: project,
    mount: mount
  };
});
