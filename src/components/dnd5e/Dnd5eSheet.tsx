import { useState } from 'react';
import { Text } from 'react-native';
import { useRoll } from '@/hooks/useRoll';
import { useTheme } from '@/hooks/useTheme';
import { useTranslation } from '@/i18n';
import { RollModal } from '@/components/ui/RollModal';
import { SheetLayout } from '@/components/ui/SheetLayout';
import type { AdvantageMode } from '@/dice/types';
import type { Dnd5eCharacter } from '@/types/dnd5e';

import { CharacterHeader } from '@/components/dnd5e/CharacterHeader';
import { ProficiencyRow } from '@/components/dnd5e/ProficiencyRow';
import { AbilityScores } from '@/components/dnd5e/AbilityScores';
import { CombatStats } from '@/components/dnd5e/CombatStats';
import { SavingThrows } from '@/components/dnd5e/SavingThrows';
import { Skills } from '@/components/dnd5e/Skills';
import { Attacks } from '@/components/dnd5e/Attacks';
import { Spellcasting } from '@/components/dnd5e/Spellcasting';
import { Inventory } from '@/components/dnd5e/Inventory';
import { FeaturesSection } from '@/components/dnd5e/FeaturesSection';

type Props = {
  character: Dnd5eCharacter;
  onChange: (patch: Partial<Dnd5eCharacter>) => void;
  portraitUri: string | null;
  onPortraitChange: (croppedUri: string | null) => void;
};

export function Dnd5eSheet({ character, onChange, portraitUri, onPortraitChange }: Props) {
  const { result, rollCheck, rollExpression, reroll, dismiss } = useRoll();
  const [rollMode] = useState<AdvantageMode>('normal');
  const { colors } = useTheme();
  const tr = useTranslation();

  const s = {
    proficiency: <ProficiencyRow key="proficiency" character={character} />,
    ability: <AbilityScores key="ability" character={character} onChange={onChange} onRoll={(mod, label) => rollCheck(mod, label, rollMode)} />,
    combat: <CombatStats key="combat" character={character} onChange={onChange} />,
    saves: <SavingThrows key="saves" character={character} onChange={onChange} onRoll={(mod, label) => rollCheck(mod, label, rollMode)} />,
    skills: <Skills key="skills" character={character} onChange={onChange} onRoll={(mod, label) => rollCheck(mod, label, rollMode)} />,
    attacks: (
      <Attacks
        key="attacks"
        character={character}
        onChange={onChange}
        onRollAttack={(mod, label) => rollCheck(mod, label, rollMode)}
        onRollExpression={(expr, label) => rollExpression(expr, label)}
      />
    ),
    spellcasting: character.spellcasting
      ? <Spellcasting character={character} onChange={onChange} />
      : <Text style={{ color: colors.textSecondary }}>{tr('dnd.spells.unavailable')}</Text>,
    inventory: <Inventory key="inventory" character={character} onChange={onChange} />,
    features: <FeaturesSection key="features" character={character} onChange={onChange} />,
  };

  return (
    <>
      <SheetLayout
        initialTab="abilities"
        header={<CharacterHeader character={character} onChange={onChange} portraitUri={portraitUri} onPortraitChange={onPortraitChange} />}
        groups={[
          { id: 'overview', left: s.proficiency, right: s.features },
          { id: 'abilities', left: s.ability, right: s.saves },
          { id: 'skills', left: s.skills },
          { id: 'combat', left: s.combat, right: s.attacks },
          { id: 'spells', left: s.spellcasting },
          { id: 'gear', left: s.inventory },
        ]}
      />
      <RollModal result={result} onClose={dismiss} onReroll={reroll} />
    </>
  );
}
