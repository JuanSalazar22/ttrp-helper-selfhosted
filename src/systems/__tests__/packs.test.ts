import example from '../../../examples/wayfarers.rules.json';
import { cloudRowToLocalParams } from '../../sync/reconcile';
import { createCustom, fieldLabel, parsePack, rollFor, updateCatalog } from '../packs';
import { builtins, readCharacter, summarize } from '../registry';

test('a portable character opens with the same rules after export, sync and catalog replacement', () => {
  const pack = parsePack(example);
  const character = createCustom(pack, 'Iris');
  character.values.wits = -1;
  const exported = JSON.stringify(character);
  const catalog = updateCatalog([pack], { ...pack, name: 'Second edition' });
  expect(catalog.map(p => p.name)).toEqual(['Second edition']);
  const cloud = cloudRowToLocalParams({
    id: 'abc', system: 'custom', data: JSON.parse(exported),
    updated_at: new Date().toISOString(), deleted_at: null, portrait_updated_at: null,
  });
  expect(readCharacter(JSON.parse(cloud.dataJson))).toEqual(character);
  expect(character.pack.name).toBe('Wayfarers');
  expect(summarize(cloud.dataJson, 'custom').label).toBe('Wayfarers');
  const wits = pack.fields.find(f => f.id === 'wits')!;
  expect(fieldLabel(wits, 'es')).toBe('Ingenio');
  expect(fieldLabel(wits, 'fr')).toBe('Wits');
  expect(rollFor(wits, character.values.wits)).toBe('2d6-1');
});

test.each(['dnd5e', 'wfrp4e'] as const)('%s still opens through its registered factory', id => {
  const data = builtins[id].create('Mira');
  expect(readCharacter(JSON.parse(JSON.stringify(data)))).toMatchObject({ name: 'Mira', system: id });
});

test.each([
  { version: 2 }, { id: '__proto__' }, { id: 'constructor' }, { fields: [] },
  { fields: [example.fields[0], example.fields[0]] }, { name: 'x'.repeat(70000) },
  { fields: [{ ...example.fields[0], script: 'anything' }] },
  ...[{ dice: '999999d6' }, { dice: '1d0' }, { dice: '2d6+eval()' }, { min: 100 },
    { initial: 0.2 }, { labels: { es: 12 } }, { type: 'unknown' }].map(change => ({
    fields: [{ ...example.fields.find(f => f.id === 'wits'), ...change }],
  })),
])('rejects invalid rules (%#)', change => {
  expect(() => parsePack({ ...example, ...change })).toThrow();
});

test('embedded rules and saved values are checked again, without guessing an unknown system', () => {
  const data = createCustom(parsePack(example), 'Sol');
  expect(() => readCharacter({ ...data, pack: {} })).toThrow();
  expect(() => readCharacter({ ...data, values: { ...data.values, wits: 1000 } })).toThrow();
  expect(() => readCharacter({ ...data, system: 'missing' })).toThrow();
  expect(() => readCharacter({ ...data, schemaVer: 2 })).toThrow();
  expect(summarize('bad JSON', 'custom').label).toBeNull();
});
