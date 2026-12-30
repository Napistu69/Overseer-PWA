import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const migrationsDir = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  'migrations',
);

export async function createTestEnv(overrides = {}) {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON;');
  const migrationFiles = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.sql'))
    .sort();
  for (const file of migrationFiles) {
    db.exec(fs.readFileSync(path.join(migrationsDir, file), 'utf8'));
  }

  const signingPair = await crypto.subtle.generateKey(
    { name: 'ECDSA', namedCurve: 'P-256' },
    true,
    ['sign', 'verify'],
  );
  const privateJwk = await crypto.subtle.exportKey('jwk', signingPair.privateKey);
  privateJwk.kid = 'overseer-id-test-1';

  return {
    DB: wrap(db),
    sqlite: db,
    ISSUER: 'https://id.overseer.ae',
    RP_ID: 'overseer.ae',
    RP_NAME: 'the Tribe · Overseer ID',
    JWT_KID: 'overseer-id-test-1',
    JWT_PRIVATE_JWK: JSON.stringify(privateJwk),
    SESSION_SECRET: '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
    EMAIL_FROM: 'id@overseer.ae',
    EMAIL_FROM_NAME: 'the Tribe · Overseer ID',
    DEV_ORIGIN: '',
    NOW: Date.UTC(2026, 11, 28, 18, 0, 0),
    ...overrides,
  };
}

function wrap(db) {
  return {
    prepare(sql) {
      return {
        bind(...params) {
          const stmt = db.prepare(sql);
          return {
            async run() {
              const info = stmt.run(...params);
              return {
                success: true,
                meta: { changes: info.changes, last_row_id: Number(info.lastInsertRowid) },
              };
            },
            async all() {
              return { success: true, results: stmt.all(...params) };
            },
            async first() {
              return stmt.get(...params) ?? null;
            },
          };
        },
      };
    },
  };
}
