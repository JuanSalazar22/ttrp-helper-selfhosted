import { useState } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useTheme } from '@/hooks/useTheme';
import { useTranslation } from '@/i18n';
import type { SystemOption } from '@/systems/registry';

type Props = {
  systems: SystemOption[];
  initialId?: string;
  onClose: () => void;
  onCreate: (system: SystemOption, name: string) => Promise<void>;
};

export function CreateCharacterModal({ systems, initialId, onClose, onCreate }: Props) {
  const t = useTheme();
  const tr = useTranslation();
  const [system, setSystem] = useState(() => systems.find((s) => s.id === initialId) ?? systems[0]);
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  async function handleCreate() {
    const trimmed = name.trim();
    if (!trimmed || loading) return;
    setLoading(true);
    try {
      await onCreate(system, trimmed);
      onClose();
    } catch {
      setFailed(true);
      setLoading(false);
    }
  }

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.overlay} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <TouchableOpacity accessible={false} style={styles.backdrop} onPress={onClose} />
        <ScrollView
          keyboardShouldPersistTaps="handled"
          style={[styles.sheet, { backgroundColor: t.colors.card }]}
          contentContainerStyle={styles.content}
        >
          <Text style={[styles.heading, { color: t.colors.text, fontFamily: t.fontFamily.serif }]}>
            {tr('create.title')}
          </Text>

          {/* System picker */}
          <Text style={[styles.fieldLabel, { color: t.colors.textSecondary }]}>{tr('create.gameSystem')}</Text>
          <View style={styles.systemRow} accessibilityRole="radiogroup" accessibilityLabel={tr('create.gameSystem')}>
            {systems.map((s) => {
              const active = system.id === s.id;
              return (
                <TouchableOpacity
                  key={s.id}
                  accessibilityRole="radio"
                  aria-checked={active}
                  style={[
                    styles.systemBtn,
                    {
                      borderColor: active ? t.colors.accent : t.colors.border,
                      backgroundColor: active ? t.colors.accent + '18' : t.colors.backgroundSecondary,
                    },
                  ]}
                  onPress={() => setSystem(s)}
                  activeOpacity={0.7}
                >
                  <View style={styles.systemLabelRow}>
                    <Text style={[styles.systemLabel, { color: active ? t.colors.accentFg : t.colors.text }]}>
                      {s.label}
                    </Text>
                    {s.beta && (
                      <View style={[styles.betaBadge, { borderColor: t.colors.textMuted }]}>
                        <Text style={[styles.betaBadgeText, { color: t.colors.textMuted }]}>
                          {tr('create.betaLabel')}
                        </Text>
                      </View>
                    )}
                  </View>
                  <Text style={[styles.systemSub, { color: t.colors.textSecondary }]}>{s.sub}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Name input */}
          <Text style={[styles.fieldLabel, { color: t.colors.textSecondary }]}>{tr('create.characterName')}</Text>
          <TextInput
            accessibilityLabel={tr('create.characterName')}
            style={[
              styles.nameInput,
              {
                color: t.colors.text,
                borderColor: t.colors.border,
                backgroundColor: t.colors.backgroundSecondary,
              },
            ]}
            placeholder={tr('create.namePlaceholder')}
            placeholderTextColor={t.colors.textMuted}
            value={name}
            onChangeText={setName}
            autoFocus
            returnKeyType="done"
            onSubmitEditing={handleCreate}
          />

          {failed && (
            <Text accessibilityRole="alert" style={{ color: t.colors.accentFg }}>
              {tr('characters.saveFailed')}
            </Text>
          )}
          <View style={styles.actions}>
            <TouchableOpacity accessibilityRole="button" style={[styles.btn, { borderColor: t.colors.border }]} onPress={onClose}>
              <Text style={[styles.btnText, { color: t.colors.textMuted }]}>{tr('common.cancel')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={loading ? tr('common.creating') : tr('common.create')}
              style={[
                styles.btn,
                styles.btnPrimary,
                {
                  backgroundColor: name.trim() ? t.colors.accent : t.colors.border,
                },
              ]}
              onPress={handleCreate}
              disabled={!name.trim() || loading}
            >
              <Text style={[styles.btnText, { color: name.trim() ? t.colors.accentText : t.colors.textMuted }]}>
                {loading ? tr('common.creating') : tr('common.create')}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 16 },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(22,17,14,0.6)' },
  sheet: { width: '100%', maxWidth: 520, maxHeight: '95%', flexGrow: 0, borderRadius: 20 },
  content: { padding: 22, gap: 14 },
  heading: { fontSize: 24, fontWeight: '700', marginBottom: 4 },
  fieldLabel: { fontSize: 11, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.6 },
  systemRow: { gap: 8 },
  systemBtn: {
    borderRadius: 10,
    borderWidth: 1.5,
    padding: 12,
    gap: 3,
  },
  systemLabel: { fontSize: 16, fontWeight: '700', flexShrink: 1 },
  systemLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  betaBadge: { borderWidth: 1, borderRadius: 4, paddingHorizontal: 4, paddingVertical: 1 },
  betaBadgeText: { fontSize: 9, fontWeight: '700', letterSpacing: 0.5, textTransform: 'uppercase' },
  systemSub: { fontSize: 13 },
  nameInput: {
    fontSize: 18,
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
  },
  actions: { flexDirection: 'row', gap: 12, marginTop: 4 },
  btn: { flex: 1, paddingVertical: 14, borderRadius: 10, borderWidth: 1, alignItems: 'center' },
  btnPrimary: { borderWidth: 0 },
  btnText: { fontSize: 15, fontWeight: '600' },
});
