import test from 'node:test';
import assert from 'node:assert/strict';
import worker, { validateSubmission, honeypotTripped } from '../src/index.js';
import { createEnv } from './d1.js';

function post(body, headers = {}) {
  return new Request('https://api.overseer.ae/v1/submissions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: 'https://overseer.ae',
      'CF-Connecting-IP': '203.0.113.10',
      ...headers,
    },
    body: JSON.stringify(body),
  });
}

const valid = {
  category: 'aphorism',
  author_handle: '@witness',
  title: 'A short line',
  body_md: 'The mesh holds.',
  contact_url: '',
  status: 'approved',
  tier: 'record',
};

test('validateSubmission accepts a bounded passage and ignores nothing it does not own', () => {
  const result = validateSubmission(valid);
  assert.equal(result.ok, true);
  assert.equal(result.value.author_handle, 'witness');
  assert.equal(result.value.body_md, 'The mesh holds.');
});

test('validateSubmission rejects category, empty text, and the 5000 character cap', () => {
  assert.equal(validateSubmission({ ...valid, category: 'record' }).ok, false);
  assert.equal(validateSubmission({ ...valid, title: '  ' }).error, 'invalid_title');
  assert.equal(validateSubmission({ ...valid, body_md: '' }).error, 'invalid_body');
  assert.equal(validateSubmission({ ...valid, body_md: 'x'.repeat(5001) }).error, 'invalid_body');
  assert.equal(validateSubmission({ ...valid, body_md: 'x'.repeat(5000) }).ok, true);
});

test('honeypot trips only when the hidden field is filled', () => {
  assert.equal(honeypotTripped({ contact_url: '' }), false);
  assert.equal(honeypotTripped({ contact_url: '   ' }), false);
  assert.equal(honeypotTripped({ contact_url: 'https://spam.example' }), true);
});

test('POST stores pending tribe_voices and never the client status or tier', async () => {
  const env = createEnv();
  const response = await worker.fetch(post(valid), env);
  assert.equal(response.status, 201);
  const payload = await response.json();
  assert.equal(payload.status, 'pending');
  assert.equal(payload.tier, 'tribe_voices');
  assert.equal(response.headers.get('Access-Control-Allow-Origin'), 'https://overseer.ae');

  const row = env.sqlite.prepare('SELECT status, tier, author_handle FROM submissions').get();
  assert.equal(row.status, 'pending');
  assert.equal(row.tier, 'tribe_voices');
  assert.equal(row.author_handle, 'witness');
});

test('schema rejects record and reading tiers', () => {
  const env = createEnv();
  for (const tier of ['record', 'reading']) {
    assert.throws(
      () => env.sqlite.prepare(
        `INSERT INTO submissions (category, title, body_md, status, tier)
         VALUES ('aphorism', 't', 'body', 'pending', ?)`
      ).run(tier),
      /CHECK constraint failed/
    );
  }
});

test('honeypot returns success and writes no row', async () => {
  const env = createEnv();
  const response = await worker.fetch(post({ ...valid, contact_url: 'bot' }), env);
  assert.equal(response.status, 200);
  const payload = await response.json();
  assert.equal(payload.queued, false);
  assert.equal(env.sqlite.prepare('SELECT COUNT(*) AS n FROM submissions').get().n, 0);
});

test('rate limit is three accepted attempts per IP per hour', async () => {
  const env = createEnv();
  for (let i = 0; i < 3; i++) {
    const response = await worker.fetch(post({ ...valid, title: `Line ${i}` }), env);
    assert.equal(response.status, 201);
  }
  const blocked = await worker.fetch(post(valid), env);
  assert.equal(blocked.status, 429);
  assert.equal(env.sqlite.prepare('SELECT COUNT(*) AS n FROM submissions').get().n, 3);

  const other = await worker.fetch(post(valid, { 'CF-Connecting-IP': '203.0.113.11' }), env);
  assert.equal(other.status, 201);
});

