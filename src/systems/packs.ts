type FieldInfo = { id: string; label: string; labels?: Record<string, string> };
type Field = FieldInfo & (
  | { type: 'text'; initial: string }
  | { type: 'number' | 'counter'; min: number; max: number; initial: number; dice?: string }
);

export type RulesPack = { version: 1; id: string; name: string; fields: Field[] };
export type CustomCharacter = {
  system: 'custom';
  schemaVer: 1;
  name: string;
  tags: string[];
  pack: RulesPack;
  values: Record<string, number | string>;
};

export const MAX_PACK_LENGTH = 65536;
export const MAX_TEXT_LENGTH = 4000;
const MAX_PACKS = 50;

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function check(ok: unknown, field: string): asserts ok {
  if (!ok) throw new Error(`Invalid ruleset: ${field}`);
}

function isId(id: unknown): id is string {
  return typeof id === 'string' && /^[a-z][a-z0-9_-]{0,47}$/.test(id) && !(id in Object.prototype);
}

function label(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= 80;
}

function integer(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && Math.abs(value) <= 99999;
}

function parseField(raw: unknown): Field {
  check(isRecord(raw) && isId(raw.id) && label(raw.label), 'field id or label');
  const { id, type, initial, min, max, dice, labels } = raw;
  const info: FieldInfo = { id, label: raw.label };
  if (labels !== undefined) {
    check(isRecord(labels), id);
    info.labels = {};
    for (const [locale, text] of Object.entries(labels)) {
      check(/^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(locale) && label(text), id);
      info.labels[locale] = text;
    }
  }
  const keys = ['id', 'label', 'labels', 'type', 'initial'];
  if (type === 'text') {
    check(Object.keys(raw).every(k => keys.includes(k)), id);
    check(typeof initial === 'string' && initial.length <= MAX_TEXT_LENGTH, id);
    return { ...info, type, initial };
  }
  check(Object.keys(raw).every(k => [...keys, 'min', 'max', 'dice'].includes(k)), id);
  check(type === 'number' || type === 'counter', id);
  check(integer(min) && integer(max) && integer(initial) && min <= initial && initial <= max, id);
  check(type !== 'counter' || (min === 0 && max > 0), id);
  if (dice !== undefined) {
    check(typeof dice === 'string', id);
    const expr = /^([1-9]\d?)d([1-9]\d{0,2})$/.exec(dice);
    check(expr && +expr[1] <= 20 && +expr[2] >= 2 && +expr[2] <= 100, id);
    return { ...info, type, min, max, initial, dice };
  }
  return { ...info, type, min, max, initial };
}

export function parsePack(raw: unknown): RulesPack {
  check(isRecord(raw) && raw.version === 1 && isId(raw.id) && label(raw.name), 'version, id or name');
  check(Object.keys(raw).every(k => ['version', 'id', 'name', 'fields'].includes(k)), 'unknown property');
  check(Array.isArray(raw.fields) && raw.fields.length > 0 && raw.fields.length <= 64, 'fields');
  check(JSON.stringify(raw).length <= MAX_PACK_LENGTH, 'size');
  const fields = raw.fields.map(parseField);
  check(new Set(fields.map(f => f.id)).size === fields.length, 'duplicate field');
  return { version: 1, id: raw.id, name: raw.name, fields };
}

export function updateCatalog(current: RulesPack[], pack: RulesPack): RulesPack[] {
  const next = [...current.filter(item => item.id !== pack.id), pack];
  check(next.length <= MAX_PACKS, 'catalog full');
  return next;
}

export function createCustom(pack: RulesPack, name: string): CustomCharacter {
  return {
    system: 'custom', schemaVer: 1, name, tags: [], pack,
    values: Object.fromEntries(pack.fields.map(f => [f.id, f.initial])),
  };
}

export function readCustom(raw: Record<string, unknown>): CustomCharacter {
  check(raw.system === 'custom' && raw.schemaVer === 1 && typeof raw.name === 'string', 'character');
  const data = createCustom(parsePack(raw.pack), raw.name);
  check(Array.isArray(raw.tags) && raw.tags.every(tag => typeof tag === 'string'), 'tags');
  data.tags = raw.tags;
  check(isRecord(raw.values) && Object.keys(raw.values).length === data.pack.fields.length, 'values');
  for (const f of data.pack.fields) {
    const value = raw.values[f.id];
    if (f.type === 'text') {
      check(typeof value === 'string' && value.length <= MAX_TEXT_LENGTH, f.id);
    } else {
      check(integer(value) && value >= f.min && value <= f.max, f.id);
    }
    data.values[f.id] = value;
  }
  return data;
}

export function fieldLabel(field: Field, locale: string): string {
  return field.labels?.[locale] ?? field.label;
}

export function rollFor(field: Field, value: string | number): string | null {
  if (field.type === 'text' || !field.dice || typeof value !== 'number') return null;
  return `${field.dice}${value > 0 ? '+' : ''}${value || ''}`;
}
