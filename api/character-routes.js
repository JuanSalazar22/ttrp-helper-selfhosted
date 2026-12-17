import fs from 'node:fs';

const PORTRAIT_MAX_BASE64 = 3 * 1024 * 1024;

export function characterRoutes(store, readSession, readBody, json) {
  function authenticated(handler) {
    return async (req, res, id) => {
      const user = readSession(req);
      if (!user) return json(res, 401, { error: 'not signed in' });
      // Never hold a row (or the JSON array) across a request-body await.
      let body;
      if (req.method === 'PUT') {
        body = await readBody(req);
        if (readSession(req)?.id !== user.id) return json(res, 401, { error: 'not signed in' });
      }
      return handler(res, user.id, id, body);
    };
  }

  return {
    'GET /api/characters': authenticated((res, uid) =>
      json(res, 200, { characters: store.list(uid) })),

    'POST /api/characters/clear': authenticated((res, uid) => {
      store.clear(uid);
      return json(res, 200, { ok: true });
    }),

    'PUT /api/characters/:id': authenticated((res, uid, id, body) =>
      json(res, 200, { updated_at: store.put(uid, id, body) })),

    'POST /api/characters/:id/delete': authenticated((res, uid, id) => {
      store.remove(uid, id);
      return json(res, 200, { ok: true });
    }),

    'PUT /api/characters/:id/portrait': authenticated((res, uid, id, body) => {
      const base64 = String(body.image || '').replace(/^data:image\/\w+;base64,/, '');
      if (!base64 || base64.length > PORTRAIT_MAX_BASE64) {
        return json(res, 400, { error: 'image missing or too large' });
      }
      const updated = store.putPortrait(uid, id, Buffer.from(base64, 'base64'));
      if (!updated) return json(res, 404, { error: 'character not found' });
      return json(res, 200, { portrait_updated_at: updated });
    }),

    'GET /api/characters/:id/portrait': authenticated((res, uid, id) => {
      const file = store.portraitFile(uid, id);
      if (!fs.existsSync(file)) return json(res, 404, { error: 'no portrait' });
      const bytes = fs.readFileSync(file);
      res.writeHead(200, { 'Content-Type': 'image/jpeg' });
      res.end(bytes);
    }),

    'DELETE /api/characters/:id/portrait': authenticated((res, uid, id) => {
      store.removePortrait(uid, id);
      return json(res, 200, { ok: true });
    }),
  };
}
