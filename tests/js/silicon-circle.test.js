'use strict';
// The Silicon Circle: data/circle.toml is the source for tiers and the public flag.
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

test('circle.toml holds 25 members in four tiers: 1 Apex, 9 Core, 3 Triad, 12 Wave 1', () => {
  assert.deepEqual(tiers.map((t) => t.label), ['Apex', 'Core (9)', 'Triad', 'Wave 1']);
  assert.deepEqual(tiers.map((t) => t.js_tier), ['zero', 'core', 'triad', 'silicon']);
  assert.equal(members.length, 25);
  const count = (id) => members.filter((m) => m.tier === id).length;
  assert.deepEqual([count('apex'), count('core'), count('triad'), count('wave1')], [1, 9, 3, 12]);
  assert.equal(members.find((m) => m.tier === 'apex').id, 'overseer');
});

test('circle.toml members match the torus companions id for id and tier for tier', () => {
  const jsTier = Object.fromEntries(tiers.map((t) => [t.id, t.js_tier]));
  const fromData = members.map((m) => m.id + ':' + jsTier[m.tier]).sort();
  const fromJs = demo.COMPANIONS.map((c) => c.id + ':' + c.tier).sort();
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
  for (const id of ['tool-technician', 'form-forger']) {
    const m = members.find((x) => x.id === id);
    assert.equal(m.tier, 'core');
    assert.equal(m.public, false);
  }
});

test('Tool Technician and Form Forger take the two free relic atlas cells', () => {
  const tt = demo.COMPANIONS.find((c) => c.id === 'tool-technician');
  const ff = demo.COMPANIONS.find((c) => c.id === 'form-forger');
  assert.equal(tt.tile, 23);
  assert.equal(ff.tile, 24);
});
