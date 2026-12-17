import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useTheme } from '@/hooks/useTheme';
import { useTranslation } from '@/i18n';
import { Section } from '@/components/ui/Section';
import { ProficiencyDot } from '@/components/ui/ProficiencyDot';
import { RollModifier } from './RollModifier';
import { abilityModifier } from '@/types/dnd5e';
import type { Dnd5eCharacter, AbilityKey } from '@/types/dnd5e';
import type { TKey } from '@/i18n';

const SAVES: Array<{ key: AbilityKey; labelKey: TKey }> = [
  { key: 'str', labelKey: 'dnd.abilities.str' },
  { key: 'dex', labelKey: 'dnd.abilities.dex' },
  { key: 'con', labelKey: 'dnd.abilities.con' },
  { key: 'int', labelKey: 'dnd.abilities.int' },
  { key: 'wis', labelKey: 'dnd.abilities.wis' },
  { key: 'cha', labelKey: 'dnd.abilities.cha' },
];

type Props = {
  character: Dnd5eCharacter;
  onChange?: (patch: Partial<Dnd5eCharacter>) => void;
  onRoll?: (modifier: number, label: string) => void;
};

export function SavingThrows({ character, onChange, onRoll }: Props) {
  const t = useTheme();
  const tr = useTranslation();

  function toggleSave(key: AbilityKey) {
    if (!onChange) return;
    onChange({
      saves: {
        ...character.saves,
        [key]: { proficient: !character.saves[key].proficient },
      },
    });
  }

  return (
    <Section title={tr('dnd.sections.savingThrows')}>
      {SAVES.map(({ key, labelKey }) => {
        const label = tr(labelKey);
        const proficient = character.saves[key].proficient;
        const base = abilityModifier(character.abilities[key]);
        const total = base + (proficient ? character.proficiencyBonus : 0);
        return (
          <View key={key} style={styles.row}>
            <TouchableOpacity onPress={() => toggleSave(key)} disabled={!onChange} activeOpacity={0.6}>
              <ProficiencyDot proficient={proficient} size={10} />
            </TouchableOpacity>
            <RollModifier value={total} label={tr('roll.savingThrow', { label })} onRoll={onRoll} />
            <TouchableOpacity onPress={() => toggleSave(key)} disabled={!onChange} activeOpacity={0.6} style={{ flex: 1 }}>
              <Text style={[styles.name, { color: proficient ? t.colors.text : t.colors.textSecondary }]}>
                {label}
              </Text>
            </TouchableOpacity>
          </View>
        );
      })}
    </Section>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  name: { fontSize: 14 },
});
