import { Text } from 'react-native';
import { useTheme } from '@/hooks/useTheme';
import { useTranslation } from '@/i18n';
import { SheetIdentity } from '@/components/ui/SheetLayout';
import { abilityModifier, type Dnd5eCharacter } from '@/types/dnd5e';

type Props = {
  character: Dnd5eCharacter;
  onChange: (patch: Partial<Dnd5eCharacter>) => void;
  portraitUri?: string | null;
  onPortraitChange?: (uri: string | null) => void;
};

export function CharacterHeader({ character, ...props }: Props) {
  const t = useTheme();
  const tr = useTranslation();
  const initiative = abilityModifier(character.abilities.dex) + character.initiativeBonus;
  const details = [
    character.race, character.class, `${tr('dnd.proficiency.level')} ${character.level}`,
    character.background, character.alignment, tr('dnd.header.xpSuffix', { n: character.xp.toLocaleString() }),
  ];

  return (
    <SheetIdentity character={character} {...props}
      resources={[
        { label: tr('dnd.header.hp'), value: `${character.hp.current} / ${character.hp.max}` },
        { label: tr('dnd.header.ac'), value: character.ac },
        { label: tr('dnd.combat.initiative'), value: initiative >= 0 ? `+${initiative}` : initiative },
      ]}
    >
      <Text style={{ color: t.colors.textSecondary, fontSize: 14 }}>{details.filter(Boolean).join(' · ')}</Text>
    </SheetIdentity>
  );
}
