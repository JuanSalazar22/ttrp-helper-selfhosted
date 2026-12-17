import fs from 'node:fs';
import path from 'node:path';

const databaseFile = dir => path.join(dir, 'characters.sqlite');
const safeName = id => id.replace(/[^a-zA-Z0-9_-]/g, '');
const jsonFile = (dir, uid) => path.join(dir, `characters-${safeName(uid)}.json`);
const jsonFiles = dir => fs.readdirSync(dir).filter(f => f.startsWith('characters-') && f.endsWith('.json'));

function atomicWrite(file, content) {
  fs.writeFileSync(file + '.tmp', content, { mode: 0o600 });
  fs.renameSync(file + '.tmp', file);
}

function readRows(file) {
  const rows = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!Array.isArray(rows)) throw new Error(`Expected character array in ${file}`);
  return rows;
}

function jsonRows(dir) {
  function list(uid) {
    try { return readRows(jsonFile(dir, uid)); }
    catch (error) {
      if (error.code === 'ENOENT') return [];
      throw error;
    }
  }
  const save = (uid, rows) => atomicWrite(jsonFile(dir, uid), JSON.stringify(rows, null, 2));
  return {
    list,
    get: (uid, id) => list(uid).find(c => c.id === id),
    change(uid, id, edit) {
      const rows = list(uid);
      const i = rows.findIndex(c => c.id === id);
      const next = edit(rows[i]);
      if (!next) return;
      rows[i < 0 ? rows.length : i] = next;
      save(uid, rows);
      return next;
    },
    clear(uid, now) {
      save(uid, list(uid).map(c => ({ ...c, deleted_at: now, portrait_updated_at: null })));
    },
    purge(uid) { fs.rmSync(jsonFile(dir, uid), { force: true }); },
    close() {},
  };
}

function database(dir, readOnly = false) {
  // Keep JSON-only installations independent of the optional Node SQLite module.
  const sqlite = process.getBuiltinModule?.('node:sqlite');
  if (!sqlite) throw new Error('SQLite storage requires a current Node 22 or newer');
  return new sqlite.DatabaseSync(databaseFile(dir), { readOnly });
}

function existingDatabase(dir, readOnly = false) {
  if (!fs.existsSync(databaseFile(dir))) throw new Error('Run the character migration before selecting sqlite');
  const db = database(dir, readOnly);
  try {
    if (db.prepare('PRAGMA user_version').get().user_version !== 1) {
      throw new Error('Missing or unsupported character database version');
    }
    if (!db.prepare('SELECT 1 FROM characters LIMIT 1').get()
        && jsonFiles(dir).some(file => readRows(path.join(dir, file)).length > 0)) {
      throw new Error('Empty SQLite database alongside populated character JSON; check the restore');
    }
    return db;
  } catch (error) {
    db.close();
    throw error;
  }
}

function sqliteRows(db) {
  const select = db.prepare('SELECT payload FROM characters WHERE uid = ? ORDER BY rowid');
  const one = db.prepare('SELECT payload FROM characters WHERE uid = ? AND id = ?');
  const upsert = db.prepare(`INSERT INTO characters (uid, id, payload) VALUES (?, ?, ?)
    ON CONFLICT(uid, id) DO UPDATE SET payload = excluded.payload`);
  const clear = db.prepare(`UPDATE characters SET payload =
    json_set(payload, '$.deleted_at', ?, '$.portrait_updated_at', NULL) WHERE uid = ?`);
  const purge = db.prepare('DELETE FROM characters WHERE uid = ?');
  function get(uid, id) {
    const row = one.get(uid, id);
    if (row) return JSON.parse(row.payload);
  }
  return {
    list: uid => select.all(uid).map(row => JSON.parse(row.payload)),
    get,
    change(uid, id, edit) {
      // The single API process never yields between reading and replacing this row.
      const next = edit(get(uid, id));
      if (!next) return;
      upsert.run(uid, id, JSON.stringify(next));
      return next;
    },
    clear: (uid, now) => clear.run(now, uid),
    purge: uid => purge.run(uid),
    close: () => db.close(),
  };
}

// Pull clients use timestamp equality to detect changes, including rapid consecutive PUTs.
function timestamp(previous) {
  return new Date(Math.max(Date.now(), (Date.parse(previous) || 0) + 1)).toISOString();
}

