import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { migrateToSQLite, openCharacters } from './character-store.js';

const users = 10;
const perUser = 100;
const sheet = { system: 'synthetic', data: { notes: 'x'.repeat(2048) } };
const rows = Array.from({ length: perUser }, (_, i) => ({
  id: `c${i}`, ...sheet, updated_at: '2026-01-01T00:00:00.000Z', deleted_at: null,
}));

function rate(iterations, operation) {
  function run(i) {
    operation(`u${i % users}`, `c${Math.floor(i / users) % perUser}`);
  }
  for (let i = 0; i < 25; i++) run(i);
  const start = performance.now();
  for (let i = 0; i < iterations; i++) run(i);
  return Math.round(iterations * 1000 / (performance.now() - start));
}

console.log(`Node ${process.version} ${process.platform}/${process.arch}, ${users} users × ${perUser} sheets, ops/s`);
for (const mode of ['json', 'sqlite']) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'character-bench-'));
  try {
    for (let i = 0; i < users; i++) {
      fs.writeFileSync(path.join(dir, `characters-u${i}.json`), JSON.stringify(rows, null, 2));
    }
    if (mode === 'sqlite') migrateToSQLite(dir);
    const store = openCharacters(dir, mode);
    try {
      console.log(mode, {
        get: rate(5000, store.get),
        list: rate(500, store.list),
        put: rate(500, (uid, id) => store.put(uid, id, sheet)),
      });
    } finally {
      store.close();
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
