import type { CharacterData, GameSystem } from '../types';
import { defaultDnd5eCharacter, type Dnd5eCharacter } from '../types/dnd5e';
import { defaultWfrp4eCharacter, migrateWfrp4eCharacter } from '../types/wfrp4e';
import { createCustom, isRecord, readCustom, type RulesPack } from './packs';

export type SystemOption = {
  id: string;
  label: string;
  sub: string;
  beta?: boolean;
  create: (name: string) => CharacterData;
};

type BuiltinId = Exclude<GameSystem, 'custom'>;
type Module<K extends BuiltinId> = SystemOption & {
  id: K;
  create: (name: string) => Extract<CharacterData, { system: K }>;
  read: (raw: Record<string, unknown>) => Extract<CharacterData, { system: K }>;
  summary: (raw: Record<string, unknown>) => unknown[];
};

export const builtins = {
  dnd5e: {
    id: 'dnd5e', label: 'D&D 5e', sub: 'Dungeons & Dragons 5th Edition', beta: true,
    create: defaultDnd5eCharacter,
    read(raw) {
      if (raw.schemaVer !== 1 || !isRecord(raw.abilities) || !isRecord(raw.hp)) {
        throw new Error('Unsupported D&D sheet');
      }
      return raw as Dnd5eCharacter;
    },
    summary: raw => [raw.class, raw.race],
  },
  wfrp4e: {
    id: 'wfrp4e', label: 'WFRP 4e', sub: 'Warhammer Fantasy Roleplay',
    create: defaultWfrp4eCharacter,
    read(raw) {
      if (!isRecord(raw.characteristics) || Number(raw.schemaVer) > 9) {
        throw new Error('Unsupported WFRP sheet');
      }
      return migrateWfrp4eCharacter(raw);
    },
    summary: raw => [raw.species, raw.currentCareer],
  },
} satisfies { [K in BuiltinId]: Module<K> };

function isBuiltin(id: unknown): id is BuiltinId {
  return typeof id === 'string' && Object.prototype.hasOwnProperty.call(builtins, id);
}

export function systemOptions(packs: RulesPack[]): SystemOption[] {
  return [
    ...Object.values(builtins),
    ...packs.map(pack => ({
      id: `custom:${pack.id}`, label: pack.name, sub: pack.id,
      create: (name: string) => createCustom(pack, name),
    })),
  ];
}

export function readCharacter(raw: unknown, expected?: string): CharacterData {
  if (!isRecord(raw) || typeof raw.name !== 'string' || (expected !== undefined && raw.system !== expected)) {
    throw new Error('Invalid character');
  }
  if (raw.system === 'custom') return readCustom(raw);
  if (isBuiltin(raw.system)) return builtins[raw.system].read(raw);
  throw new Error('Unknown game system');
}

// Avoid migrating every sheet while scrolling through the library.
export function summarize(json: string, system: string) {
  try {
    const raw: unknown = JSON.parse(json);
    if (isRecord(raw) && raw.system === system) {
      if (isBuiltin(system)) {
        const module = builtins[system];
        const subtitle = module.summary(raw).filter(v => typeof v === 'string' && v.trim()).join(' · ');
        return { label: module.label, subtitle };
      }
      if (system === 'custom' && isRecord(raw.pack) && typeof raw.pack.name === 'string') {
        return { label: raw.pack.name, subtitle: '' };
      }
    }
  } catch {
    // An unreadable record must not block access to the rest of the library.
  }
  return { label: null, subtitle: '' };
}
