import { useWfrpRoll } from '@/hooks/useWfrpRoll';
import { WfrpRollModal } from '@/components/ui/WfrpRollModal';
import { SheetLayout } from '@/components/ui/SheetLayout';
import type { Wfrp4eCharacter } from '@/types/wfrp4e';
import { Wfrp4eHeader } from '@/components/wfrp4e/Wfrp4eHeader';
import { Experience } from '@/components/wfrp4e/Experience';
import { Characteristics } from '@/components/wfrp4e/Characteristics';
import { Buffs } from '@/components/wfrp4e/Buffs';
import { Resources } from '@/components/wfrp4e/Resources';
import { CriticalWounds } from '@/components/wfrp4e/CriticalWounds';
import { WfrpSkills } from '@/components/wfrp4e/WfrpSkills';
import { Talents } from '@/components/wfrp4e/Talents';
import { Combat } from '@/components/wfrp4e/Combat';
import { Trappings } from '@/components/wfrp4e/Trappings';
import { Magic } from '@/components/wfrp4e/Magic';
import { CorruptionSin } from '@/components/wfrp4e/CorruptionSin';
import { CharacterDetails } from '@/components/wfrp4e/CharacterDetails';

type Props = {
  character: Wfrp4eCharacter;
  onChange: (patch: Partial<Wfrp4eCharacter>) => void;
  portraitUri: string | null;
  onPortraitChange: (croppedUri: string | null) => void;
};

export function Wfrp4eSheet({ character, onChange, portraitUri, onPortraitChange }: Props) {
  const { result, rollTest, setDifficulty, setManualRoll, reroll, dismiss } = useWfrpRoll();

  const s = {
    experience: <Experience key="experience" character={character} onChange={onChange} />,
    characteristics: <Characteristics key="characteristics" character={character} onChange={onChange} onRoll={rollTest} />,
    buffs: <Buffs key="buffs" character={character} onChange={onChange} />,
    resources: <Resources key="resources" character={character} onChange={onChange} />,
    criticalWounds: <CriticalWounds key="criticalWounds" character={character} onChange={onChange} />,
    skills: <WfrpSkills key="skills" character={character} onChange={onChange} onRoll={rollTest} />,
    talents: <Talents key="talents" character={character} onChange={onChange} />,
    combat: <Combat key="combat" character={character} onChange={onChange} />,
    trappings: <Trappings key="trappings" character={character} onChange={onChange} />,
    magic: <Magic key="magic" character={character} onChange={onChange} />,
    corruption: <CorruptionSin key="corruption" character={character} onChange={onChange} />,
    details: <CharacterDetails key="details" character={character} onChange={onChange} />,
  };

  return (
    <>
      <SheetLayout
        initialTab="combat"
        header={<Wfrp4eHeader character={character} onChange={onChange} portraitUri={portraitUri} onPortraitChange={onPortraitChange} />}
        groups={[
          { id: 'overview', left: s.characteristics, right: [s.experience, s.buffs] },
          { id: 'skills', left: s.skills, right: s.talents },
          { id: 'combat', left: s.combat, right: [s.resources, s.criticalWounds] },
          { id: 'gear', left: s.trappings },
          { id: 'magic', left: s.magic, right: s.corruption },
          { id: 'notes', left: s.details },
        ]}
      />
      <WfrpRollModal result={result} onClose={dismiss} onReroll={reroll} onDifficulty={setDifficulty} onManualRoll={setManualRoll} />
    </>
  );
}
