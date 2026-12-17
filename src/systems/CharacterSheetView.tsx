import { CustomSheet } from '@/components/custom/CustomSheet';
import { Dnd5eSheet } from '@/components/dnd5e/Dnd5eSheet';
import { Wfrp4eSheet } from '@/components/wfrp4e/Wfrp4eSheet';
import type { CharacterData } from '@/types';

type Props = {
  character: CharacterData;
  onChange: (patch: Partial<CharacterData>) => void;
  portraitUri: string | null;
  onPortraitChange: (uri: string | null) => void;
};

export function CharacterSheetView({ character, ...props }: Props) {
  switch (character.system) {
    case 'custom': return <CustomSheet {...props} character={character} />;
    case 'dnd5e': return <Dnd5eSheet {...props} character={character} />;
    case 'wfrp4e': return <Wfrp4eSheet {...props} character={character} />;
    default: {
      const unhandled: never = character;
      return unhandled;
    }
  }
}
