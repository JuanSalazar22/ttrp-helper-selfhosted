import { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { BookOpen } from 'lucide-react-native';
import { useTheme } from '@/hooks/useTheme';
import { useLocale, useTranslation, type TKey } from '@/i18n';
import { findReference, localizeReference } from '@/data/wfrp-content/references';
import { SheetIdentity } from '@/components/ui/SheetLayout';
import { SpeciesPicker } from '@/components/wfrp4e/SpeciesPicker';
import { OriginPicker } from '@/components/wfrp4e/OriginPicker';
import { CareerPicker, type Level } from '@/components/wfrp4e/CareerPicker';
import { ContentPicker } from './ContentPicker';
import { CareerAdvanceModal } from '@/components/wfrp4e/CareerAdvanceModal';
import { StatusEditModal } from '@/components/wfrp4e/StatusEditModal';
import { woundsMax, type Wfrp4eCharacter } from '@/types/wfrp4e';

type Props = {
  character: Wfrp4eCharacter;
  onChange: (patch: Partial<Wfrp4eCharacter>) => void;
  portraitUri: string | null;
  onPortraitChange: (croppedUri: string | null) => void;
};

const TIER_KEYS: Record<Wfrp4eCharacter['status']['tier'], TKey> = {
  Brass: 'wfrp.status.brass', Silver: 'wfrp.status.silver', Gold: 'wfrp.status.gold',
};

export function Wfrp4eHeader({ character, onChange, portraitUri, onPortraitChange }: Props) {
  const t = useTheme();
  const tr = useTranslation();
  const { locale } = useLocale();
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [speciesPickerOpen, setSpeciesPickerOpen] = useState(false);
  const [originPickerOpen, setOriginPickerOpen] = useState(false);
  const [careerPickerOpen, setCareerPickerOpen] = useState(false);
  const [careerAdvanceOpen, setCareerAdvanceOpen] = useState(false);
  const [statusEditOpen, setStatusEditOpen] = useState(false);

  // The rank-specific career title (e.g. "Doktor" at rank 3) lives in careerPath;
  // currentCareer stays the base career name for advance/search lookups.
  const career = findReference('career', character.currentCareer, character.careerId);
  const levels = career ? localizeReference(career, locale).levels as Level[] : undefined;
  const careerTitle = levels?.[character.careerRank - 1]?.name || character.careerPath?.[character.careerRank - 1] || character.currentCareer;

  return (
    <SheetIdentity character={character} onChange={onChange} portraitUri={portraitUri} onPortraitChange={onPortraitChange}
      resources={[
        { label: tr('wfrp.fields.wounds'), value: `${character.wounds.current} / ${woundsMax(character)}` },
        { label: tr('wfrp.pairs.fate'), value: character.fate.current },
        { label: tr('wfrp.pairs.resolve'), value: character.resolve.current },
      ]}
      action={
        <TouchableOpacity onPress={() => setLibraryOpen(true)} accessibilityRole="button"
          accessibilityLabel={tr('wfrp.wiki.title')} style={{ padding: 11 }}>
          <BookOpen size={22} color={t.colors.accentFg} />
        </TouchableOpacity>
      }
    >
      <ContentPicker visible={libraryOpen} category="skill" title={tr('wfrp.wiki.title')} onClose={() => setLibraryOpen(false)} />

      <View style={styles.metaRow}>
        <TouchableOpacity onPress={() => setSpeciesPickerOpen(true)} activeOpacity={0.7} hitSlop={6} style={styles.field}>
          <Text style={[styles.meta, styles.editable, { color: t.colors.textSecondary, borderBottomColor: t.colors.accent + '59' }]}>
            {character.species || tr('wfrp.header.race')}
          </Text>
        </TouchableOpacity>
        <Text style={[styles.dot, { color: t.colors.textMuted }]}>·</Text>
        <TouchableOpacity onPress={() => setOriginPickerOpen(true)} activeOpacity={0.7} hitSlop={6} style={styles.field}>
          <Text style={[styles.meta, styles.editable, { color: t.colors.textSecondary, borderBottomColor: t.colors.accent + '59' }]}>
            {character.origin || tr('wfrp.header.origin')}
          </Text>
        </TouchableOpacity>
        <Text style={[styles.dot, { color: t.colors.textMuted }]}>·</Text>
        <TouchableOpacity onPress={() => setCareerPickerOpen(true)} activeOpacity={0.7} hitSlop={6} style={styles.field}>
          <Text style={[styles.meta, styles.editable, { color: t.colors.textSecondary, borderBottomColor: t.colors.accent + '59' }]}>
            {careerTitle || tr('wfrp.header.career')}
          </Text>
        </TouchableOpacity>
        {!!character.careerClass && (
          <>
            <Text style={[styles.dot, { color: t.colors.textMuted }]}>·</Text>
            <Text style={[styles.meta, { color: t.colors.textMuted }]}>{character.careerClass}</Text>
          </>
        )}
        <TouchableOpacity onPress={() => setCareerAdvanceOpen(true)} activeOpacity={0.7} hitSlop={12} style={[styles.pill, { borderColor: t.colors.accent }]}>
          <Text style={[styles.pillText, { color: t.colors.accentFg }]}>{tr('wfrp.header.rank', { n: character.careerRank })}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setStatusEditOpen(true)} activeOpacity={0.7} hitSlop={12} style={[styles.pill, { borderColor: t.colors.goldText }]}>
          <Text style={[styles.pillText, { color: t.colors.goldText }]}>
            {tr(TIER_KEYS[character.status.tier])} {character.status.standing}
          </Text>
        </TouchableOpacity>
      </View>

      <SpeciesPicker
        visible={speciesPickerOpen}
        character={character}
        onChange={onChange}
        onClose={() => setSpeciesPickerOpen(false)}
      />
      <OriginPicker
        visible={originPickerOpen}
        character={character}
        onChange={onChange}
        onClose={() => setOriginPickerOpen(false)}
      />
      <CareerPicker
        visible={careerPickerOpen}
        character={character}
        onChange={onChange}
        onClose={() => setCareerPickerOpen(false)}
      />
      <CareerAdvanceModal
        visible={careerAdvanceOpen}
        character={character}
        levels={levels}
        onChange={onChange}
        onClose={() => setCareerAdvanceOpen(false)}
      />
      <StatusEditModal
        visible={statusEditOpen}
        status={character.status}
        onChange={(status) => onChange({ status })}
        onClose={() => setStatusEditOpen(false)}
      />
    </SheetIdentity>
  );
}

const styles = StyleSheet.create({
  field: { maxWidth: '100%', minHeight: 32, justifyContent: 'center' },
  metaRow: { flexDirection: 'row', alignItems: 'center', columnGap: 8, rowGap: 4, flexWrap: 'wrap' },
  meta: { fontSize: 14, fontWeight: '500' },
  editable: { borderBottomWidth: 1, alignSelf: 'flex-start', paddingBottom: 1 },
  dot: { fontSize: 14 },
  pill: { borderRadius: 6, borderWidth: 1, paddingHorizontal: 8, paddingVertical: 4 },
  pillText: { fontSize: 11, fontWeight: '700', letterSpacing: 0.4 },
});
