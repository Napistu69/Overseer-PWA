import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const schemaPath = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'schema.sql');

export function createEnv(overrides = {}) {
  const db = new DatabaseSync(':memory:');
  db.exec(fs.readFileSync(schemaPath, 'utf8'));
  return {
    DB: wrap(db),
    sqlite: db,
    ADMIN_TOKEN: 'test-admin-token',
    DEV_ORIGIN: 'http://localhost:1313',
    NOW: Date.UTC(2026, 11, 2, 4, 0, 0),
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
              return { success: true, meta: { changes: info.changes, last_row_id: Number(info.lastInsertRowid) } };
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
