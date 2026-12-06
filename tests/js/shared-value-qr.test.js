const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const jsQR = require('../vendor/jsQR.js');

const ROOT = path.resolve(__dirname, '..', '..');

const ADDRESSES = {
  EVM: '0x2206294B39d3a9AFFBE85D6E226E50B254ffada1',
  SOL: '7pdBjG7eUZde3F7uAEoWTUwxRJ4puXYn9EssLh4FkxPH',
  ALPH: '15JipUxqMsXB2DvY5XwXz8s6x8b8mUFcVRrVhrLhdPXvd',
  TON: 'UQAaUjvBO8J1hLOAAOcIhs-I_EMvugASqBPrKN3sXDB0p13e',
};

function parseWallets(toml) {
  const assets = [];
  const wallets = [];
  let current = null;
  let bucket = null;
  for (const raw of toml.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    if (line === '[[assets]]') {
      current = {};
      assets.push(current);
      bucket = 'asset';
      continue;
    }
    if (line === '[[wallets]]') {
      current = {};
      wallets.push(current);
      bucket = 'wallet';
      continue;
    }
    const match = line.match(/^([A-Za-z0-9_]+)\s*=\s*(.+)$/);
    if (!match || !current) continue;
    const key = match[1];
    let value = match[2].trim();
    if (value.startsWith('[')) {
      current[key] = value.slice(1, -1).split(',').map((part) => part.trim().replace(/^"|"$/g, ''));
    } else if (value.startsWith('"') && value.endsWith('"')) {
      current[key] = value.slice(1, -1);
    } else {
      current[key] = value;
    }
    current.kind = bucket;
  }
  return { assets, wallets };
}

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

function sampleRow(row, width, bitDepth) {
  if (bitDepth === 8) return row.subarray(0, width);
  const values = new Uint8Array(width);
  const max = (1 << bitDepth) - 1;
  let bit = 0;
  for (let x = 0; x < width; x++) {
    const shift = 8 - bitDepth - (bit % 8);
    values[x] = Math.round(((row[bit >> 3] >> shift) & max) * 255 / max);
    bit += bitDepth;
  }
  return values;
}

function decodePng(buf) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  if (!buf.subarray(0, 8).equals(sig)) throw new Error('not a png');
  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  let interlace = 0;
  const idat = [];
  let palette = null;
  let trns = null;
  while (offset < buf.length) {
    const length = buf.readUInt32BE(offset);
    offset += 4;
    const type = buf.toString('ascii', offset, offset + 4);
    offset += 4;
    const data = buf.subarray(offset, offset + length);
    offset += length;
    offset += 4;
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
      interlace = data[12];
    } else if (type === 'PLTE') {
      palette = data;
    } else if (type === 'tRNS') {
      trns = data;
    } else if (type === 'IDAT') {
      idat.push(data);
    } else if (type === 'IEND') {
      break;
    }
  }
  if (interlace !== 0) throw new Error('interlaced png');
  const channels = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[colorType];
  if (!channels) throw new Error('unsupported color type ' + colorType);
  if (bitDepth !== 8 && !(colorType === 0 && [1, 2, 4].includes(bitDepth))) {
    throw new Error('unsupported bit depth ' + bitDepth);
  }
  const inflated = zlib.inflateSync(Buffer.concat(idat));
  const stride = Math.ceil(width * channels * bitDepth / 8);
  const bpp = Math.max(1, Math.ceil(channels * bitDepth / 8));
  const out = new Uint8ClampedArray(width * height * 4);
  let i = 0;
  const prev = Buffer.alloc(stride);
  const row = Buffer.alloc(stride);
  for (let y = 0; y < height; y++) {
    const filter = inflated[i++];
    for (let x = 0; x < stride; x++) row[x] = inflated[i++];
    for (let x = 0; x < stride; x++) {
      const left = x >= bpp ? row[x - bpp] : 0;
      const up = prev[x];
      const ul = x >= bpp ? prev[x - bpp] : 0;
      if (filter === 1) row[x] = (row[x] + left) & 255;
      else if (filter === 2) row[x] = (row[x] + up) & 255;
      else if (filter === 3) row[x] = (row[x] + ((left + up) >> 1)) & 255;
      else if (filter === 4) row[x] = (row[x] + paeth(left, up, ul)) & 255;
      else if (filter !== 0) throw new Error('bad png filter ' + filter);
    }
    const samples = colorType === 0 && bitDepth < 8 ? sampleRow(row, width, bitDepth) : row;
    for (let x = 0; x < width; x++) {
      let r;
      let g;
      let b;
      let a = 255;
      if (colorType === 0) {
        r = g = b = samples[x];
      } else if (colorType === 2) {
        r = row[x * 3];
        g = row[x * 3 + 1];
        b = row[x * 3 + 2];
      } else if (colorType === 4) {
        r = g = b = row[x * 2];
        a = row[x * 2 + 1];
      } else if (colorType === 6) {
        r = row[x * 4];
        g = row[x * 4 + 1];
        b = row[x * 4 + 2];
        a = row[x * 4 + 3];
      } else {
        const idx = row[x];
        r = palette[idx * 3];
        g = palette[idx * 3 + 1];
        b = palette[idx * 3 + 2];
        if (trns && idx < trns.length) a = trns[idx];
      }
      const p = (y * width + x) * 4;
      out[p] = r;
      out[p + 1] = g;
      out[p + 2] = b;
      out[p + 3] = a;
    }
    row.copy(prev);
  }
  return { width, height, data: out };
}

