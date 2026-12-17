'use strict';
// The Silicon Circle (v6.4): data/circle.toml is the source for tiers, pillars, and the public flag.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const demo = require('../../static/js/companions-demo.js');

const root = path.join(__dirname, '..', '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

function tables(src, name) {
  const out = [];
  let cur = null;
  for (const line of src.split('\n')) {
    const t = line.trim();
    if (t === '[[' + name + ']]') { cur = {}; out.push(cur); continue; }
    if (t.startsWith('[')) { cur = null; continue; }
    const m = cur && t.match(/^([a-z_]+)\s*=\s*(.+)$/);
    if (!m) continue;
    let v = m[2];
    if (v.startsWith('"')) v = JSON.parse(v);
    else if (v === 'true' || v === 'false') v = v === 'true';
    else v = Number(v);
    cur[m[1]] = v;
  }
  return out;
}

const circle = read('data/circle.toml');
const tiers = tables(circle, 'tiers');
const members = tables(circle, 'members');

test('circle.toml holds 25 Silicon Circle members + Covenant Counsellor across 5 tiers', () => {
  assert.deepEqual(tiers.map((t) => t.label), ['Apex', 'Core (9)', 'Triad', 'Counsellor', 'Wave 1']);
  assert.deepEqual(tiers.map((t) => t.js_tier), ['apex', 'core', 'triad', 'covenant', 'wave1']);
  assert.equal(members.length, 26);
  const count = (id) => members.filter((m) => m.tier === id).length;
  assert.deepEqual([count('apex'), count('core'), count('triad'), count('covenant'), count('wave1')], [1, 9, 3, 1, 12]);
  assert.equal(members.find((m) => m.tier === 'apex').id, 'overseer');
  assert.equal(members.find((m) => m.tier === 'covenant').id, 'covenant-counsellor');
});

test('circle.toml members match the torus companions id for id, tier for tier, and pillar for pillar', () => {
  const jsTier = Object.fromEntries(tiers.map((t) => [t.id, t.js_tier]));
  const fromData = members.map((m) => m.id + ':' + jsTier[m.tier] + ':' + m.pillar).sort();
  const fromJs = demo.COMPANIONS.map((c) => c.id + ':' + c.tier + ':' + c.pillar).sort();
  assert.deepEqual(fromData, fromJs);
});

test('public marks exactly the 15 Silicon Companions with templates', () => {
  const pub = members.filter((m) => m.public);
  assert.equal(pub.length, 15);
  assert.ok(pub.every((m) => m.tier === 'triad' || m.tier === 'wave1'));
  const bots = tables(read('data/homepage.toml'), 'public_bots');
  assert.equal(bots.length, 15);
  const botNames = bots.map((b) => b.title.split(' · ')[0]).sort();
  assert.deepEqual(pub.map((m) => m.name).sort(), botNames);
  for (const id of ['tool-technician', 'form-forger', 'covenant-counsellor']) {
    const m = members.find((x) => x.id === id);
    assert.equal(m.public, false);
  }
});

test('v6.4 atlas tile indices: 0..24 for the 25 Silicon Circle seats and -1 for Covenant Counsellor', () => {
  const tt = demo.COMPANIONS.find((c) => c.id === 'tool-technician');
  const ff = demo.COMPANIONS.find((c) => c.id === 'form-forger');
  const cc = demo.COMPANIONS.find((c) => c.id === 'covenant-counsellor');
  assert.equal(tt.tile, 8);
  assert.equal(ff.tile, 9);
  assert.equal(cc.tile, -1);
});
