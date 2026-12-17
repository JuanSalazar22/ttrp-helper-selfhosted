import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { openCharacters, migrateToSQLite, exportJSON } from '../character-store.js';
import { characterRoutes } from '../character-routes.js';

function temporary(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'character-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

const sheet = { system: 'example', data: { name: 'Árbol', level: 2 } };
const original = {
  id: 'same', ...sheet, updated_at: '2026-01-02T03:04:05.000Z', deleted_at: null,
  portrait_updated_at: '2026-01-03T03:04:05.000Z', extra: { keep: true },
};
// The original server removed the JPEG but left the timestamp on tombstones.
const tombstone = { ...original, id: 'gone', deleted_at: original.updated_at };
const image = { image: 'data:image/jpeg;base64,QUJD' };

function fixture(t) {
  const dir = temporary(t);
  fs.writeFileSync(path.join(dir, 'characters-user_A.json'), JSON.stringify([original, tombstone]));
  fs.writeFileSync(path.join(dir, 'characters-user-B.json'), JSON.stringify([{ ...original, data: {} }]));
  fs.mkdirSync(path.join(dir, 'portraits/user_A'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'portraits/user_A/same.jpg'), 'before');
  return dir;
}

test('default JSON and explicit SQLite startup refuse unsafe switches', (t) => {
  const dir = temporary(t);
  const file = path.join(dir, 'characters.sqlite');
  assert.throws(() => openCharacters(dir, 'typo'), /CHARACTER_STORE/);
  assert.throws(() => openCharacters(dir, 'sqlite'), /migrat/i);
  assert.throws(() => migrateToSQLite(dir), /empty/i);
  assert.equal(fs.existsSync(file), false);
  assert.deepEqual(openCharacters(dir).list('new'), []);
  fs.writeFileSync(file, '');
  assert.throws(() => openCharacters(dir, 'sqlite'), /version|migrat/i);
  fs.unlinkSync(file);
  assert.equal(migrateToSQLite(dir, { allowEmpty: true }), 0);
  assert.throws(() => openCharacters(dir), /sqlite/i);
  const store = openCharacters(dir, 'sqlite');
  assert.deepEqual(store.list('new'), []);
  store.close();
  fs.writeFileSync(path.join(dir, 'characters-existing.json'), JSON.stringify([original]));
  assert.throws(() => openCharacters(dir, 'sqlite'), /empty/i);
});

test('bad source or duplicate IDs abort migration without publishing a partial store', (t) => {
  const dir = fixture(t);
  for (const bad of ['{', '{}', '[{}]', JSON.stringify([original, original])]) {
    fs.writeFileSync(path.join(dir, 'characters-z.json'), bad);
    assert.throws(() => migrateToSQLite(dir));
    assert.equal(fs.existsSync(path.join(dir, 'characters.sqlite')), false);
    assert.deepEqual(openCharacters(dir).list('user_A'), [original, tombstone]);
  }
});

test('offline migration, restore and JSON rollback keep order, current edits and portraits', (t) => {
  const dir = fixture(t);
  const source = path.join(dir, 'characters-user_A.json');
  const before = fs.readFileSync(source);
  assert.equal(migrateToSQLite(dir), 3);
  assert.throws(() => migrateToSQLite(dir));
  assert.deepEqual(fs.readFileSync(source), before);
  const store = openCharacters(dir, 'sqlite');
  assert.deepEqual(store.list('user_A'), [original, tombstone]);
  store.put('user_A', 'same', { ...sheet, data: { name: 'New' } });
  store.put('user_A', 'a', sheet);
  const current = store.list('user_A');
  assert.deepEqual(current.map(c => c.id), ['same', 'gone', 'a']);
  assert.equal(current[0].data.name, 'New');
  assert.deepEqual(current[0].extra, original.extra);
  store.close();

  const restored = temporary(t);
  fs.cpSync(dir, restored, { recursive: true });
  const copy = openCharacters(restored, 'sqlite');
  assert.deepEqual(copy.list('user_A'), current);
  assert.equal(fs.readFileSync(copy.portraitFile('user_A', 'same'), 'utf8'), 'before');
  copy.close();
  const rollback = path.join(restored, 'export');
  assert.equal(exportJSON(restored, rollback), 4);
  assert.throws(() => exportJSON(restored, rollback));
  assert.deepEqual(openCharacters(rollback).list('user_A'), current);
  assert.deepEqual(openCharacters(rollback).get('user-B', 'same').data, {});
});

for (const mode of ['json', 'sqlite']) {
  test(`${mode}: API starts with synthetic data and routes character requests`, async (t) => {
    const dir = fixture(t);
    const options = {
      cwd: new URL('../', import.meta.url),
      env: { DATA_DIR: dir, CHARACTER_STORE: mode, PORT: '0' },
      timeout: 10000,
    };
    if (mode === 'sqlite') {
      const run = command => execFileSync(process.execPath, ['migrate-characters.js', command],
        { ...options, encoding: 'utf8', stdio: 'pipe' });
      assert.match(run('to-sqlite'), /Migrated 3/);
      assert.match(run('export-json'), /Exported 3/);
    }
    const server = spawn(process.execPath, ['server.js'], options);
    const closed = once(server, 'close');
    let errors = '';
    server.stderr.on('data', data => { errors += data; });
    try {
      const { value } = await server.stdout[Symbol.asyncIterator]().next();
      const port = Number(value?.toString().match(/listening on :(\d+)/)?.[1]);
      assert.ok(port, errors || `Bad startup message: ${value}`);
      const url = `http://127.0.0.1:${port}/api`;
      assert.equal((await fetch(`${url}/health`)).status, 200);
      assert.equal((await fetch(`${url}/characters`)).status, 401);
      assert.equal((await fetch(`${url}/characters/same/portrait`, { method: 'PUT' })).status, 401);
    } finally {
      server.kill();
      await closed;
    }
  });

  function setup(t) {
    const dir = fixture(t);
    if (mode === 'sqlite') migrateToSQLite(dir);
    const store = openCharacters(dir, mode);
    t.after(() => store.close());
    const routes = characterRoutes(store, req => req.user, req => req.body,
      (_, status, body) => ({ status, body }));
    const call = (route, body, id = 'same', uid = 'user_A') =>
      routes[route]({ method: route.split(' ')[0], user: { id: uid }, body }, null, id);
    return { dir, store, call };
  }

  test(`${mode}: overlapping uploads preserve other edits and cannot revive deleted rows`, async (t) => {
    const { store, call } = setup(t);
    const upload = Promise.withResolvers();
    const pending = call('PUT /api/characters/:id/portrait', upload.promise);
    const updated = await call('PUT /api/characters/:id', {
      ...sheet, data: { name: 'Edited' }, portrait_updated_at: 'stale',
    });
    await Promise.all(Array.from({ length: 12 }, (_, i) => call('PUT /api/characters/:id', sheet, `c${i}`)));
    upload.resolve(image);
    const { status, body } = await pending;
    assert.equal(status, 200);
    assert.deepEqual(store.get('user_A', 'same'), {
      ...original, data: { name: 'Edited' }, updated_at: updated.body.updated_at,
      portrait_updated_at: body.portrait_updated_at,
    });
    assert.equal(store.list('user_A').length, 14);
    assert.deepEqual(store.get('user-B', 'same').data, {});
    assert.equal(fs.readFileSync(store.portraitFile('user_A', 'same'), 'utf8'), 'ABC');
    await call('PUT /api/characters/:id', sheet);
    assert.equal(store.get('user_A', 'same').portrait_updated_at, body.portrait_updated_at);

    const late = Promise.withResolvers();
    const race = call('PUT /api/characters/:id/portrait', late.promise);
    await call('POST /api/characters/:id/delete');
    late.resolve(image);
    assert.equal((await race).status, 404);
    assert.ok(store.get('user_A', 'same').deleted_at);
    assert.equal(fs.existsSync(store.portraitFile('user_A', 'same')), false);
    await call('PUT /api/characters/:id', sheet);
    assert.equal(store.get('user_A', 'same').deleted_at, null);
    assert.equal(store.get('user_A', 'same').portrait_updated_at, null);
  });

  test(`${mode}: portrait deletion, clear and account removal are user scoped`, async (t) => {
    const { dir, store, call } = setup(t);
    await call('PUT /api/characters/:id/portrait', image, 'same', 'user-B');
    assert.equal((await call('PUT /api/characters/:id/portrait', image, 'gone')).status, 404);
    await call('DELETE /api/characters/:id/portrait');
    assert.equal(store.get('user_A', 'same').portrait_updated_at, null);
    assert.equal(store.get('user_A', 'same').updated_at, original.updated_at);
    assert.equal(fs.existsSync(store.portraitFile('user_A', 'same')), false);
    await call('PUT /api/characters/:id/portrait', image);
    await call('POST /api/characters/clear');
    const { body } = await call('GET /api/characters');
    assert.equal(body.characters.length, 2);
    assert.ok(body.characters.every(c => c.deleted_at && !c.portrait_updated_at));
    assert.equal(fs.existsSync(store.portraitFile('user_A', 'same')), false);
    store.purge('user_A');
    assert.deepEqual(store.list('user_A'), []);
    assert.equal(fs.existsSync(path.join(dir, 'characters-user_A.json')), false);
    assert.equal(store.get('user-B', 'same').deleted_at, null);
    assert.equal(fs.existsSync(store.portraitFile('user-B', 'same')), true);
  });

  test(`${mode}: delayed sheet PUT keeps portrait removal, including legacy tombstones`, async (t) => {
    const { store, call } = setup(t);
    const edit = Promise.withResolvers();
    const pending = call('PUT /api/characters/:id', edit.promise);
    await call('DELETE /api/characters/:id/portrait');
    edit.resolve({ ...sheet, portrait_updated_at: original.portrait_updated_at });
    await pending;
    assert.equal(store.get('user_A', 'same').portrait_updated_at, null);
    await call('PUT /api/characters/:id', sheet, 'gone');
    const revived = store.get('user_A', 'gone');
    assert.equal(revived.deleted_at, null);
    assert.equal(revived.portrait_updated_at, null);
  });
}
