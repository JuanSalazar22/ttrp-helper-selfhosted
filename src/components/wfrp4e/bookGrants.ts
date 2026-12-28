import type { SQLiteDatabase } from 'expo-sqlite';
import type { Locale } from '@/i18n';
import type { ContentRecord } from '@/data/wfrp-content';
import type { GrantedSkill, GrantedTalent } from '@/types/wfrp4e';
import { getContentByNames } from '@/db/queries';

export function bookTalent({ id, name, tests, description, page }: ContentRecord): GrantedTalent {
  return { contentId: id, name, tests, description, page };
}

export async function talentLookup(db: SQLiteDatabase, names: string[], locale: Locale) {
  const records = await getContentByNames(db, 'talent', names, locale);
  return new Map(Array.from(records, ([name, row]) => [name, bookTalent(row)]));
}

export async function bookSkills(db: SQLiteDatabase, skills: GrantedSkill[], locale: Locale) {
  const records = await getContentByNames(db, 'skill', skills.map(skill => skill.name), locale);
  return skills.map(skill => {
    const row = records.get(skill.name.toLowerCase());
    if (!row || skill.description) return skill;
    return {
      ...skill, name: row.name, contentId: row.id, description: row.description,
      page: row.page, isAdvanced: !!row.isAdvanced,
    };
  });
}
