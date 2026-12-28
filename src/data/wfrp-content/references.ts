import { CONTENT_SOURCES, type ContentCategory, type ContentRecord } from '.';
import { WFRP_CONTENT_ES } from './es';
import type { Locale } from '@/i18n/types';

const spanish = new Map(WFRP_CONTENT_ES.map(entry => [entry.id, entry]));

export type ContentOverlay = Partial<ContentRecord> & {
  levelNames?: string[];
  levelItems?: string[];
  groupPage?: string;
};

export function applyOverlay(base: ContentRecord, overlay: ContentOverlay | null): ContentRecord {
  if (!overlay) return base;
  const { levelNames, levelItems, ...display } = overlay;
  const result = { ...base, ...display };
  // A page identifies an edition. A missing translation is not an English page.
  if (overlay.groupPage) result.page = `Grupo: ${overlay.groupPage}`;
  else if (!overlay.page) delete result.page;
  if (Array.isArray(base.levels) && (levelNames || levelItems)) {
    result.levels = base.levels.map((level, i) => ({
      ...level,
      name: levelNames?.[i] ?? level.name,
      items: levelItems?.[i] ?? level.items,
    }));
  }
  return result;
}

function fold(name: string) {
  return name.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

// Use the same names for legacy character lookup and search. SQLite NOCASE
// alone doesn't handle accented Spanish capitals or unaccented queries.
function names(record: ContentRecord): string[] {
  const es = spanish.get(record.id);
  return es ? [record.name, es.name, ...(es.aliases ?? [])] : [record.name];
}

const indexes = new Map<ContentCategory, Map<string, ContentRecord>>();
export function findReference(category: ContentCategory, name: string, id?: string) {
  let index = indexes.get(category);
  if (!index) {
    index = new Map();
    for (const row of CONTENT_SOURCES[category]) {
      index.set(row.id, row);
      for (const label of names(row)) {
        const key = fold(label);
        if (key && !index.has(key)) index.set(key, row);
      }
    }
    indexes.set(category, index);
  }
  return index.get(id ?? fold(name));
}

export function localizeReference(record: ContentRecord, locale: Locale) {
  return applyOverlay(record, locale === 'es' ? spanish.get(record.id) ?? null : null);
}

// Resolve saved grants for display only. A player's edits take priority over
// library text; older grants without links can still recover missing text.
export function displayGrant<T extends {
  name: string; contentId?: string; description?: string; tests?: string; page?: string;
}>(category: 'skill' | 'talent', grant: T, locale: Locale): T {
  const base = findReference(category, grant.name, grant.contentId);
  if (!base) return grant;
  const es = spanish.get(base.id);
  const row = localizeReference(base, locale);
  const custom = grant.description && grant.description !== base.description && grant.description !== es?.description;
  if (custom) return grant;
  return {
    ...grant,
    name: names(base).includes(grant.name) ? row.name : grant.name,
    description: row.description ?? grant.description,
    page: row.page,
    ...(category === 'talent' && (!grant.tests || grant.tests === base.tests || grant.tests === es?.tests)
      ? { tests: row.tests } : {}),
  };
}

export function matchingIds(category: ContentCategory, query: string, locale: Locale, limit: number) {
  const key = fold(query);
  return CONTENT_SOURCES[category].flatMap(record => {
    const es = spanish.get(record.id);
    const labels = names(record);
    if (category === 'career') {
      if (Array.isArray(record.levels)) labels.push(...record.levels.map(level => level.name));
      labels.push(...(es?.levelNames ?? []));
    }
    const matches = labels.map(fold).filter(label => label.includes(key));
    if (!matches.length) return [];
    const rank = matches.includes(key) ? 0 : matches.some(label => label.startsWith(key)) ? 1 : 2;
    const title = locale === 'es' && es ? es.name : record.name;
    return [{ id: record.id, rank, title }];
  }).sort((a, b) => a.rank - b.rank || a.title.localeCompare(b.title, locale))
    .slice(0, limit).map(row => row.id);
}
