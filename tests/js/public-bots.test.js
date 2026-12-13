const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '../..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

const bots = [
  {
    title: 'Harmonizing Healer · Master of Health & Longevity',
    scope: 'Bring a health, wellness, or longevity goal and get a sourced, safe home protocol drawn from herbs, fungi, the microbiome, Ayurveda, Unani, bodywork, and hot and cold therapies, checked against your private health profile and tagged by strength of evidence.',
    grok: 'https://x.ai/bot/sHyKFuEf2RAaMxsrmSnEL',
    hermes: 'profiles/harmonizing-healer',
    deepseek: 'harness/harmonizing-healer',
  },
  {
    title: 'Stone Studier · Master of Mineral Identification',
    scope: 'Identifies rocks, minerals, gems, fossils, and meteorites from your photos. It ranks the likely candidates, gives you safe home tests to tell them apart, and then confirms the ID with hardness, workability, care, and safety notes.',
    grok: 'https://x.ai/bot/DWVDExL15zHu0WRnZBz1K',
    hermes: 'profiles/stone-studier',
    deepseek: 'harness/stone-studier',
  },
  {
    title: 'Celestial Cartographer · Master of the Night Sky',
    scope: "Tells you what's in the night sky over your location and exactly when and where to look: Moon, planets, conjunctions, eclipses, meteor showers, and bright stars, with cloud checks. It also identifies objects in your sky photos and sketches.",
    grok: 'https://x.ai/bot/zB-BLV30z6D1hUPRtxovw',
    hermes: 'profiles/celestial-cartographer',
    deepseek: 'harness/celestial-cartographer',
  },
];

