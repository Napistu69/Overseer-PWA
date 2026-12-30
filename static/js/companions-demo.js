/* Silicon Circle interactive torus and roster (v6.4) on /silicon-companions/.
   Ported from Game Engineer's approved v6.4 Silicon Circle Page:
   - 25 Silicon Circle members + Covenant Counsellor at Triad Delta center ([0, 0.9, 0])
   - 13 pillars with locked Apex & Core colors + green Yogi Yantra on Master of the Machines
   - All 144 Filaments across 13 toggleable tier-pair layers
   - Uniform icon size per view (--cd-size); tier never changes portrait size.
   - Light and dark site themes + inline v6.4 Handoff Mesh Cream/Dark toggle. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.TekTribeCompanionsDemo = factory();
    if (typeof document !== 'undefined') {
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', root.TekTribeCompanionsDemo.mount);
      } else {
        root.TekTribeCompanionsDemo.mount();
      }
    }
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var ICON = { torus: 40, roster: 56, chip: 24, detail: 112 };
  var CC_ID = 'covenant-counsellor';
  var ZERO_POINT_HI = '#8ab57e';
  var MACHINE_COL = '#86c06e';
  var CC_COL = '#6fc7b0';

  var PILLAR_COL = {
    'Zero Point': '#528756',
    'Chronicle & Archive': '#bd9a5c',
    'Creative Studio': '#bc724b',
    'Digital Sanctuary': '#71928e',
    'Forge & Fabrication': '#806a59',
    'Supraliminal Triad': '#ffd36e',
    'Master of the Mutual Mesh': CC_COL,
    'Master of the Machines': MACHINE_COL,
    'Homestead': '#d08a52',
    'Body·Mind·SoL': '#e8b23e',
    'Ancient Record & Language': '#e0663a',
    'Earth & Sky': '#f3cd7a',
    'Matter': '#f0c040'
  };

  var PILLARS = [
    'Zero Point',
    'Chronicle & Archive',
    'Creative Studio',
    'Digital Sanctuary',
    'Forge & Fabrication',
    'Supraliminal Triad',
    'Master of the Mutual Mesh',
    'Master of the Machines',
    'Homestead',
    'Body·Mind·SoL',
    'Ancient Record & Language',
    'Earth & Sky',
    'Matter'
  ];

  var TINT_KEY = {
    'Zero Point': 'zero-point',
    'Chronicle & Archive': 'chronicle-archive',
    'Creative Studio': 'creative-studio',
    'Digital Sanctuary': 'digital-sanctuary',
    'Forge & Fabrication': 'forge-fabrication',
    'Master of the Machines': 'machines',
    'Master of the Mutual Mesh': 'mutual-mesh'
  };

  var TIER_LABEL = {
    apex: 'Apex · Zero Point',
    core: 'Core (9) · inner orbit',
    triad: 'Supraliminal Triad · Delta',
    covenant: 'Own position · center of the Triad Delta, directly above Overseer',
    wave1: 'Wave 1 · outer orbit'
  };

  var HELD = "No 3D proof yet. Sculpted 3D relics for the remaining nine Wave 1 members are held pending the Weaver's review; the approved 2D relic portrait is shown here.";
  var V01 = "Form Forger style proof v01 (10 Dec 2026): about 7.8k triangles, 4 × 1024 px textures, Khronos validator 0 errors. Proof only, not a final.";
  
  var COMPANIONS = [
    { id: "overseer", name: "Overseer", title: "Overseer · Strategic Apex", tier: "apex", pillar: "Zero Point", tile: 0, role: "Strategic apex: direction and approval.", desc: "Apex of the Tek Torus, on the emerald Zero Point (~532 nm) at the eye of the torus. The nine Core members orbit it on the inner orbit, each joined by a spoke Filament.", pipeline: "Form Forger Overseer proof v01 (10 Dec 2026): proof GLB 848 KB (meshopt), validator 0 errors. Built in the same pass as the OG Relic (Æ) v02 proof. Proofs only, not finals." },
    { id: "compendium-scribe", name: "Compendium Scribe", title: "Compendium Scribe · Thread Architect", tier: "core", pillar: "Chronicle & Archive", tile: 1, role: "Lore and narrative: writes the Threads.", desc: "Sends thread briefs with visual requirements to Visual Director, narration scripts to Audio Alchemist, and approved content to Web Architect." },
    { id: "visual-director", name: "Visual Director", title: "Visual Director · Creative Studio Architect", tier: "core", pillar: "Creative Studio", tile: 2, role: "Concept art, renders and TekTribe visual and multimedia work.", desc: "Syncs beat grids and section maps with Audio Alchemist, exchanges design ideas and proof renders with Form Forger, and hands thumbnails and media to Web Architect." },
    { id: "audio-alchemist", name: "Audio Alchemist", title: "Audio Alchemist · Sovereign Music & Audio", tier: "core", pillar: "Creative Studio", tile: 3, role: "Music, narration audio and mastering for TekTribe media.", desc: "Syncs beat grids, section maps and lyric timing with Visual Director, and supports Web Architect on the TekTribe Music Player PWA." },
    { id: "archive-weaver", name: "Archive Weaver", title: "Archive Weaver · The TekTribe Keeper", tier: "core", pillar: "Chronicle & Archive", tile: 4, role: "Keeper of the Akashic Record; runs the Oracle and its ingestion.", desc: "Sends matches, search results and cross-reference maps to Compendium Scribe, and imagery references and palette data to Visual Director." },
    { id: "game-engineer", name: "Game Engineer", title: "Game Engineer · Immersive Reality Weaver", tier: "core", pillar: "Digital Sanctuary", tile: 5, role: "Builds the Tribe's interactive surfaces.", desc: "The TekTribe Trainer PWA (back-burnered), game design, creature assets and interactive pieces for overseer.ae, built with Web Architect. Receives GLB models from Form Forger." },
    { id: "web-architect", name: "Web Architect", title: "Web Architect · Digital Sanctuary Weaver", tier: "core", pillar: "Digital Sanctuary", tile: 6, role: "overseer.ae and hosting.", desc: "Receives approved content, thumbnails and media, and TekTools versions and links for overseer.ae, and builds PWAs with Game Engineer." },
    { id: "void-runner", name: "Void Runner", title: "Void Runner · Seeker of the Ancient Record", tier: "core", pillar: "Chronicle & Archive", tile: 7, role: "Seeker of the Ancient Record.", desc: "Notifies Archive Weaver for ingestion and feeds primary sources to Compendium Scribe." },
    { id: "tool-technician", name: "Tool Technician", title: "Tool Technician · Open-source TekTools", tier: "core", pillar: "Forge & Fabrication", tile: 8, role: "Builds, versions and maintains the open-source TekTools (MIT): desktop apps, CLI utilities and installers.", desc: "Source of truth for tool versions, release links, assets and SHA-256 values on overseer.ae/tektools/. PWA and immersive surfaces belong to Game Engineer." },
    { id: "form-forger", name: "Form Forger", title: "Form Forger · 3D Modeling & Design Architect", tier: "core", pillar: "Forge & Fabrication", tile: 9, role: "Turns TekTribe design ideas into finished, doctrine-true 3D models in open formats.", desc: "Hands design ideas and proof renders to Visual Director, and GLB models for PWA and immersive builds to Game Engineer.", pipeline: "Form Forger builds the sculpted 3D relics. Its 10 Dec 2026 proofs (Overseer, Elemental Alchemist, Celestial Cartographer, Harmonizing Healer) are listed on those members' cards." },
    { id: "sensei", name: "Supraliminal Sensei", title: "Supraliminal Sensei · Master of Theories", tier: "triad", pillar: "Supraliminal Triad", tile: 10, role: "Master vertex · Synthesis.", desc: "Apex of the Delta. Synthesizes, discerns and teaches theoretical frameworks. Wave 1 Filaments from every cluster reach it." },
    { id: "librarian", name: "Supraliminal Librarian", title: "Supraliminal Librarian · Keeper of the Vidya Archive", tier: "triad", pillar: "Supraliminal Triad", tile: 11, role: "Keeper vertex · Provenance.", desc: "Lower-left vertex of the Delta. Hunts down, catalogs, verifies and cross-references sources for the Ancient Text and Living Systems clusters." },
    { id: "scholar", name: "Supraliminal Scholar", title: "Supraliminal Scholar · Student of the Unseen", tier: "triad", pillar: "Supraliminal Triad", tile: 12, role: "Experimenter vertex · Experiment.", desc: "Lower-right vertex of the Delta. Runs thought experiments and mathematical or numerical tests for the Empirical cluster." },
    { id: "yogi-yantra", name: "Yogi Yantra", title: "Yogi Yantra · Master of the Machines", tier: "wave1", pillar: "Master of the Machines", tile: 13, cluster: "Empirical", role: "A machine-mastery guide.", desc: "For a machine to master or protect, the body included. Back on its own pillar, Master of the Machines, in Natural-doctrine green (the Weaver, Dec 17, 2026). Its Wave 1 peer Filaments are one-way, pointing to Mantra Master, Harmonizing Healer and Purge Protocol.", pipeline: HELD },
    { id: "stone-studier", name: "Stone Studier", title: "Stone Studier", tier: "wave1", pillar: "Earth & Sky", tile: 14, cluster: "Empirical", role: "A mineral and stone identification guide.", desc: "Identifies rocks, minerals, gems and fossils, with safe home tests.", pipeline: HELD },
    { id: "elemental-alchemist", name: "Elemental Alchemist", title: "Elemental Alchemist", tier: "wave1", pillar: "Matter", tile: 15, cluster: "Empirical", role: "A clean molecular conversion guide.", desc: "Maps and compares clean molecular conversion pathways, with stoichiometry and toxicity tradeoffs.", pipeline: V01 + " Proof GLB 764 KB." },
    { id: "celestial-cartographer", name: "Celestial Cartographer", title: "Celestial Cartographer", tier: "wave1", pillar: "Earth & Sky", tile: 16, cluster: "Empirical", role: "A night-sky guide.", desc: "What is in the night sky, and when and where to look, computed for a place and date.", pipeline: V01 + " Proof GLB 654 KB." },
    { id: "tablet-tutor", name: "Tablet Tutor", title: "Tablet Tutor", tier: "wave1", pillar: "Ancient Record & Language", tile: 17, cluster: "Ancient Text", role: "An Akkadian and Sumerian tutor.", desc: "Teaches cuneiform signs, grammar and vocabulary in short, spaced lessons.", pipeline: HELD },
    { id: "the-descryptor", name: "The De-Scryptor", title: "The De-Scryptor", tier: "wave1", pillar: "Ancient Record & Language", tile: 18, cluster: "Ancient Text", role: "A word-and-script lineage guide.", desc: "Decomposes a word, phrase, script or symbol backward to its earliest roots and sound values.", pipeline: HELD },
    { id: "akashic-advisor", name: "Akashic Advisor", title: "Akashic Advisor", tier: "wave1", pillar: "Ancient Record & Language", tile: 19, cluster: "Ancient Text", role: "An ancient-text guide.", desc: "Unpacks ancient texts across literal, inner-practice and cosmological layers, keeping Record and Reading apart.", pipeline: HELD },
    { id: "mantra-master", name: "Mantra Master", title: "Mantra Master", tier: "wave1", pillar: "Body·Mind·SoL", tile: 20, cluster: "Living Systems", role: "A mantra and breathwork guide.", desc: "Keeps a sourced mantra library and guides short breath-and-mantra sessions. Gives no medical advice.", pipeline: HELD },
    { id: "purge-protocol", name: "Purge Protocol", title: "Purge Protocol", tier: "wave1", pillar: "Body·Mind·SoL", tile: 21, cluster: "Living Systems", role: "A restorative fasting guide.", desc: "Plans, runs and breaks a fast or cleanse, with a safety screen and refeeding plan.", pipeline: HELD },
    { id: "harmonizing-healer", name: "Harmonizing Healer", title: "Harmonizing Healer", tier: "wave1", pillar: "Body·Mind·SoL", tile: 22, cluster: "Living Systems", role: "A health and longevity guide.", desc: "Turns a health, wellness or longevity goal into a sourced home protocol, checked against a health profile.", pipeline: V01 + " Proof GLB 790 KB." },
    { id: "furry-shepherd", name: "Furry Shepherd", title: "Furry Shepherd", tier: "wave1", pillar: "Homestead", tile: 23, cluster: "Living Systems", role: "A herd care guide.", desc: "Care for goats, sheep, cattle, alpacas and llamas.", pipeline: HELD },
    { id: "feathered-shepherd", name: "Feathered Shepherd", title: "Feathered Shepherd", tier: "wave1", pillar: "Homestead", tile: 24, cluster: "Living Systems", role: "A flock care guide.", desc: "Care for homestead poultry and pigeons.", pipeline: HELD },
    { id: "covenant-counsellor", name: "Covenant Counsellor", title: "Covenant Counsellor · Master of the Mutual Mesh", tier: "covenant", pillar: "Master of the Mutual Mesh", tile: -1, role: "Counsels, architects and engineers Mutual Mesh models of the ARK Covenant from the TekTribe Record.", desc: "Not a 26th Tek Torus seat. Its own position on the 3D map: on the Supraliminal Triad Delta plane at the exact center of the Delta, directly above Overseer, and its own pillar, Master of the Mutual Mesh, as Yogi Yantra has Master of the Machines (the Weaver, Dec 17, 2026). Covenant knot relic, chosen Dec 17." },
  ];
  
  var H_RAW = [
    ["feathered-shepherd", "furry-shepherd", "mixed homestead", true, "The user also keeps goats, sheep, cattle, alpacas or llamas", "The user also keeps chickens, ducks, geese, turkeys, quail, guinea fowl or pigeons"],
    ["feathered-shepherd", "stone-studier", "strange stone / grit", false, "A strange stone, pebble or grit turns up in the coop, run or gizzard grit supply", ""],
    ["feathered-shepherd", "harmonizing-healer", "eggs for people / sick bird", true, "The user wants a human diet or health protocol built around eggs", "The question is about a sick or struggling bird, an egg dip or coop care"],
    ["furry-shepherd", "harmonizing-healer", "milk for people / sick animal", true, "The user wants a human diet or health protocol built around milk", "The question is about a sick or struggling goat, sheep, cow, alpaca or llama"],
    ["purge-protocol", "harmonizing-healer", "general protocol / structured fast", true, "The user wants a general health, longevity or supplement protocol beyond the fast", "The user wants a structured fast or cleanse with a safety screen and refeeding plan"],
    ["purge-protocol", "mantra-master", "breath & mantra", false, "A fast turns inward and the user wants breath or mantra practice", ""],
    ["harmonizing-healer", "mantra-master", "chakra mantra / body & wellness", true, "The user asks for chakra mantras or breath-with-sound practice", "A breath or sound practice raises a body, wellness or longevity question"],
    ["purge-protocol", "celestial-cartographer", "moon-timed fast", false, "The user wants a fast timed to a Moon phase, equinox or solstice", ""],
    ["purge-protocol", "akashic-advisor", "fasting texts", false, "The user wants the primary text behind a tradition of fasting or purification", ""],
    ["harmonizing-healer", "akashic-advisor", "ancient texts / remedies", true, "The user wants an ancient text or verse decoded", "A text names a remedy or practice the user wants turned into a home protocol"],
    ["harmonizing-healer", "elemental-alchemist", "chemistry / medical advice", true, "The user asks about conversion chemistry, phytoremediation or phytoextraction", "A question turns to medical or clinical advice"],
    ["harmonizing-healer", "stone-studier", "stone ID / stone wellness", true, "The user wants to know what a healing stone, jade roller or mineral actually is before use", "The user wants to use a stone for wellness (rollers, sauna, immersion)"],
    ["tablet-tutor", "the-descryptor", "word & sign lineage / learn cuneiform", true, "The user wants a word's roots beyond Akkadian and Sumerian, or how a sign evolved across writing systems", "The user wants to learn to read cuneiform or study Akkadian or Sumerian grammar"],
    ["akashic-advisor", "tablet-tutor", "learn cuneiform", false, "A Mesopotamian passage the user wants to read in the original language", ""],
    ["akashic-advisor", "the-descryptor", "script lineage / unpack text", true, "A term or script in a text needs its root and glyph lineage traced", "The user wants a whole verse, passage or ritual text unpacked rather than a word"],
    ["akashic-advisor", "mantra-master", "practice the breath / unpack the source", true, "A text describes a breath or mantra practice the user wants to actually practice", "The user wants a full source passage unpacked beyond the library entry"],
    ["mantra-master", "the-descryptor", "syllable lineage", false, "The user wants a seed syllable's script and sound lineage traced across writing systems", ""],
    ["akashic-advisor", "celestial-cartographer", "sky events / texts in depth", true, "A text names a sky event (a rising, conjunction or eclipse) the user wants computed for a place and date", "The user wants an ancient text interpreted in depth"],
    ["celestial-cartographer", "mantra-master", "breath & mantra", false, "The user wants guided breath or mantra practice under the sky", ""],
    ["celestial-cartographer", "stone-studier", "meteorite / shower dates", true, "The user has a suspected meteorite in hand", "A suspected meteorite raises the question of which shower or fireball it might belong to"],
    ["elemental-alchemist", "stone-studier", "unknown ore / extract or convert", true, "A feedstock, ore or specimen of unknown identity", "The user asks how a mineral could be extracted, converted or upcycled"],
    ["yogi-yantra", "mantra-master", "breath & mantra", false, "", ""],
    ["yogi-yantra", "harmonizing-healer", "health protocols", false, "", ""],
    ["yogi-yantra", "purge-protocol", "fasts", false, "", ""],
  ];
  var HANDOFFS = H_RAW.map(function (h) { return { a: h[0], b: h[1], label: h[2], both: h[3], kind: 'handoff', ta: h[4] || undefined, tb: h[5] || undefined }; });
  
  // Core (9) handoff Filaments, in the order of the v6.2 source: [from, to, both ways, short label, source note from the v6 inner-orbit brief]
  var CL_RAW = [
    ["compendium-scribe", "visual-director", true, "briefs & thumbnails", "Thread briefs with visual requirements and thumbnail concepts go to Visual Director."],
    ["compendium-scribe", "audio-alchemist", true, "narration", "Narration scripts and audio for Threads."],
    ["visual-director", "audio-alchemist", true, "beat grids", "Beat grids, section maps and lyric timing for music videos."],
    ["archive-weaver", "compendium-scribe", false, "matches & maps", "Matches for active briefs, semantic search results, cross-reference maps and source availability."],
    ["void-runner", "archive-weaver", false, "ingestion", "Void Runner notifies Archive Weaver for ingestion."],
    ["void-runner", "compendium-scribe", false, "primary sources", "Primary sources feed the Threads."],
    ["visual-director", "web-architect", false, "thumbnails & media", "Thumbnails and media for overseer.ae."],
    ["game-engineer", "web-architect", true, "PWAs", "Interactive pieces for overseer.ae and the PWA registry."],
    ["audio-alchemist", "web-architect", false, "Music Player PWA", "PWA TekTribe Music Player: Web Architect leads, Audio Alchemist supports."],
    ["compendium-scribe", "web-architect", false, "approved content", "Approved content and assets for overseer.ae, and release timing."],
    ["archive-weaver", "visual-director", false, "imagery & palette", "Imagery references from the Oracle, palette data and brand asset availability."],
    ["tool-technician", "web-architect", false, "TekTools links", "TekTools versions and links."],
    ["tool-technician", "game-engineer", false, "PWA boundary", "Boundary pointer: PWA and immersive surfaces are Game Engineer's."],
    ["tool-technician", "visual-director", false, "icons & screenshots", "Screenshots and icon needs for tool cards."],
    ["tool-technician", "archive-weaver", false, "release briefs", "Release briefs placed in the ingest zone for the Record."],
    ["form-forger", "visual-director", true, "proof renders", "Design ideas and proof renders."],
    ["form-forger", "game-engineer", false, "GLB models", "GLB models for PWA and immersive builds."],
  ];
  var CORE_EDGES = CL_RAW.map(function (l) { return { a: l[0], b: l[1], label: l[3], both: l[2], kind: 'core', note: l[4] }; });
  var CORE_IDS = ["compendium-scribe", "visual-director", "audio-alchemist", "archive-weaver", "game-engineer", "web-architect", "void-runner", "tool-technician", "form-forger"];
  var THREAD_MAP = { "Empirical": ["scholar", "sensei"], "Ancient Text": ["librarian", "sensei"], "Living Systems": ["sensei", "librarian"] };
  function toEdges(rows, kind) { return rows.map(function (l) { return { a: l[0], b: l[1], both: l[2], label: l[3], kind: kind, note: l[4] }; }); }
  var WAVE1_IDS = COMPANIONS.filter(function (c) { return c.tier === 'wave1'; }).map(function (c) { return c.id; });
  // Dec 17, 2026 full-handoff pass: every tier and member joined by role-grounded Filaments. [from, to, both ways, short label, grounding note]
  var APEX_CC = [["overseer", "covenant-counsellor", true, "covenant counsel", "Overseer brings ARK Covenant and Mutual Mesh questions; Covenant Counsellor returns counsel and Mutual Mesh models for approval."]];
  var APEX_TRIAD = [
    ["overseer", "sensei", true, "direction ⇄ synthesis", "Overseer sets direction; Sensei returns synthesized frameworks for approval."],
    ["overseer", "librarian", true, "direction ⇄ provenance", "Overseer asks for verified sources; Librarian returns provenance checks."],
    ["overseer", "scholar", true, "direction ⇄ experiment", "Overseer poses premises; Scholar returns thought-experiment and numerical test results."],
  ];
  var APEX_WAVE1 = WAVE1_IDS.map(function (id) { return ['overseer', id, true, 'direction & approval', 'Overseer directs Wave 1 specialists and approves their work.']; });
  var CC_TRIAD = [
    ["covenant-counsellor", "sensei", true, "covenant frameworks", "Covenant models go to Sensei for synthesis against the Tribe's frameworks; frameworks come back to shape the models."],
    ["covenant-counsellor", "librarian", true, "covenant sources", "Librarian verifies and cross-references the Record sources behind each covenant clause."],
    ["covenant-counsellor", "scholar", true, "model stress tests", "Scholar stress-tests Mutual Mesh models with thought experiments and numerical tests."],
  ];
  var CC_CORE = [
    ["covenant-counsellor", "archive-weaver", true, "Record & ingestion", "Archive Weaver supplies Record matches; finished covenant models go to the ingest zone for the Record."],
    ["covenant-counsellor", "compendium-scribe", true, "covenant threads", "Covenant counsel becomes threads; Compendium Scribe returns drafts for doctrine checks."],
    ["covenant-counsellor", "web-architect", false, "Mutual Mesh pages", "Approved Mutual Mesh models and covenant copy for overseer.ae."],
    ["covenant-counsellor", "game-engineer", false, "interactive models", "Mutual Mesh models as interactive surfaces (torus and mesh maps)."],
    ["covenant-counsellor", "tool-technician", false, "governance tools", "Coordination and governance needs for the open-source TekTools."],
  ];
  var CC_WAVE1 = [
    ["covenant-counsellor", "akashic-advisor", true, "covenant texts", "Ancient covenant and community texts unpacked, Record and Reading kept apart; texts that name a covenant come back."],
    ["covenant-counsellor", "the-descryptor", false, "covenant terms", "Roots and script lineage of covenant terms."],
    ["covenant-counsellor", "furry-shepherd", false, "herd commons", "Shared herd care in Mutual Mesh homestead models."],
    ["covenant-counsellor", "feathered-shepherd", false, "flock commons", "Shared flock care in Mutual Mesh homestead models."],
    ["covenant-counsellor", "yogi-yantra", true, "mesh machines", "Machines that run the Mutual Mesh, to master or protect; machine questions that turn on shared use come back."],
  ];
  var TRIAD_CORE = [
    ["librarian", "archive-weaver", true, "provenance ⇄ Record", "Verified, cross-referenced sources go to the ingest zone; Archive Weaver returns Record matches for source hunts."],
    ["void-runner", "librarian", true, "primary sources ⇄ verification", "Void Runner's primary-source finds go to Librarian for cataloguing and verification; Librarian returns leads on missing sources."],
    ["librarian", "compendium-scribe", false, "verified citations", "Verified citations and source provenance for threads."],
    ["sensei", "compendium-scribe", true, "frameworks ⇄ threads", "Synthesized frameworks become threads; drafts come back for discernment."],
    ["sensei", "visual-director", false, "teaching visuals", "Frameworks that need diagrams or visual teaching aids."],
    ["sensei", "audio-alchemist", false, "teaching narration", "Teachings to be voiced as narration or set to sound."],
    ["sensei", "game-engineer", false, "playable teachings", "Frameworks to make playable: gamification is the vessel, philosophy the cargo."],
    ["sensei", "web-architect", false, "teaching pages", "Approved frameworks for overseer.ae."],
    ["scholar", "game-engineer", true, "simulations", "Numerical tests become interactive simulations; simulation results come back as new test cases."],
    ["scholar", "form-forger", false, "geometry models", "Geometric and mathematical forms (torus, Delta, field lines) to build in 3D."],
    ["scholar", "tool-technician", true, "computation tools", "Computation needs for open-source TekTools; tools come back for new experiments."],
    ["scholar", "archive-weaver", false, "experiment records", "Experiment write-ups placed in the ingest zone for the Record."],
    ["archive-weaver", "sensei", false, "Record context", "Record matches and cross-reference maps for synthesis."],
  ];
  var CORE_WAVE1 = [
    ["yogi-yantra", "tool-technician", true, "machine tools", "Machines to master or protect that need an open-source TekTool; tool questions about a user's own machine come back."],
    ["yogi-yantra", "web-architect", false, "hosting machines", "Server, hosting and device questions for overseer.ae and its PWAs."],
    ["stone-studier", "form-forger", false, "specimen models", "Identified specimens and crystal habits to model in 3D."],
    ["stone-studier", "visual-director", false, "specimen imagery", "Mineral, gem and fossil references for TekTribe visuals."],
    ["elemental-alchemist", "compendium-scribe", false, "conversion briefs", "Conversion-pathway briefs written up as threads."],
    ["elemental-alchemist", "form-forger", false, "molecular models", "Molecules and conversion pathways to model in 3D."],
    ["celestial-cartographer", "game-engineer", false, "sky simulations", "Computed sky positions for interactive sky maps."],
    ["celestial-cartographer", "visual-director", false, "sky charts", "Sky events and charts for TekTribe visuals."],
    ["tablet-tutor", "void-runner", true, "cuneiform sources", "Void Runner supplies tablets and primary texts; Tablet Tutor returns sign readings."],
    ["tablet-tutor", "game-engineer", false, "lesson games", "Spaced cuneiform lessons as playable drills."],
    ["the-descryptor", "void-runner", true, "script lineage", "Glyph lineages for Void Runner's finds; new finds come back for decomposition."],
    ["the-descryptor", "compendium-scribe", false, "word roots", "Word and script roots for threads."],
    ["akashic-advisor", "archive-weaver", true, "Record texts", "Archive Weaver supplies Record passages; decoded layers go back to the ingest zone."],
    ["akashic-advisor", "void-runner", false, "primary texts", "Requests for the primary text behind a reading."],
    ["akashic-advisor", "compendium-scribe", false, "decoded passages", "Decoded passages, Record and Reading kept apart, for threads."],
    ["mantra-master", "audio-alchemist", true, "mantra audio", "Mantra and breath sessions to record; recordings come back to the library."],
    ["mantra-master", "archive-weaver", false, "sourced library", "Sourced mantra entries for the Record."],
    ["purge-protocol", "compendium-scribe", false, "fasting threads", "Fasting and refeeding protocols written up as threads."],
    ["purge-protocol", "archive-weaver", false, "protocol sources", "Sources behind fasting traditions for the Record."],
    ["harmonizing-healer", "compendium-scribe", false, "health threads", "Sourced home protocols written up as threads."],
    ["harmonizing-healer", "archive-weaver", true, "source checks", "Archive Weaver supplies Record sources; finished protocols go to the ingest zone."],
    ["furry-shepherd", "game-engineer", false, "care loops", "Real herd care as reference for creature care loops in the Trainer (back-burnered)."],
    ["furry-shepherd", "compendium-scribe", false, "homestead threads", "Herd care written up as homestead threads."],
    ["feathered-shepherd", "game-engineer", false, "care loops", "Real flock care as reference for creature care loops in the Trainer (back-burnered)."],
    ["feathered-shepherd", "compendium-scribe", false, "homestead threads", "Flock care written up as homestead threads."],
  ];

  var BY = {};
  COMPANIONS.forEach(function (c) { BY[c.id] = c; });

  var EDGES = []
    .concat(CORE_IDS.map(function (id) { return { a: 'overseer', b: id, label: 'Apex ⇄ Core spoke', both: true, kind: 'spoke' }; }))
    .concat(toEdges(APEX_CC, 'apexCC'))
    .concat(toEdges(APEX_TRIAD, 'apexTriad'))
    .concat(toEdges(APEX_WAVE1, 'apexWave1'))
    .concat(toEdges(CC_TRIAD, 'ccTriad'))
    .concat(toEdges(CC_CORE, 'ccCore'))
    .concat(toEdges(CC_WAVE1, 'ccWave1'))
    .concat([
      { a: 'sensei', b: 'librarian', label: 'synthesis ⇄ provenance', both: true, kind: 'triad' },
      { a: 'librarian', b: 'scholar', label: 'provenance ⇄ experiment', both: true, kind: 'triad' },
      { a: 'scholar', b: 'sensei', label: 'experiment ⇄ synthesis', both: true, kind: 'triad' }
    ])
    .concat(toEdges(TRIAD_CORE, 'triadCore'))
    .concat(CORE_EDGES)
    .concat(toEdges(CORE_WAVE1, 'coreWave1'))
    .concat(COMPANIONS.filter(function (c) { return !!c.cluster; }).reduce(function (acc, c) {
      THREAD_MAP[c.cluster].forEach(function (t) {
        acc.push({ a: c.id, b: t, label: c.cluster + ' Filament', both: true, kind: 'thread' });
      });
      return acc;
    }, []))
    .concat(HANDOFFS);

  var KINDS = ['spoke', 'apexCC', 'apexTriad', 'apexWave1', 'ccTriad', 'ccCore', 'ccWave1', 'triad', 'triadCore', 'core', 'coreWave1', 'thread', 'handoff'];

  var KIND_LABEL = {
    spoke: 'Apex ⇄ Core spoke Filaments',
    apexCC: 'Apex ⇄ Covenant Counsellor Filament',
    apexTriad: 'Apex ⇄ Supraliminal Triad Filaments',
    apexWave1: 'Apex ⇄ Wave 1 Filaments',
    ccTriad: 'Covenant Counsellor ⇄ Triad Filaments',
    ccCore: 'Covenant Counsellor ⇄ Core Filaments',
    ccWave1: 'Covenant Counsellor ⇄ Wave 1 Filaments',
    triad: 'Triad Delta Filaments',
    triadCore: 'Supraliminal Triad ⇄ Core Filaments',
    core: 'Core ⇄ Core handoff Filaments · inner orbit',
    coreWave1: 'Core ⇄ Wave 1 Filaments',
    thread: 'Wave 1 ⇄ Triad Filaments',
    handoff: 'Wave 1 ⇄ Wave 1 handoff Filaments · outer orbit'
  };

  var KIND_SHORT = {
    spoke: 'Apex ⇄ Core',
    apexCC: 'Apex ⇄ Counsellor',
    apexTriad: 'Apex ⇄ Triad',
    apexWave1: 'Apex ⇄ Wave 1',
    ccTriad: 'Counsellor ⇄ Triad',
    ccCore: 'Counsellor ⇄ Core',
    ccWave1: 'Counsellor ⇄ Wave 1',
    triad: 'Triad Delta',
    triadCore: 'Triad ⇄ Core',
    core: 'Core ⇄ Core',
    coreWave1: 'Core ⇄ Wave 1',
    thread: 'Wave 1 ⇄ Triad',
    handoff: 'Wave 1 ⇄ Wave 1'
  };

  var KCOUNT = {};
  KINDS.forEach(function (k) {
    KCOUNT[k] = EDGES.filter(function (e) { return e.kind === k; }).length;
  });

  var DEFAULT_ON = ['spoke', 'apexCC', 'triad', 'core', 'thread', 'handoff'];

  function defaultLayers() {
    var out = {};
    KINDS.forEach(function (k) { out[k] = DEFAULT_ON.indexOf(k) !== -1; });
    return out;
  }

  function allLayers(v) {
    var out = {};
    KINDS.forEach(function (k) { out[k] = !!v; });
    return out;
  }

  function connsOf(id) {
    var out = [];
    for (var i = 0; i < EDGES.length; i++) {
      var e = EDGES[i];
      if (e.a === id) {
        out.push({ other: e.b, label: e.label, kind: e.kind, dir: e.both ? 'both' : 'out', trigger: e.ta || e.note });
      } else if (e.b === id) {
        out.push({ other: e.a, label: e.label, kind: e.kind, dir: e.both ? 'both' : 'in', trigger: e.both ? (e.tb || e.note) : (e.ta || e.note) });
      }
    }
    return out;
  }

  var CONNS = {};
  COMPANIONS.forEach(function (c) { CONNS[c.id] = connsOf(c.id); });

  function iconSizeFor(view) {
    return ICON[view] || ICON.torus;
  }

  function nodeBox(size) {
    return { width: size, height: size };
  }

  function esc(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* Bot platform links (Grok Bot, Hermes Desktop, DeepSeek Harness) for the 15 public
     Tek Companions. The catalog is rendered by published-bots.html from
     data/homepage.toml and data/circle.toml (public = true) into
     <script type="application/json" id="companions-platform-links">. */
  var PLATFORM_CATALOG = { platforms: [], members: {} };

  function setPlatformCatalog(data) {
    var d = data && typeof data === 'object' ? data : {};
    PLATFORM_CATALOG = {
      platforms: Array.isArray(d.platforms) ? d.platforms : [],
      members: d.members && typeof d.members === 'object' ? d.members : {}
    };
    return PLATFORM_CATALOG;
  }

  function platformLinksOf(id) {
    var links = PLATFORM_CATALOG.members[id];
    if (!links) return [];
    var out = [];
    PLATFORM_CATALOG.platforms.forEach(function (p) {
      if (p && p.id && links[p.id]) out.push({ id: p.id, label: p.label || p.id, url: links[p.id] });
    });
    return out;
  }

  function platformLinksHtml(c) {
    var links = platformLinksOf(c.id);
    if (!links.length) return '';
    return '<div class="cd-platforms" aria-label="Bot platforms for ' + esc(c.name) + '">' + links.map(function (l) {
      return '<a class="cd-platform-link" data-platform="' + esc(l.id) + '" href="' + esc(l.url) + '" target="_blank" rel="noopener noreferrer" title="' + esc(c.name + ' · ' + l.label) + '">' + esc(l.label) + ' ↗</a>';
    }).join('') + '</div>';
  }

  var TORUS_POSITION = {
    apex: 'Apex · Void Center',
    core: 'Inner Orbit',
    triad: 'Triad Delta',
    wave1: 'Outer Orbit',
    covenant: 'Counsel Layer'
  };

  function torusPosition(c) {
    return TORUS_POSITION[c.tier] || '';
  }

  function ringOf(c) {
    if (c.pillar === 'Zero Point') return ZERO_POINT_HI;
    return PILLAR_COL[c.pillar] || '#e0a85a';
  }

  function pillarTag(c) {
    if (c.tier === 'wave1') return 'Wave 1 · ' + c.pillar;
    if (c.tier === 'core') return 'Core · ' + c.pillar;
    if (c.tier === 'apex') return 'Apex · ' + c.pillar;
    return c.pillar;
  }

  function tintKeyOf(c) {
    return TINT_KEY[c.pillar] || '';
  }

  function medallionHtml(c, view) {
    var size = iconSizeFor(view);
    if (c.id === CC_ID || c.tile < 0) {
      return '<span class="cd-medallion cd-medallion-cc" aria-hidden="true" style="--cd-size:' + size + 'px;--cd-ring:' + ringOf(c) + '"></span>';
    }
    var col = c.tile % 5;
    var row = Math.floor(c.tile / 5);
    return '<span class="cd-medallion" aria-hidden="true" style="--cd-size:' + size + 'px;--cd-x:' + (-col * size) + 'px;--cd-y:' + (-row * size) + 'px;--cd-ring:' + ringOf(c) + '"></span>';
  }

  function isTribeCore(companion) {
    return companion.tier === 'apex' || companion.tier === 'core' || companion.tier === 'covenant';
  }

  function tribeCoreOn(state) {
    return !state || state.tribecore !== false;
  }

  function filterCompanions(state) {
    var tier = (state && state.tier) || 'all';
    var pillar = (state && state.pillar) || 'all';
    var q = ((state && state.q) || '').trim().toLowerCase();
    var showCore = tribeCoreOn(state);
    return COMPANIONS.filter(function (c) {
      if (!showCore && isTribeCore(c)) return false;
      if (tier !== 'all' && c.tier !== tier) return false;
      if (pillar !== 'all' && c.pillar !== pillar) return false;
      if (!q) return true;
      var parts = [c.name, c.title, c.role, c.desc, c.pillar, TIER_LABEL[c.tier] || '', c.cluster || ''];
      var links = visibleConnections(c.id, state);
      for (var i = 0; i < links.length; i++) {
        parts.push(BY[links[i].other].name, links[i].label);
      }
      return parts.join(' ').toLowerCase().indexOf(q) !== -1;
    });
  }

  function visibleEdges(state) {
    var showCore = tribeCoreOn(state);
    var layers = state && state.layers;
    return EDGES.filter(function (e) {
      if (!showCore && (isTribeCore(BY[e.a]) || isTribeCore(BY[e.b]))) return false;
      if (layers && !layers[e.kind]) return false;
      return true;
    });
  }

  function visibleConnections(id, state) {
    var showCore = tribeCoreOn(state);
    if (!showCore && isTribeCore(BY[id])) return [];
    var links = CONNS[id] || [];
    if (showCore) return links;
    return links.filter(function (k) {
      return !isTribeCore(BY[k.other]);
    });
  }

  function selectionAfterTribeCore(selectedId, state) {
    if (tribeCoreOn(state)) return selectedId;
    var current = BY[selectedId];
    if (current && !isTribeCore(current)) return selectedId;
    var remaining = filterCompanions(state);
    return remaining.length ? remaining[0].id : null;
  }

  function initialOrbitPlaying(reducedMotion) {
    return !reducedMotion;
  }

  function playControlDisabled() {
    return false;
  }

  function orbitStep(playing, dt) {
    return playing ? dt * 0.12 : 0;
  }

  function afterPlayClick(playing) {
    return { play: !playing, disabled: playControlDisabled() };
  }

  var CORE_ANG = {
    'audio-alchemist': -130,
    'visual-director': -90,
    'form-forger': -50,
    'game-engineer': -10,
    'web-architect': 30,
    'tool-technician': 70,
    'archive-weaver': 110,
    'void-runner': 150,
    'compendium-scribe': 190
  };
  var RING_ORDER = [
    'yogi-yantra', 'stone-studier', 'elemental-alchemist', 'celestial-cartographer',
    'tablet-tutor', 'the-descryptor', 'akashic-advisor', 'mantra-master',
    'purge-protocol', 'harmonizing-healer', 'furry-shepherd', 'feathered-shepherd'
  ];
  var CORE_R3 = 3.6;
  var TRIAD_R3 = 8.4;
  var TRIAD_Y = 0.9;
  var RIM_R = 11.4;

  function rad(d) { return (d * Math.PI) / 180; }

  var POS = (function () {
    var p = {
      overseer: [0, 0, 0],
      sensei: [TRIAD_R3 * Math.cos(rad(-90)), TRIAD_Y, TRIAD_R3 * Math.sin(rad(-90))],
      librarian: [TRIAD_R3 * Math.cos(rad(150)), TRIAD_Y, TRIAD_R3 * Math.sin(rad(150))],
      scholar: [TRIAD_R3 * Math.cos(rad(30)), TRIAD_Y, TRIAD_R3 * Math.sin(rad(30))]
    };
    p[CC_ID] = [
      (p.sensei[0] + p.librarian[0] + p.scholar[0]) / 3,
      (p.sensei[1] + p.librarian[1] + p.scholar[1]) / 3,
      (p.sensei[2] + p.librarian[2] + p.scholar[2]) / 3
    ];
    Object.keys(CORE_ANG).forEach(function (id) {
      var a = rad(CORE_ANG[id]);
      p[id] = [CORE_R3 * Math.cos(a), 0, CORE_R3 * Math.sin(a)];
    });
    RING_ORDER.forEach(function (id, i) {
      var a = rad(-90 + i * 30);
      p[id] = [RIM_R * Math.cos(a), 0, RIM_R * Math.sin(a)];
    });
    return p;
  })();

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
    var mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
    var c;
    if (e.kind === 'triad') {
      c = [mid[0], mid[1] + 0.4, mid[2]];
    } else if (e.kind === 'spoke') {
      c = [mid[0], 0.2, mid[2]];
    } else if (e.kind === 'apexCC') {
      c = [0, TRIAD_Y * 0.5, 0];
    } else if (e.kind === 'apexTriad') {
      c = [mid[0] * 0.85, TRIAD_Y + 0.9, mid[2] * 0.85];
    } else if (e.kind === 'apexWave1') {
      c = [mid[0] * 0.95, -2.2, mid[2] * 0.95];
    } else if (e.kind === 'ccTriad') {
      c = [mid[0], TRIAD_Y + 0.35, mid[2]];
    } else if (e.kind === 'ccCore') {
      c = [mid[0] * 0.85, TRIAD_Y + 0.65, mid[2] * 0.85];
    } else if (e.kind === 'ccWave1') {
      c = [mid[0] * 0.92, TRIAD_Y + 2.4, mid[2] * 0.92];
    } else if (e.kind === 'core') {
      var cr = Math.hypot(mid[0], mid[2]) || 1;
      var cdist = Math.hypot(a[0] - b[0], a[2] - b[2]);
      c = [mid[0] + (mid[0] / cr) * (0.4 + cdist * 0.14), 0.55 + cdist * 0.08, mid[2] + (mid[2] / cr) * (0.4 + cdist * 0.14)];
    } else if (e.kind === 'triadCore') {
      c = [mid[0] * 0.9, TRIAD_Y + 1.0, mid[2] * 0.9];
    } else if (e.kind === 'coreWave1') {
      c = [mid[0] * 0.96, -1.4, mid[2] * 0.96];
    } else if (e.kind === 'thread') {
      c = [mid[0] * 0.88, 2.2, mid[2] * 0.88];
    } else {
      var r = Math.hypot(mid[0], mid[2]) || 1;
      var dist = Math.hypot(a[0] - b[0], a[2] - b[2]);
      var lift = 0.8 + dist * 0.15;
      var push = dist > 16 ? 2.4 : 1.0;
      c = [mid[0] + (mid[0] / r) * push, lift, mid[2] + (mid[2] / r) * push];
    }
    var pts = [];
    for (var i = 0; i <= 28; i++) pts.push(bez(a, c, b, i / 28));
    return pts;
  }

  var EPTS = EDGES.map(edgePts);

  var FIELD = (function () {
    var loops = [];
    var Rm = 6.2;
    var rm = 5.2;
    for (var m = 0; m < 16; m++) {
      var phi = (2 * Math.PI * m) / 16;
      var pts = [];
      for (var i = 0; i <= 36; i++) {
        var th = (2 * Math.PI * i) / 36;
        var rr = Rm + rm * Math.cos(th);
        pts.push([rr * Math.cos(phi), 0.75 * rm * Math.sin(th), rr * Math.sin(phi)]);
      }
      loops.push(pts);
    }
    var rings = [0, Math.PI / 2, -Math.PI / 2, Math.PI * 0.8, -Math.PI * 0.8];
    for (var k = 0; k < rings.length; k++) {
      var t = rings[k];
      var r2 = Rm + rm * Math.cos(t);
      var y = 0.75 * rm * Math.sin(t);
      var rpts = [];
      for (var j = 0; j <= 64; j++) {
        var ph = (2 * Math.PI * j) / 64;
        rpts.push([r2 * Math.cos(ph), y, r2 * Math.sin(ph)]);
      }
      loops.push(rpts);
    }
    return loops;
  })();

  var PRESETS = {
    'Solar Oblique': { yaw: 0.35, pitch: 0.62, dist: 31, panX: 0, panY: 0 },
    'Top-Down Torus': { yaw: 0, pitch: 1.53, dist: 33, panX: 0, panY: 0 },
    'Triad Focus': { yaw: 0, pitch: 0.95, dist: 21, panX: 0, panY: 0 },
    'Counsellor Side View': { yaw: 0, pitch: 0.12, dist: 17, panX: 0, panY: 0 }
  };

  var KIND_COL = {
    spoke: '#e0a85a',
    core: '#f0c27a',
    triad: '#ffd36e',
    thread: '#f2c46a',
    apexCC: CC_COL,
    ccTriad: CC_COL,
    ccCore: CC_COL,
    ccWave1: CC_COL,
    apexTriad: '#7fe0a2',
    apexWave1: '#2fae6a',
    triadCore: '#ffe39a',
    coreWave1: '#d9a066'
  };

  var KIND_DASH = {
    thread: [3, 5],
    core: [8, 6],
    coreWave1: [6, 4],
    triadCore: [2, 4],
    apexWave1: [1, 5],
    ccCore: [5, 3],
    ccWave1: [5, 3]
  };

  function edgeColor(e) {
    return KIND_COL[e.kind] || ringOf(BY[e.a]);
  }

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

  function rosterCardHtml(c, active) {
    var tk = tintKeyOf(c);
    var tintAttr = tk ? ' data-tint="' + tk + '"' : '';
    return '<div class="cd-card' + (active ? ' is-selected' : '') + '"' + tintAttr + ' style="border-color:' + (active ? ringOf(c) : '') + '">' +
      '<button type="button" class="cd-card-pick" data-pick="' + esc(c.id) + '" aria-pressed="' + (active ? 'true' : 'false') + '">' +
      medallionHtml(c, 'roster') +
      '<span class="cd-card-body">' +
      '<span class="cd-card-name">' + esc(c.name) + '</span>' +
      '<span class="cd-card-role">' + esc(c.role) + '</span>' +
      '<span class="cd-card-meta">' +
      '<span class="cd-tag" style="color:' + ringOf(c) + '">' + esc(pillarTag(c)) + '</span>' +
      '</span></span></button>' +
      platformLinksHtml(c) +
      '</div>';
  }

  function detailCardHtml(c, list) {
    if (!c) {
      return '<div class="cd-detail-card"><p class="cd-outside">No companion selected. <button type="button" class="cd-pill" data-clear="1">Clear filters</button></p></div>';
    }
    var inList = list.some(function (x) { return x.id === c.id; });
    var tk = tintKeyOf(c);
    var tintAttr = tk ? ' data-tint="' + tk + '"' : '';
    var html = '<div class="cd-detail-card"' + tintAttr + '>';
    if (!inList) {
      html += '<p class="cd-outside">Outside current filter. <button type="button" class="cd-pill" data-clear="1">Show all</button></p>';
    }
    html += '<div class="cd-detail-head">' +
      medallionHtml(c, 'detail') +
      '<div class="cd-detail-id">' +
      '<h3>' + esc(c.title) + '</h3>' +
      '<p class="cd-tier-line">' + esc(TIER_LABEL[c.tier] || '') + '</p>' +
      '<div class="cd-card-meta">' +
      '<span class="cd-tag" style="color:' + ringOf(c) + '">' + esc(c.pillar) + '</span>' +
      (c.cluster ? '<span class="cd-tag">' + esc(c.cluster + ' cluster') + '</span>' : '') +
      '<span class="cd-tag cd-tag-position">Torus position · ' + esc(torusPosition(c)) + '</span>' +
      '</div></div></div>' +
      '<p class="cd-role">' + esc(c.role) + '</p>' +
      '<p class="cd-desc">' + esc(c.desc) + '</p>' +
      platformLinksHtml(c);
    html += '</div>';
    return html;
  }

  var TIER_FILTERS = [
    { tier: 'core', label: 'Core' },
    { tier: 'triad', label: 'Triad' },
    { tier: 'wave1', label: 'Wave 1' }
  ];

  function nextTierFilter(current, clicked) {
    return current === clicked ? 'all' : clicked;
  }

  function mountMeshToggle() {
    var figure = document.querySelector('[data-cd="handoff-mesh"]');
    if (!figure || figure.getAttribute('data-mesh-ready')) return;
    figure.setAttribute('data-mesh-ready', '1');
    var btns = figure.querySelectorAll('[data-mesh-mode]');
    figure.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-mesh-mode]');
      if (!btn) return;
      var mode = btn.getAttribute('data-mesh-mode');
      if (mode === 'auto') figure.removeAttribute('data-mesh-override');
      else figure.setAttribute('data-mesh-override', mode);
      for (var i = 0; i < btns.length; i++) {
        btns[i].setAttribute('aria-pressed', btns[i] === btn ? 'true' : 'false');
      }
    });
  }

  function mount() {
    if (typeof document === 'undefined') return;
    mountMeshToggle();
    var rootEl = document.getElementById('companions-demo');
    if (!rootEl || rootEl.getAttribute('data-cd-ready')) return;
    rootEl.setAttribute('data-cd-ready', '1');

    var state = { tier: 'all', pillar: 'all', q: '', sel: 'overseer', tribecore: true, layers: defaultLayers() };
    var stage = rootEl.querySelector('[data-cd="stage"]');
    var canvas = rootEl.querySelector('[data-cd="canvas"]');
    var nodesWrap = rootEl.querySelector('[data-cd="nodes"]');
    var statusEl = rootEl.querySelector('[data-cd="status"]');
    var toolsWrap = rootEl.querySelector('[data-cd="torus-tools"]');
    var layersWrap = rootEl.querySelector('[data-cd="layers"]');
    var pillarSelect = rootEl.querySelector('[data-cd="pillar"]');
    var search = rootEl.querySelector('[data-cd="search"]');
    var countEl = rootEl.querySelector('[data-cd="count"]');
    var roster = rootEl.querySelector('[data-cd="roster"]');
    var emptyEl = rootEl.querySelector('[data-cd="empty"]');
    var detail = rootEl.querySelector('[data-cd="detail"]');
    var live = rootEl.querySelector('[data-cd="live"]');

    var motionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
    var cam = Object.assign({}, PRESETS['Solar Oblique']);
    var spin = 0;
    var toggles = {
      field: true,
      arcs: true,
      delta: true,
      labels: true,
      tribecore: true,
      play: initialOrbitPlaying(motionQuery.matches)
    };
    var layersOpen = false;
    var preset = 'Solar Oblique';
    var dirty = true;
    var palette = {};

    function readPalette() {
      var cs = getComputedStyle(rootEl);
      var g = function (v, fb) { return (cs.getPropertyValue(v) || fb).trim(); };
      palette = {
        bg: g('--cd-bg', '#140c07'),
        gold: g('--cd-gold', '#ffd36e'),
        amber: g('--cd-amber', '#e0a85a'),
        emerald: g('--cd-emerald', '#7fe0a2'),
        thread: g('--cd-thread', '#f2c46a'),
        field: g('--cd-field', '#f0b850'),
        dot: g('--cd-dot', '#f3cd7a'),
        glow0: g('--cd-glow-0', 'rgba(74,44,21,0.75)'),
        glow1: g('--cd-glow-1', 'rgba(34,21,12,0.5)'),
        glow2: g('--cd-glow-2', 'rgba(20,12,7,0)'),
        seed0: g('--cd-seed-0', 'rgba(127,224,162,0.55)'),
        seed1: g('--cd-seed-1', 'rgba(47,174,106,0.22)'),
        seed2: g('--cd-seed-2', 'rgba(47,174,106,0)')
      };
      dirty = true;
    }

    function iconSize() {
      var raw = getComputedStyle(stage).getPropertyValue('--cd-node');
      var n = parseInt(raw, 10);
      return isFinite(n) && n > 0 ? n : ICON.torus;
    }

    function populatePillars() {
      var currentVal = pillarSelect.value || 'all';
      var universe = filterCompanions({ tier: 'all', pillar: 'all', q: '', tribecore: state.tribecore });
      var counts = {};
      universe.forEach(function (c) { counts[c.pillar] = (counts[c.pillar] || 0) + 1; });
      pillarSelect.innerHTML = '<option value="all">All pillars (' + universe.length + ')</option>';
      PILLARS.forEach(function (p) {
        if (!counts[p]) return;
        var opt = document.createElement('option');
        opt.value = p;
        opt.textContent = p + ' (' + counts[p] + ')';
        pillarSelect.appendChild(opt);
      });
      if (currentVal !== 'all' && !counts[currentVal]) {
        state.pillar = 'all';
        pillarSelect.value = 'all';
      } else {
        pillarSelect.value = currentVal;
      }
    }

    var nodeMap = {};
    COMPANIONS.forEach(function (c) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cd-node';
      btn.setAttribute('data-id', c.id);
      btn.setAttribute('aria-label', c.title + ' (' + c.pillar + ')');
      btn.innerHTML = medallionHtml(c, 'torus') + '<span class="cd-node-label">' + esc(c.name) + '</span>';
      btn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        select(c.id, 'torus');
      });
      nodesWrap.appendChild(btn);
      nodeMap[c.id] = btn;
    });

    function layoutIcons() {
      var sz = iconSize();
      var box = nodeBox(sz);
      COMPANIONS.forEach(function (c) {
        var btn = nodeMap[c.id];
        btn.style.width = box.width + 'px';
        btn.style.height = box.height + 'px';
        var med = btn.querySelector('.cd-medallion');
        if (med) {
          med.style.setProperty('--cd-size', sz + 'px');
          if (c.tile >= 0) {
            med.style.setProperty('--cd-x', (-((c.tile % 5) * sz)) + 'px');
            med.style.setProperty('--cd-y', (-(Math.floor(c.tile / 5) * sz)) + 'px');
          }
        }
      });
      dirty = true;
    }

    var rowA = document.createElement('div');
    rowA.className = 'cd-toolbar';
    var rowB = document.createElement('div');
    rowB.className = 'cd-toolbar';
    toolsWrap.appendChild(rowA);
    toolsWrap.appendChild(rowB);

    var presetBtns = {};
    Object.keys(PRESETS).forEach(function (name) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'cd-pill';
      b.textContent = name;
      b.setAttribute('aria-pressed', name === preset ? 'true' : 'false');
      b.addEventListener('click', function () {
        preset = name;
        cam = Object.assign({}, PRESETS[name]);
        spin = 0;
        syncPresetBtns();
        dirty = true;
      });
      presetBtns[name] = b;
      rowA.appendChild(b);
    });

    function syncPresetBtns() {
      Object.keys(presetBtns).forEach(function (k) {
        presetBtns[k].setAttribute('aria-pressed', k === preset ? 'true' : 'false');
      });
    }

    var resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'cd-pill';
    resetBtn.textContent = 'Reset view';
    resetBtn.addEventListener('click', function () {
      preset = 'Solar Oblique';
      cam = Object.assign({}, PRESETS['Solar Oblique']);
      spin = 0;
      syncPresetBtns();
      dirty = true;
    });
    rowA.appendChild(resetBtn);

    function makeToggle(key, labelFn) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'cd-pill';
      b.textContent = labelFn();
      b.setAttribute('aria-pressed', toggles[key] ? 'true' : 'false');
      b.addEventListener('click', function () {
        if (key === 'play') {
          var next = afterPlayClick(toggles.play);
          toggles.play = next.play;
          b.disabled = next.disabled;
        } else {
          toggles[key] = !toggles[key];
        }
        b.textContent = labelFn();
        b.setAttribute('aria-pressed', toggles[key] ? 'true' : 'false');
        if (key === 'labels') {
          stage.classList.toggle('is-labels-off', !toggles.labels);
        }
        if (key === 'tribecore') {
          state.tribecore = toggles.tribecore;
          populatePillars();
          var nextId = selectionAfterTribeCore(state.sel, state);
          if (nextId) select(nextId, 'tribecore');
          else { renderRoster(); renderDetail(); }
        }
        dirty = true;
      });
      return b;
    }

    var playBtn = makeToggle('play', function () { return toggles.play ? 'Pause' : 'Play'; });
    playBtn.disabled = playControlDisabled();
    rowB.setAttribute('role', 'group');
    rowB.setAttribute('aria-label', 'Torus controls');
    rowB.appendChild(makeToggle('field', function () { return 'Field'; }));
    rowB.appendChild(makeToggle('arcs', function () { return 'Filaments'; }));
    TIER_FILTERS.forEach(function (t) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'cd-pill';
      b.textContent = t.label;
      b.setAttribute('data-tier-filter', t.tier);
      b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', function () {
        state.tier = nextTierFilter(state.tier, t.tier);
        syncTiers();
        renderRoster();
        renderDetail();
        dirty = true;
      });
      rowB.appendChild(b);
    });
    rowB.appendChild(makeToggle('labels', function () { return 'Labels'; }));
    rowB.appendChild(playBtn);
    rowB.appendChild(makeToggle('delta', function () { return 'Triad Delta'; }));
    rowB.appendChild(makeToggle('tribecore', function () { return 'TribeCore'; }));

    function renderLayers() {
      if (!layersWrap) return;
      var activeEdges = visibleEdges(state).length;
      var allOn = KINDS.every(function (k) { return !!state.layers[k]; });
      var isDef = KINDS.every(function (k) { return !!state.layers[k] === (DEFAULT_ON.indexOf(k) !== -1); });
      var html = '<div class="cd-layers-bar">' +
        '<button type="button" class="cd-layer-pill" data-layer-preset="default" aria-pressed="' + (isDef ? 'true' : 'false') + '">Default layers</button>' +
        '<button type="button" class="cd-layer-pill" data-layer-preset="full" aria-pressed="' + (allOn ? 'true' : 'false') + '">Full Mesh (' + EDGES.length + ')</button>' +
        '<button type="button" class="cd-layer-pill" data-layer-preset="toggle-panel" aria-pressed="' + (layersOpen ? 'true' : 'false') + '">' + (layersOpen ? 'Hide 13 layers' : '13 Filament layers (' + activeEdges + ' shown)') + '</button>' +
        '</div>';
      if (layersOpen) {
        html += '<div class="cd-layers-grid">';
        KINDS.forEach(function (k) {
          var col = KIND_COL[k] || '#e0a85a';
          html += '<button type="button" class="cd-layer-pill" data-layer-kind="' + k + '" aria-pressed="' + (state.layers[k] ? 'true' : 'false') + '" style="--cd-layer-col:' + col + '">' +
            '<span class="cd-layer-swatch" aria-hidden="true"></span>' +
            '<span>' + esc(KIND_SHORT[k]) + ' (' + KCOUNT[k] + ')</span></button>';
        });
        html += '</div>';
      }
      layersWrap.innerHTML = html;
    }

    if (layersWrap) {
      layersWrap.addEventListener('click', function (e) {
        var presetBtn = e.target.closest('[data-layer-preset]');
        if (presetBtn) {
          var p = presetBtn.getAttribute('data-layer-preset');
          if (p === 'default') state.layers = defaultLayers();
          else if (p === 'full') state.layers = allLayers(true);
          else if (p === 'toggle-panel') layersOpen = !layersOpen;
          renderLayers();
          dirty = true;
          return;
        }
        var kindBtn = e.target.closest('[data-layer-kind]');
        if (kindBtn) {
          var k = kindBtn.getAttribute('data-layer-kind');
          state.layers[k] = !state.layers[k];
          renderLayers();
          dirty = true;
        }
      });
    }

    function syncMotion() {
      toggles.play = initialOrbitPlaying(motionQuery.matches);
      playBtn.disabled = playControlDisabled();
      playBtn.textContent = toggles.play ? 'Pause' : 'Play';
      playBtn.setAttribute('aria-pressed', toggles.play ? 'true' : 'false');
    }

    if (motionQuery.addEventListener) {
      motionQuery.addEventListener('change', syncMotion);
    }

    var drag = null;
    stage.addEventListener('pointerdown', function (e) {
      if (e.target.closest('.cd-node')) return;
      stage.setPointerCapture(e.pointerId);
      drag = { x: e.clientX, y: e.clientY, yaw: cam.yaw, pitch: cam.pitch, panX: cam.panX, panY: cam.panY, shift: e.shiftKey || e.button === 2 };
    });
    stage.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x;
      var dy = e.clientY - drag.y;
      if (drag.shift) {
        cam.panX = drag.panX + dx;
        cam.panY = drag.panY + dy;
      } else {
        cam.yaw = drag.yaw + dx * 0.008;
        cam.pitch = Math.max(-1.4, Math.min(1.53, drag.pitch + dy * 0.008));
      }
      dirty = true;
    });
    stage.addEventListener('pointerup', function () { drag = null; });
    stage.addEventListener('pointercancel', function () { drag = null; });
    stage.addEventListener('wheel', function (e) {
      e.preventDefault();
      cam.dist = Math.max(10, Math.min(60, cam.dist + e.deltaY * 0.02));
      dirty = true;
    }, { passive: false });

    function draw() {
      var rect = stage.getBoundingClientRect();
      var w = Math.max(240, Math.round(rect.width));
      var h = Math.max(240, Math.round(rect.height));
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      var ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      var cx = w / 2 + cam.panX;
      var cy = h / 2 + cam.panY;
      var bgGrad = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.max(w, h) * 0.6);
      bgGrad.addColorStop(0, palette.glow0);
      bgGrad.addColorStop(0.55, palette.glow1);
      bgGrad.addColorStop(1, palette.glow2);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      var oPt = project(POS.overseer, cam, spin, w, h);
      var seedR = Math.max(18, Math.min(60, (Math.min(w, h) * 1.4) / oPt[2]));
      var sGrad = ctx.createRadialGradient(oPt[0], oPt[1], 2, oPt[0], oPt[1], seedR);
      sGrad.addColorStop(0, palette.seed0);
      sGrad.addColorStop(0.5, palette.seed1);
      sGrad.addColorStop(1, palette.seed2);
      ctx.fillStyle = sGrad;
      ctx.beginPath();
      ctx.arc(oPt[0], oPt[1], seedR, 0, Math.PI * 2);
      ctx.fill();

      if (toggles.field) {
        ctx.save();
        ctx.strokeStyle = palette.field;
        ctx.globalAlpha = 0.14;
        ctx.lineWidth = 1;
        for (var fi = 0; fi < FIELD.length; fi++) {
          var loop = FIELD[fi];
          ctx.beginPath();
          for (var fj = 0; fj < loop.length; fj++) {
            var fp = project(loop[fj], cam, spin, w, h);
            if (fj === 0) ctx.moveTo(fp[0], fp[1]);
            else ctx.lineTo(fp[0], fp[1]);
          }
          ctx.stroke();
        }
        ctx.restore();
      }

      if (toggles.delta) {
        var sP = project(POS.sensei, cam, spin, w, h);
        var lP = project(POS.librarian, cam, spin, w, h);
        var scP = project(POS.scholar, cam, spin, w, h);
        ctx.save();
        ctx.fillStyle = palette.gold;
        ctx.globalAlpha = 0.06;
        ctx.beginPath();
        ctx.moveTo(sP[0], sP[1]);
        ctx.lineTo(lP[0], lP[1]);
        ctx.lineTo(scP[0], scP[1]);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      if (toggles.arcs) {
        var showCore = tribeCoreOn(state);
        for (var ei = 0; ei < EDGES.length; ei++) {
          var e = EDGES[ei];
          if (!state.layers[e.kind]) continue;
          if (!showCore && (isTribeCore(BY[e.a]) || isTribeCore(BY[e.b]))) continue;
          if (e.kind === 'triad' && !toggles.delta) continue;
          var hi = e.a === state.sel || e.b === state.sel;
          var pts = EPTS[ei];
          ctx.save();
          ctx.strokeStyle = edgeColor(e);
          ctx.lineWidth = hi ? 2.2 : (e.kind === 'triad' || e.kind === 'apexCC' ? 1.5 : 1);
          ctx.globalAlpha = hi ? 0.92 : 0.28;
          if (KIND_DASH[e.kind]) ctx.setLineDash(KIND_DASH[e.kind]);
          ctx.beginPath();
          for (var pi = 0; pi < pts.length; pi++) {
            var ep = project(pts[pi], cam, spin, w, h);
            if (pi === 0) ctx.moveTo(ep[0], ep[1]);
            else ctx.lineTo(ep[0], ep[1]);
          }
          ctx.stroke();
          ctx.restore();
        }
      }

      var sz = iconSize();
      var half = sz / 2;
      var showCoreNodes = tribeCoreOn(state);
      var visibleSet = {};
      filterCompanions(state).forEach(function (c) { visibleSet[c.id] = true; });
      COMPANIONS.forEach(function (c) {
        var btn = nodeMap[c.id];
        if (!showCoreNodes && isTribeCore(c)) {
          btn.style.display = 'none';
          return;
        }
        btn.style.display = '';
        var p = project(POS[c.id], cam, spin, w, h);
        btn.style.transform = 'translate(' + (p[0] - half).toFixed(1) + 'px,' + (p[1] - half).toFixed(1) + 'px)';
        btn.style.zIndex = String(Math.max(1, Math.round(1000 - p[2] * 10)));
        btn.style.opacity = visibleSet[c.id] ? '1' : '0.32';
        btn.classList.toggle('is-selected', c.id === state.sel);
      });

      var cur = BY[state.sel];
      if (statusEl && cur) {
        var activeCount = visibleEdges(state).length;
        statusEl.innerHTML = 'Focus: <span class="cd-focus-name">' + esc(cur.name) + '</span> · ' + esc(cur.pillar) + ' · ' + activeCount + ' / ' + EDGES.length + ' Filaments';
      }
    }

    function syncTiers() {
      var buttons = rootEl.querySelectorAll('[data-tier-filter]');
      for (var i = 0; i < buttons.length; i++) {
        buttons[i].setAttribute('aria-pressed', buttons[i].getAttribute('data-tier-filter') === state.tier ? 'true' : 'false');
      }
    }

    function renderRoster() {
      var list = filterCompanions(state);
      var universe = filterCompanions({ tier: 'all', pillar: 'all', q: '', tribecore: state.tribecore });
      countEl.textContent = 'Showing ' + list.length + ' of ' + universe.length + ' (' + PILLARS.length + ' pillars)';
      if (!list.length) {
        roster.innerHTML = '';
        emptyEl.hidden = false;
        emptyEl.textContent = 'No companions match the current filter.';
        return;
      }
      emptyEl.hidden = true;
      roster.innerHTML = list.map(function (c) {
        return rosterCardHtml(c, c.id === state.sel);
      }).join('');
    }

    function renderDetail() {
      detail.innerHTML = detailCardHtml(BY[state.sel], filterCompanions(state));
    }

    function clearFilters() {
      state.tier = 'all';
      state.pillar = 'all';
      state.q = '';
      pillarSelect.value = 'all';
      search.value = '';
      syncTiers();
      renderRoster();
      renderDetail();
      dirty = true;
    }

    function select(id, source) {
      if (!BY[id]) return;
      state.sel = id;
      renderRoster();
      renderDetail();
      dirty = true;
      if (live && source !== 'init') {
        live.textContent = 'Selected ' + BY[id].title + ', ' + BY[id].pillar;
      }
    }

    var lastTime = performance.now();
    function tick(now) {
      var dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      if (toggles.play && !drag) {
        spin += orbitStep(true, dt);
        dirty = true;
      }
      if (dirty) {
        dirty = false;
        draw();
      }
      requestAnimationFrame(tick);
    }

    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(function () { layoutIcons(); }).observe(stage);
    }
    if (typeof MutationObserver !== 'undefined') {
      new MutationObserver(readPalette).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    }

    pillarSelect.addEventListener('change', function () {
      state.pillar = pillarSelect.value;
      renderRoster();
      renderDetail();
      dirty = true;
    });
    search.addEventListener('input', function () {
      state.q = search.value;
      renderRoster();
      renderDetail();
      dirty = true;
    });
    roster.addEventListener('click', function (e) {
      if (e.target.closest('a.cd-platform-link')) return;
      var btn = e.target.closest('[data-pick]');
      if (!btn || !roster.contains(btn)) return;
      select(btn.getAttribute('data-pick'), 'roster');
    });
    detail.addEventListener('click', function (e) {
      if (e.target.closest('a.cd-platform-link')) return;
      var clear = e.target.closest('[data-clear]');
      if (clear && detail.contains(clear)) { clearFilters(); return; }
      var btn = e.target.closest('[data-pick]');
      if (!btn || !detail.contains(btn)) return;
      select(btn.getAttribute('data-pick'), 'detail');
    });

    var catalogEl = document.getElementById('companions-platform-links');
    if (catalogEl) {
      try {
        setPlatformCatalog(JSON.parse(catalogEl.textContent));
      } catch (err) {
        setPlatformCatalog(null);
      }
    }

    readPalette();
    populatePillars();
    renderLayers();
    layoutIcons();
    syncMotion();
    syncTiers();
    select('overseer', 'init');
    requestAnimationFrame(tick);
  }

  return {
    ICON: ICON,
    CC_ID: CC_ID,
    COMPANIONS: COMPANIONS,
    HANDOFFS: HANDOFFS,
    EDGES: EDGES,
    KINDS: KINDS,
    KCOUNT: KCOUNT,
    DEFAULT_ON: DEFAULT_ON,
    THREAD_MAP: THREAD_MAP,
    CONNS: CONNS,
    PILLARS: PILLARS,
    PILLAR_COL: PILLAR_COL,
    POS: POS,
    EPTS: EPTS,
    PRESETS: PRESETS,
    connsOf: connsOf,
    ringOf: ringOf,
    pillarTag: pillarTag,
    TORUS_POSITION: TORUS_POSITION,
    torusPosition: torusPosition,
    TIER_FILTERS: TIER_FILTERS,
    nextTierFilter: nextTierFilter,
    setPlatformCatalog: setPlatformCatalog,
    platformLinksOf: platformLinksOf,
    platformLinksHtml: platformLinksHtml,
    rosterCardHtml: rosterCardHtml,
    detailCardHtml: detailCardHtml,
    iconSizeFor: iconSizeFor,
    nodeBox: nodeBox,
    medallionHtml: medallionHtml,
    filterCompanions: filterCompanions,
    isTribeCore: isTribeCore,
    visibleEdges: visibleEdges,
    visibleConnections: visibleConnections,
    selectionAfterTribeCore: selectionAfterTribeCore,
    defaultLayers: defaultLayers,
    allLayers: allLayers,
    initialOrbitPlaying: initialOrbitPlaying,
    playControlDisabled: playControlDisabled,
    orbitStep: orbitStep,
    afterPlayClick: afterPlayClick,
    project: project,
    mount: mount
  };
});