function readQr(file) {
  const png = decodePng(fs.readFileSync(file));
  const code = jsQR(png.data, png.width, png.height, { inversionAttempts: 'attemptBoth' });
  if (!code) throw new Error('QR did not decode: ' + file);
  return { payload: code.data, width: png.width, height: png.height, data: png.data };
}

function attr(tag, name) {
  const quoted = tag.match(new RegExp('\\b' + name + '="([^"]*)"'));
  if (quoted) return quoted[1];
  const bare = tag.match(new RegExp('\\b' + name + '=([^\\s>]+)'));
  return bare ? bare[1] : null;
}

function edgeIsLight(png, margin) {
  const { width, height, data } = png;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const onEdge = x < margin || y < margin || x >= width - margin || y >= height - margin;
      if (!onEdge) continue;
      const p = (y * width + x) * 4;
      if (data[p] < 250 || data[p + 1] < 250 || data[p + 2] < 250) return false;
    }
  }
  return true;
}

test('Shared Value addresses are unchanged and only list known assets', () => {
  const toml = fs.readFileSync(path.join(ROOT, 'data', 'wallets.toml'), 'utf8');
  const { assets, wallets } = parseWallets(toml);
  assert.equal(wallets.length, 4);
  const bySymbol = new Map(assets.map((asset) => [asset.ticker, asset]));
  const seen = new Set();
  for (const wallet of wallets) {
    assert.equal(wallet.address, ADDRESSES[wallet.symbol], wallet.symbol);
    assert.equal(seen.has(wallet.address), false);
    seen.add(wallet.address);
    assert.ok(Array.isArray(wallet.assets) && wallet.assets.length > 0, wallet.symbol);
    for (const ticker of wallet.assets) {
      const asset = bySymbol.get(ticker);
      assert.ok(asset, ticker);
      assert.match(asset.icon, /^\/icons\/networks\/[a-z0-9-]+\.svg$/);
      assert.equal(fs.existsSync(path.join(ROOT, 'static', asset.icon)), true, asset.icon);
      const svg = fs.readFileSync(path.join(ROOT, 'static', asset.icon), 'utf8');
      assert.equal(/<script|https?:\/\/(?!www\.w3\.org)/i.test(svg), false, asset.icon);
    }
  }
  assert.deepEqual(wallets.find((w) => w.symbol === 'EVM').assets, ['ETH', 'POL', 'BNB', 'ARB', 'MON', 'SEI', 'PAXG']);
  assert.deepEqual(wallets.find((w) => w.symbol === 'SOL').assets, ['SOL']);
  assert.deepEqual(wallets.find((w) => w.symbol === 'ALPH').assets, ['ALPH']);
  assert.deepEqual(wallets.find((w) => w.symbol === 'TON').assets, ['GRAM']);
  for (const absent of ['TRON', 'XLM', 'SUI', 'TRX']) {
    assert.equal(toml.includes('"' + absent + '"'), false);
  }
});

test('the Sharing is Caring template encodes the raw Shared Value address', () => {
  const layout = fs.readFileSync(path.join(ROOT, 'themes', 'Compendium', 'layouts', 'partials', 'shared-value.html'), 'utf8');
  assert.match(layout, /id="shared-value"/);
  assert.match(layout, /images\.QR \$wallet\.address/);
  assert.equal(/ethereum:|solana:|ton:|amount=|bitcoin:/i.test(layout), false);
  assert.match(layout, /class="copy-address"/);
  assert.match(layout, /QR code for the \{\{ \$wallet\.symbol \}\} Shared Value wallet address/);
  assert.equal(/\b(?:donations?|donate|tips)\b/i.test(layout), false);
});

