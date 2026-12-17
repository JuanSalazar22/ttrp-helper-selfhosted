import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Dices } from 'lucide-react-native';
import { useRoll } from '@/hooks/useRoll';
import { useTheme } from '@/hooks/useTheme';
import { useLocale, useTranslation } from '@/i18n';
import { fieldLabel, MAX_TEXT_LENGTH, rollFor, type CustomCharacter } from '@/systems/packs';
import { CharacterPortrait } from '../ui/CharacterPortrait';
import { EditableNumber } from '../ui/EditableNumber';
import { EditableText } from '../ui/EditableText';
import { RollModal } from '../ui/RollModal';
import { Stepper } from '../ui/Stepper';
import { TagEditor } from '../ui/TagEditor';

type Props = {
  character: CustomCharacter;
  onChange: (patch: Partial<CustomCharacter>) => void;
  portraitUri: string | null;
  onPortraitChange: (uri: string | null) => void;
};

export function CustomSheet({ character, onChange, portraitUri, onPortraitChange }: Props) {
  const { colors, fontFamily } = useTheme();
  const tr = useTranslation();
  const { locale } = useLocale();
  const { rollExpression, result, dismiss, reroll } = useRoll();
  const { pack, values } = character;

  return (
    <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
      <Text style={[styles.title, { color: colors.text, fontFamily: fontFamily.serif }]}>{pack.name}</Text>
      <View style={styles.row}>
        <CharacterPortrait size="sm" portraitUri={portraitUri} onChange={onPortraitChange} />
        <View style={styles.grow}>
          <EditableText
            label={tr('create.characterName')}
            value={character.name}
            onSave={(name) => {
              if (name) onChange({ name });
            }}
          />
        </View>
      </View>
      <TagEditor tags={character.tags} onChange={(tags) => onChange({ tags })} />
      {pack.fields.map((field) => {
        const label = fieldLabel(field, locale);
        const value = values[field.id];
        const expression = rollFor(field, value);
        const save = (next: string | number) => onChange({ values: { ...values, [field.id]: next } });
        return (
          <View key={field.id} style={[styles.field, { backgroundColor: colors.card }]}>
            <View style={styles.row}>
              <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
              {expression && (
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={`${tr('common.roll')} ${label} ${expression}`}
                  onPress={() => rollExpression(expression, label)}
                  style={[styles.roll, { backgroundColor: colors.accent }]}
                >
                  <Dices size={18} color={colors.accentText} />
                  <Text style={[styles.expression, { color: colors.accentText }]}>{expression}</Text>
                </TouchableOpacity>
              )}
            </View>
            {field.type === 'text' ? (
              <TextInput
                multiline
                accessibilityLabel={label}
                value={String(value)}
                onChangeText={save}
                maxLength={MAX_TEXT_LENGTH}
                style={[styles.input, { color: colors.text, borderColor: colors.border }]}
              />
            ) : field.type === 'counter' ? (
              <Stepper value={Number(value)} min={field.min} max={field.max} onStep={save} />
            ) : (
              <EditableNumber
                value={Number(value)}
                label={`${field.min} … ${field.max}`}
                min={field.min}
                max={field.max}
                onSave={save}
              />
            )}
          </View>
        );
      })}
      <Text style={{ color: colors.textMuted }}>{tr('characters.shareRules')}</Text>
      <RollModal result={result} onClose={dismiss} onReroll={reroll} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  body: { width: '100%', maxWidth: 720, alignSelf: 'center', padding: 20, paddingBottom: 48, gap: 16 },
  title: { fontSize: 28, fontWeight: '700', letterSpacing: -0.6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, flexWrap: 'wrap' },
  grow: { flex: 1 },
  field: { borderRadius: 16, padding: 16, gap: 12 },
  label: { flex: 1, fontWeight: '600', fontSize: 17, minWidth: 92 },
  roll: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 10,
  },
  expression: { fontWeight: '700', fontVariant: ['tabular-nums'], fontSize: 16 },
  input: { fontSize: 16, minHeight: 48, padding: 12, borderRadius: 10, borderWidth: 1, textAlignVertical: 'top' },
});
