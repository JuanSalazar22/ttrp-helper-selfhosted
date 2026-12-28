import { CONTENT_SOURCES, type ContentCategory } from '..';
import { WFRP_CONTENT_ES } from '../es';
import { applyOverlay, displayGrant, findReference, localizeReference, matchingIds } from '../references';
import { defaultContainerCapacity, mergeGrantedSkills, mergeGrantedTalents, mergeGrantedTrappings } from '@/types/wfrp4e';
import { classTrappingsForClass } from '@/data/wfrp-class-trappings';

const spanish = new Map(WFRP_CONTENT_ES.map(entry => [entry.id, entry]));

describe('WFRP bilingual book reference', () => {
  test('the translation key is unique across categories', () => {
    const ids = Object.values(CONTENT_SOURCES).flat().map(entry => entry.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(spanish.size).toBe(WFRP_CONTENT_ES.length);
    expect([...spanish.keys()].sort()).toEqual(ids.sort());
  });

  test('containers picked in Spanish still resolve their English-keyed capacity', () => {
    for (const [es, capacity] of [['Mochila', 2], ['Saco grande', 3], ['Alforjas', 4]] as const) {
      expect(defaultContainerCapacity(findReference('trapping', es)!.name)).toBe(capacity);
    }
  });

  test('Absolute Purity uses the Archives of the Empire III roll in both languages', () => {
    const prayer = findReference('prayer', 'Absolute Purity')!;
    expect(prayer.page).toBe('p. 55');
    expect(prayer.description).toContain('1d10 Wounds');
    const es = localizeReference(prayer, 'es');
    expect(es.description).toContain('1d10 Heridas');
    expect(es.page).toBeUndefined();
  });

  for (const category of Object.keys(CONTENT_SOURCES) as ContentCategory[]) {
    test(`${category}: descriptions in both languages and valid Spanish printed references`, () => {
      const invalid = CONTENT_SOURCES[category].filter(row => {
        const es = spanish.get(row.id);
        if (!es?.name.trim() || !es.description?.trim() || !String(row.description ?? '').trim()) return true;
        if (es.page && es.groupPage) return true;
        const page = es.page ?? es.groupPage;
        if (page === undefined) return false;
        const match = /^p\. (\d+)(?:-(\d+))?$/.exec(page);
        return !match || +match[1] < 1 || +(match[2] ?? match[1]) > 352 || +match[2] < +match[1];
      });
      expect(invalid.map(row => row.name).slice(0, 8)).toEqual([]);
    });
  }

  test('Merchant and Physician use Spanish printed pages and ranks without replacing grants', () => {
    for (const [name, title, enPage, esPage, rank] of [
      ['Merchant', 'Mercader', 65, 67, 'Maestro mercader'],
      ['Physician', 'Físico', 57, 56, 'Doktor'],
    ] as const) {
      const original = CONTENT_SOURCES.career.find(row => row.name === name)!;
      const originalLevels = JSON.stringify(original.levels);
      const result = applyOverlay(original, spanish.get(original.id)!);
      expect(original.page).toBe(`p. ${enPage}`);
      expect(result).toMatchObject({ name: title, page: `p. ${esPage}` });
      const base = original.levels as { skills: string[]; talents: string[]; name: string }[];
      const translated = result.levels as typeof base;
      expect(translated[2]).toMatchObject({ name: rank, skills: base[2].skills, talents: base[2].talents });
      expect(JSON.stringify(original.levels)).toBe(originalLevels);
    }
  });

  test('all rank titles and grants match actual levels, including short career paths', () => {
    for (const row of CONTENT_SOURCES.career) {
      const es = spanish.get(row.id)!;
      const levels = row.levels as { skills: string[]; talents: string[] }[];
      expect(es.levelNames?.filter(name => name.trim())).toHaveLength(levels.length);
      if (es.page) expect(es.levelItems?.filter(items => items.trim())).toHaveLength(levels.length);
      const missing = levels.flatMap(l => [...l.skills, ...l.talents]).filter(id => !spanish.has(id));
      expect(missing).toEqual([]);
    }
  });

  test('search recognizes both editions, accented ranks and earlier names but not body text', () => {
    const physician = findReference('career', 'Physician')!;
    expect(findReference('career', 'Médico')).toBe(physician);
    expect(matchingIds('career', 'APRENDIZ DE FISICO', 'es', 10)).toContain(physician.id);
    expect(matchingIds('career', 'estómago recio', 'es', 10)).toEqual([]);
    expect(matchingIds('career', 'Physician', 'es', 10)[0]).toBe(physician.id);
  });

  test('only direct references get an unqualified Spanish page', () => {
    const witches = findReference('skill', 'Lore - Witches')!;
    expect(localizeReference(witches, 'es').page).toBe('Grupo: p. 129');
    const rune = CONTENT_SOURCES.rune[0];
    expect(rune.page).toBeTruthy();
    expect(localizeReference(rune, 'es').page).toBeUndefined();
  });

  test('class trappings carry descriptions and are not granted twice after a language switch', () => {
    for (let index = 0; index < 8; index++) {
      const es = classTrappingsForClass(index, 'es');
      expect(es.length).toBeGreaterThan(0);
      expect(es.filter(row => !row.description || !row.page).map(row => row.name)).toEqual([]);
      const saved = mergeGrantedTrappings([], es, () => 'item');
      expect(mergeGrantedTrappings(saved, classTrappingsForClass(index, 'en'), () => 'new')).toEqual(saved);
    }
  });

  test('changing languages preserves advances, notes and unique book grants', () => {
    const skill = findReference('skill', 'Gamble')!;
    const source = { name: skill.name, contentId: skill.id, characteristic: 'int' as const, description: skill.description, page: skill.page };
    const grant = displayGrant('skill', source, 'es');
    expect(grant).toMatchObject({ name: 'Jugar', page: 'p. 126' });
    const saved = { ...source, advances: 10, id: 'my-skill', isAdvanced: false };
    expect(mergeGrantedSkills([saved], [grant], () => 'new')).toEqual([saved]);
    const custom = { ...saved, description: 'House rule' };
    expect(displayGrant('skill', custom, 'es')).toBe(custom);
    const talent = findReference('talent', 'Disarm')!;
    const [translated] = mergeGrantedTalents([], [{ ...localizeReference(talent, 'es'), contentId: talent.id }], () => 'my-talent');
    expect(translated).toMatchObject({ name: 'Desarmar', page: 'p. 135-136', tests: expect.stringContaining('Chequeos') });
    expect(displayGrant('talent', translated, 'en').page).toBe('p. 136');
    expect(mergeGrantedTalents([translated], [{ name: talent.name, contentId: talent.id }], () => 'new')).toEqual([translated]);
  });
});