test('every built QR payload equals the displayed Shared Value address', () => {
  const htmlPath = path.join(ROOT, 'public', 'sharing-is-caring', 'index.html');
  if (!fs.existsSync(htmlPath)) {
    console.log('public/sharing-is-caring/index.html is not built yet; decode step runs from build.sh after Hugo');
    return;
  }
  const html = fs.readFileSync(htmlPath, 'utf8');
  const swPath = path.join(ROOT, 'public', 'sw.js');
  assert.equal(fs.existsSync(swPath), true, 'service worker must be generated before this check');
  const sw = fs.readFileSync(swPath, 'utf8');
  const marker = html.includes('id=shared-value ') ? 'id=shared-value ' : 'id="shared-value"';
  const start = html.indexOf(marker);
  assert.ok(start >= 0, 'shared value section missing from /sharing-is-caring/');
  const rest = html.slice(start);
  const end = rest.search(/<\/main>/);
  assert.ok(end > 0, 'shared value section has no closing main');
  const body = rest.slice(0, end);
  assert.equal(/https?:\/\//.test(body), false, 'Shared Value markup must stay same-origin');
  const cards = body.split(/<article class="card wallet-card">/).slice(1);
  assert.equal(cards.length, 4);
  const toml = parseWallets(fs.readFileSync(path.join(ROOT, 'data', 'wallets.toml'), 'utf8'));
  const seen = new Set();
  for (const card of cards) {
    const addressTag = card.match(/<p class="?wallet-address"?>([^<]+)<\/p>/);
    assert.ok(addressTag, 'displayed address missing');
    const address = addressTag[1];
    const buttonTag = card.match(/<button\b[^>]*>Copy<\/button>/);
    assert.ok(buttonTag, 'copy button changed');
    assert.equal(attr(buttonTag[0], 'data-address'), address);
    assert.equal(attr(buttonTag[0], 'class'), 'copy-address');
    const symbol = Object.keys(ADDRESSES).find((key) => ADDRESSES[key] === address);
    assert.ok(symbol, address);
    assert.equal(attr(buttonTag[0], 'aria-label'), 'Copy ' + symbol + ' address');
    assert.equal(address, ADDRESSES[symbol]);
    seen.add(symbol);
    const alts = [...card.matchAll(/\balt="([^"]+)"/g)].map((match) => match[1]);
    assert.ok(alts.includes('QR code for the ' + symbol + ' Shared Value wallet address'));
    const aria = [...card.matchAll(/\baria-label="([^"]+)"/g)].map((match) => match[1]);
    assert.ok(aria.includes('QR code for the ' + symbol + ' Shared Value wallet address'));
    const wallet = toml.wallets.find((item) => item.symbol === symbol);
    for (const ticker of wallet.assets) {
      const asset = toml.assets.find((item) => item.ticker === ticker);
      const label = asset.ticker + ', ' + asset.network;
      assert.ok(alts.includes(label), label);
      assert.ok(aria.includes(label), label);
      assert.ok(card.includes('>' + ticker + '<'), ticker);
      assert.ok(sw.includes("'" + asset.icon + "'"), asset.icon);
    }
    const srcs = [...card.matchAll(/<img\b[^>]*\bclass="?wallet-qr-img"?[^>]*>/g)].map((match) => attr(match[0], 'src'));
    assert.equal(srcs.length, 2);
    assert.equal(srcs[0], srcs[1]);
    assert.match(srcs[0], /^\/images\/qr\/qr_[0-9a-f]+\.png$/);
    const file = path.join(ROOT, 'public', srcs[0].slice(1));
    const decoded = readQr(file);
    assert.equal(decoded.payload, address);
    assert.equal(decoded.width, decoded.height);
    assert.ok(decoded.width >= 150, 'QR is ' + decoded.width + 'px');
    assert.equal(edgeIsLight({ width: decoded.width, height: decoded.height, data: decoded.data }, 8), true);
    assert.ok(sw.includes("'" + srcs[0] + "'"), srcs[0]);
  }
  assert.deepEqual([...seen].sort(), ['ALPH', 'EVM', 'SOL', 'TON']);
});
