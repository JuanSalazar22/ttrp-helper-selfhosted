import type { CustomCharacter } from '../systems/packs';
import type { Dnd5eCharacter } from './dnd5e';
import type { Wfrp4eCharacter } from './wfrp4e';

export type { Dnd5eCharacter, AbilityKey, SkillKey } from './dnd5e';
export type { Wfrp4eCharacter, CharacteristicKey } from './wfrp4e';

export type CharacterData = Dnd5eCharacter | Wfrp4eCharacter | CustomCharacter;
export type GameSystem = CharacterData['system'];

// SQLite row shape (data column is JSON-serialized CharacterData)
export type CharacterRow = {
  id: string;
  system: GameSystem;
  name: string;
  portrait_uri: string | null;
  portrait_updated_at: string | null;
  data: string;
  schema_ver: number;
  created_at: number;
  updated_at: number;
};

export type RollHistoryRow = {
  id: string;
  character_id: string;
  label: string;
  expression: string;
  result: number;
  breakdown: string;
  rolled_at: number;
};

export type DiceMacroRow = {
  id: string;
  character_id: string;
  name: string;
  expression: string;
  created_at: number;
};