export function openCharacters(dir, mode = 'json') {
  if (mode !== 'json' && mode !== 'sqlite') throw new Error('CHARACTER_STORE must be json or sqlite');
  if (mode === 'json' && fs.existsSync(databaseFile(dir))) {
    throw new Error('characters.sqlite exists; select sqlite or complete the offline JSON rollback');
  }
  const rows = mode === 'json' ? jsonRows(dir) : sqliteRows(existingDatabase(dir));
  const portraits = uid => path.join(dir, 'portraits', safeName(uid));
  const portraitFile = (uid, id) => path.join(portraits(uid), safeName(id) + '.jpg');
  return {
    list: rows.list, get: rows.get, close: rows.close, portraitFile,
    put(uid, id, { system, data }) {
      return rows.change(uid, id, c => ({
        ...c, id, system, data, updated_at: timestamp(c?.updated_at), deleted_at: null,
        portrait_updated_at: c?.deleted_at ? null : c?.portrait_updated_at,
      })).updated_at;
    },
    remove(uid, id) {
      rows.change(uid, id, c => c && ({ ...c, deleted_at: timestamp(), portrait_updated_at: null }));
      fs.rmSync(portraitFile(uid, id), { force: true });
    },
    clear(uid) {
      rows.clear(uid, timestamp());
      fs.rmSync(portraits(uid), { recursive: true, force: true });
    },
    purge(uid) {
      rows.purge(uid);
      // A migrated installation can still have the original JSON on disk.
      if (mode === 'sqlite') fs.rmSync(jsonFile(dir, uid), { force: true });
      fs.rmSync(portraits(uid), { recursive: true, force: true });
    },
    putPortrait(uid, id, bytes) {
      return rows.change(uid, id, c => {
        if (!c || c.deleted_at) return;
        fs.mkdirSync(portraits(uid), { recursive: true });
        atomicWrite(portraitFile(uid, id), bytes);
        return { ...c, portrait_updated_at: timestamp(c.portrait_updated_at) };
      })?.portrait_updated_at;
    },
    removePortrait(uid, id) {
      rows.change(uid, id, c => c && ({ ...c, portrait_updated_at: null }));
      fs.rmSync(portraitFile(uid, id), { force: true });
    },
  };
}

function checkDatabase(db) {
  if (db.prepare('PRAGMA integrity_check').get().integrity_check !== 'ok') {
    throw new Error('Character database integrity check failed');
  }
}

export function migrateToSQLite(dir, { allowEmpty = false } = {}) {
  if (fs.existsSync(databaseFile(dir))) throw new Error('Refusing to overwrite characters.sqlite');
  const stage = fs.mkdtempSync(path.join(dir, '.character-migration-'));
  let count = 0;
  try {
    fs.writeFileSync(databaseFile(stage), '', { mode: 0o600, flag: 'wx' });
    const db = database(stage);
    try {
      db.exec(`BEGIN;
        CREATE TABLE characters (
          uid TEXT NOT NULL, id TEXT NOT NULL, payload TEXT NOT NULL CHECK(json_valid(payload)),
          PRIMARY KEY (uid, id)
        ) STRICT;
        CREATE INDEX characters_by_user ON characters(uid);
        PRAGMA user_version = 1;`);
      const insert = db.prepare('INSERT INTO characters (uid, id, payload) VALUES (?, ?, ?)');
      for (const file of jsonFiles(dir)) {
        const uid = /^characters-([a-zA-Z0-9_-]+)\.json$/.exec(file)?.[1];
        if (!uid) throw new Error(`Invalid character filename: ${file}`);
        for (const row of readRows(path.join(dir, file))) {
          if (typeof row?.id !== 'string' || !row.id || typeof row.system !== 'string'
              || !Object.hasOwn(row, 'data') || typeof row.updated_at !== 'string') {
            throw new Error(`Invalid character in ${file}`);
          }
          insert.run(uid, row.id, JSON.stringify(row));
          count++;
        }
      }
      if (!count && !allowEmpty) throw new Error('Empty character source; check DATA_DIR or use --allow-empty');
      db.exec('COMMIT');
      checkDatabase(db);
    } finally {
      db.close();
    }
    // Publish only the complete, closed database. A hard link cannot replace another file.
    fs.linkSync(databaseFile(stage), databaseFile(dir));
    return count;
  } finally {
    fs.rmSync(stage, { recursive: true, force: true });
  }
}

export function exportJSON(dir, destination) {
  const db = existingDatabase(dir, true);
  try {
    checkDatabase(db);
    fs.mkdirSync(destination, { mode: 0o700 });
    const select = db.prepare('SELECT payload FROM characters WHERE uid = ? ORDER BY rowid');
    let count = 0;
    for (const { uid } of db.prepare('SELECT DISTINCT uid FROM characters').all()) {
      const rows = select.all(uid).map(row => JSON.parse(row.payload));
      fs.writeFileSync(jsonFile(destination, uid), JSON.stringify(rows, null, 2), { flag: 'wx', mode: 0o600 });
      count += rows.length;
    }
    return count;
  } finally {
    db.close();
  }
}