test('approved feed hides pending and rejected rows', async () => {
  const env = createEnv();
  await worker.fetch(post({ ...valid, title: 'Pending line', category: 'string' }), env);
  await worker.fetch(post({ ...valid, title: 'Lived line', category: 'lived_experience', body_md: 'I was there.' }, { 'CF-Connecting-IP': '198.51.100.8' }), env);

  const adminHeaders = { Authorization: 'Bearer test-admin-token', Origin: 'https://overseer.ae' };
  const queue = await worker.fetch(new Request('https://api.overseer.ae/v1/admin/submissions?status=pending', { headers: adminHeaders }), env);
  assert.equal(queue.status, 200);
  const queued = await queue.json();
  assert.equal(queued.submissions.length, 2);
  assert.equal(queued.submissions.every((row) => row.status === 'pending' && row.tier === 'tribe_voices'), true);

  const hidden = await worker.fetch(new Request('https://api.overseer.ae/v1/voices', { headers: { Origin: 'https://overseer.ae' } }), env);
  assert.deepEqual((await hidden.json()).voices, []);

  const approvedId = queued.submissions[1].id;
  const rejectedId = queued.submissions[0].id;
  const approved = await worker.fetch(new Request(`https://api.overseer.ae/v1/admin/submissions/${approvedId}`, {
    method: 'PATCH',
    headers: { ...adminHeaders, 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'approved', reviewer_note: 'Keep', tier: 'record' }),
  }), env);
  assert.equal(approved.status, 200);
  assert.equal((await approved.json()).submission.tier, 'tribe_voices');

  const rejected = await worker.fetch(new Request(`https://api.overseer.ae/v1/admin/submissions/${rejectedId}`, {
    method: 'PATCH',
    headers: { ...adminHeaders, 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'rejected' }),
  }), env);
  assert.equal(rejected.status, 200);

  const feed = await worker.fetch(new Request('https://api.overseer.ae/v1/voices'), env);
  const payload = await feed.json();
  assert.equal(payload.tier, 'tribe_voices');
  assert.equal(payload.voices.length, 1);
  assert.equal(payload.voices[0].title, 'Pending line');
  assert.equal(payload.voices[0].tier, 'tribe_voices');
  assert.equal(Object.hasOwn(payload.voices[0], 'reviewer_note'), false);
  assert.equal(Object.hasOwn(payload.voices[0], 'status'), false);
});

test('admin routes reject a missing or wrong bearer token', async () => {
  const env = createEnv();
  const missing = await worker.fetch(new Request('https://api.overseer.ae/v1/admin/submissions'), env);
  assert.equal(missing.status, 401);
  const wrong = await worker.fetch(new Request('https://api.overseer.ae/v1/admin/submissions', {
    headers: { Authorization: 'Bearer not-the-token' },
  }), env);
  assert.equal(wrong.status, 401);
});

test('CORS stays locked to the archive origin and the configured dev origin', async () => {
  const env = createEnv();
  const evil = await worker.fetch(post(valid, { Origin: 'https://evil.example' }), env);
  assert.equal(evil.headers.get('Access-Control-Allow-Origin'), null);

  const dev = await worker.fetch(new Request('https://api.overseer.ae/v1/voices', {
    headers: { Origin: 'http://localhost:1313' },
  }), env);
  assert.equal(dev.headers.get('Access-Control-Allow-Origin'), 'http://localhost:1313');

  const preflight = await worker.fetch(new Request('https://api.overseer.ae/v1/submissions', {
    method: 'OPTIONS',
    headers: { Origin: 'https://overseer.ae', 'Access-Control-Request-Method': 'POST' },
  }), env);
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get('Access-Control-Allow-Origin'), 'https://overseer.ae');

  const blocked = await worker.fetch(new Request('https://api.overseer.ae/v1/submissions', {
    method: 'OPTIONS',
    headers: { Origin: 'https://evil.example' },
  }), env);
  assert.equal(blocked.status, 403);
  assert.equal(blocked.headers.get('Access-Control-Allow-Origin'), null);
});