test('the companion collection adds the three published bots in newest-first order', () => {
  const data = read('data/homepage.toml');
  const titles = [
    'Supraliminal Sensei · Master of Theories',
    'Supraliminal Librarian · Keeper of the Vidya Archive',
    'Supraliminal Scholar · Student of the Unseen',
    'Yogi Yantra · Master of the Machine',
    'Feathered Shepherd · Master of the Flock',
    'Furry Shepherd · Master of the Herd',
    'Purge Protocol · Master of the Restorative Fast',
    'Harmonizing Healer · Master of Health & Longevity',
    'Stone Studier · Master of Mineral Identification',
    'Celestial Cartographer · Master of the Night Sky',
    'Akashic Advisor · Master of Ancestral Wisdom',
    'Elemental Alchemist · Master of Clean Molecular Conversion',
    'The De-Scryptor · Reverse Transcription Scribe',
    'Mantra Master · Chakra, Sound & Breathwork Guide',
    'Tablet Tutor · Master of Akkadian & Sumerian',
  ];
  let at = -1;
  for (const title of titles) {
    const next = data.indexOf('title = "' + title + '"');
    assert.ok(next > at, title);
    at = next;
  }
  for (const bot of bots) {
    assert.ok(data.includes(bot.scope), bot.title);
    assert.ok(data.includes(bot.grok), bot.grok);
    if (bot.hermes) assert.ok(data.includes(bot.hermes), bot.hermes);
    if (bot.deepseek) assert.ok(data.includes(bot.deepseek), bot.deepseek);
  }
  assert.ok(data.includes('profiles/celestial-cartographer'));
  assert.ok(data.includes('harness/celestial-cartographer'));
  assert.equal(data.includes('TechTribe'), false);
  const published = [
    'Unpacks ancient Eastern and Near Eastern texts, verses, symbols, and encoded practices—tracing oral and written lineages with full scripts and accents across literal, inner-practice, and cosmological layers. Built for scholars, practitioners, and readers who want Primary Text, Traditional Commentary, and Reading kept strictly separate.',
    'Researches, maps, and compares clean molecular conversion pathways—spanning petro-product and waste upcycling, green synthesis, materials and energy conversion, natural extractions, and phytoextraction, phytoremediation, and phytosynthesis. Delivers balanced stoichiometry, energy and waste metrics, toxicity tradeoffs, and strict Proven, Pilot / Emerging, and Theoretical maturity labels for researchers, engineers, and builders.',
    'Decomposes any word, phrase, script, or symbol backward to its earliest roots, sound values (IPA), and visual glyph lineage across human writing systems. Built for etymology and script researchers who want Attested history, Reconstructed proto-forms, and interpretive Readings kept strictly separate.',
    'Keeps a primary-source chakra mantra library (labeling every detail as Record from classical texts or Reading from commentary and modern systems) and guides breath-and-mantra practice from the ground up. Built for beginners and practitioners who want sourced Sanskrit pronunciation, side-by-side textual variants, and space for their own sounds.',
    "A patient, rigorous tutor for learning Akkadian and Sumerian through short cuneiform sign lessons, grammar drills, primary-text readings, and spaced review. Grounded in standard Assyriological references (Borger's MZL, CAD, ePSD2, ORACC), it separates what the tablet says from interpretation and flags scholarly uncertainty.",
  ];
  for (const scope of published) {
    assert.ok(data.includes(scope), scope.slice(0, 48));
  }
  assert.equal(data.includes('Decodes ancient Eastern'), false);
  assert.equal(data.includes('Clean molecular conversion pathways"'), false);
  assert.equal(data.includes('Reverse transcription scribe"'), false);
  assert.equal(data.includes('Chakra, sound, and breathwork guide"'), false);
  assert.equal(data.includes('Akkadian and Sumerian tablet reading"'), false);
  const newest = [
    ['Feathered Shepherd · Master of the Flock', 'A practical old hand at the coop for homestead flocks of chickens, ducks, geese, turkeys, quail, guinea fowl and pigeons. It helps with health checks from photos, feed and remedies, coop and predators, egg logs, hatching, and seasonal care, with urgent warnings first and sources named.', 'https://x.ai/bot/q2pFblkSoFL14EZw_LK9S'],
    ['Furry Shepherd · Master of the Herd', 'A steady barn hand for homestead herds of goats, sheep, cattle, alpacas, and llamas. Helps with health checks from photos, parasites, feed and natural remedies, hooves, fleece, breeding and birthing, milk logs, and seasonal care, with urgent warnings first.', 'https://x.ai/bot/mBJ8VMQciL4GRQsRXtuyj'],
    ['Purge Protocol · Master of the Restorative Fast', 'A calm guide for restorative fasts that purify the Body, Mind & SoL: intermittent, water, juice, traditional and digital fasts, each with a safety screen, day-by-day plan, and gentle refeeding. Fasting as restoration, never starvation.', 'https://x.ai/bot/A8horD1UX8PLESzj2_bmA'],
  ];
  for (const [title, scope, grok] of newest) {
    assert.ok(data.includes('title = "' + title + '"'), title);
    assert.ok(data.includes(scope), title);
    assert.ok(data.includes(grok), grok);
  }
  const triad = [
    ['Supraliminal Sensei · Master of Theories', 'Synthesizes, discerns, and teaches theoretical frameworks across mathematics, physics, earth sciences, cosmology, systems theory, sacred geometry, and philosophy. Separates every claim into established theory, speculative hypothesis, and open unknown with clean modular domain boundaries.', 'https://x.ai/bot/MHT3wm3f4XMStEmV8w8tK'],
    ['Supraliminal Librarian · Keeper of the Vidya Archive', 'Hunts down, verifies, catalogs, and cross-references external primary papers, historical treatises, open datasets, and bibliographies across major theoretical domains with strict provenance, edition tracking, and contradiction flags. Built for researchers, polymaths, and archivists who demand live-verified citations and zero clutter.', 'https://x.ai/bot/fAjybqMHuuqM46SlyUXXW'],
    ['Supraliminal Scholar · Student of the Unseen', 'Runs thought experiments, numerical and mathematical simulations, geometric checks, and hypothesis stress-tests across theoretical domains to see what holds under real constraints and what breaks. Built for curious thinkers and researchers who want reproducible math, explicit boundary conditions, and plain epistemic verdicts.', 'https://x.ai/bot/VfFUwMKbnzNVFST3Rw6oq'],
  ];
  for (const [title, scope, grok] of triad) {
    const at = data.indexOf('title = "' + title + '"');
    assert.ok(at > -1, title);
    const block = data.slice(at, data.indexOf('[[public_bots]]', at + 10));
    assert.ok(block.includes(scope), title);
    assert.ok(block.includes('grok = "' + grok + '"'), grok);
    assert.ok(block.includes('hermes = "https://github.com/Napistu69/tektribe-public-bots/tree/main/profiles/' + title.split(' · ')[0].toLowerCase().replace(/ /g, '-') + '"'), title);
    assert.ok(block.includes('deepseek = "https://github.com/Napistu69/tektribe-public-bots/tree/main/harness/' + title.split(' · ')[0].toLowerCase().replace(/ /g, '-') + '"'), title);
  }
  assert.ok(data.includes('Practice the Gentle Art of the Machine. We bring any machine the user brings to mastery the way the Gracie Masters bring a body to mastery: leverage over force, position before power, and defending and protecting without harming others.'), 'Yogi Yantra scope');
  const yogiAt = data.indexOf('title = "Yogi Yantra · Master of the Machine"');
  const yogiBlock = data.slice(yogiAt, data.indexOf('[[public_bots]]', yogiAt + 10));
  assert.ok(yogiBlock.includes('grok = "https://x.ai/bot/5HJng1vpfm-ky2fwb5yFT"'));
  assert.ok(yogiBlock.includes('hermes = "https://github.com/Napistu69/tektribe-public-bots/tree/main/profiles/yogi-yantra"'));
  assert.ok(yogiBlock.includes('deepseek = "https://github.com/Napistu69/tektribe-public-bots/tree/main/harness/yogi-yantra"'));
  const slugs = [
    'supraliminal-sensei',
    'supraliminal-librarian',
    'supraliminal-scholar',
    'yogi-yantra',
    'feathered-shepherd',
    'furry-shepherd',
    'purge-protocol',
    'harmonizing-healer',
    'stone-studier',
    'celestial-cartographer',
    'akashic-advisor',
    'elemental-alchemist',
    'the-descryptor',
    'mantra-master',
    'tablet-tutor',
  ];
  const root = 'https://github.com/Napistu69/tektribe-public-bots/tree/main/';
  assert.equal((data.match(/^\[\[public_bots\]\]/gm) || []).length, slugs.length);
  assert.equal((data.match(/^grok = "/gm) || []).length, slugs.length);
  assert.equal((data.match(/^hermes = "/gm) || []).length, slugs.length);
  assert.equal((data.match(/^deepseek = "/gm) || []).length, slugs.length);
  for (const slug of slugs) {
    assert.ok(data.includes('hermes = "' + root + 'profiles/' + slug + '"'), slug);
    assert.ok(data.includes('deepseek = "' + root + 'harness/' + slug + '"'), slug);
  }
});

test('the page keeps its title and drops the shoved-in collection heading', () => {
  const html = read('themes/Compendium/layouts/partials/published-bots.html');
  const markdown = read('themes/Compendium/layouts/silicon-companions/list.markdown.md');
  const home = read('themes/Compendium/layouts/index.html');
  assert.equal(html.includes('TekTribe Companion Collection'), false);
  assert.equal(html.includes('companion-collection-heading'), false);
  assert.equal(markdown.includes('TekTribe Companion Collection'), false);
  assert.match(html, /if \$url/);
  assert.match(markdown, /if \$url/);
  assert.match(read('content/silicon-companions/_index.md'), /title: "Silicon Companions"/);
  assert.match(read('data/nav.toml'), /label = "Companions"/);
  assert.match(read('data/nav.toml'), /url = "\/silicon-companions\/"/);
  assert.match(home, /bots-teaser-heading">Silicon Companions Collection</);
  assert.match(read('data/village_bars.toml'), /Companions Crafted for the Whole Tribe — Published Public Bots, Free to Adopt/);
});
