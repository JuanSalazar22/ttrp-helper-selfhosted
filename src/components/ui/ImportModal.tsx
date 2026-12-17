import { useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Dices, Hammer, Upload, X } from 'lucide-react-native';
import { useTheme } from '@/hooks/useTheme';
import { useTranslation, type TKey } from '@/i18n';
import type { useRulesCatalog } from '@/hooks/useRulesCatalog';
import { pickRulesPack } from '@/lib/transfer';
import type { RulesPack } from '@/systems/packs';

type Props = {
  catalog: ReturnType<typeof useRulesCatalog>;
  onClose: () => void;
  onCharacter: (hammergen: boolean) => Promise<void>;
  onInstalled: (id: string) => void;
};

export function ImportModal({ catalog, onClose, onCharacter, onInstalled }: Props) {
  const { colors, fontFamily } = useTheme();
  const tr = useTranslation();
  const [preview, setPreview] = useState<RulesPack | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<TKey | null>(null);
  const replacing = catalog.packs?.some((pack) => pack.id === preview?.id);

  async function run(action: () => Promise<void>, failure: TKey) {
    if (busy) return;
    setError(null);
    setBusy(true);
    try {
      await action();
    } catch {
      setError(failure);
    } finally {
      setBusy(false);
    }
  }

  const choices = [
    { icon: Upload, title: tr('characters.importA11y'), hint: '.ttrp.json', action: () => onCharacter(false) },
    {
      icon: Hammer,
      title: tr('characters.importHammergenA11y'),
      hint: 'WFRP 4e',
      action: () => onCharacter(true),
    },
    {
      icon: Dices,
      title: tr('characters.rules'),
      hint: tr('characters.rulesHint'),
      action: async () => setPreview(await pickRulesPack()),
      pack: true,
    },
  ];

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <ScrollView
          style={[styles.dialog, { backgroundColor: colors.card }]}
          contentContainerStyle={styles.content}
        >
          <View style={styles.row}>
            <Text style={[styles.title, { color: colors.text, fontFamily: fontFamily.serif }]}>
              {preview ? preview.name : tr('characters.import')}
            </Text>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={tr('common.close')}
              onPress={onClose}
              style={styles.close}
            >
              <X size={22} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>
          {preview ? (
            <>
              <Text style={{ color: colors.textSecondary }}>
                {preview.id} · {tr('characters.fieldCount', { count: preview.fields.length })}
              </Text>
              <Text style={[styles.hint, { color: colors.textSecondary }]}>{tr('characters.rulesNotice')}</Text>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={replacing ? tr('characters.replace') : tr('characters.install')}
                disabled={busy}
                onPress={() =>
                  run(async () => {
                    await catalog.install(preview);
                    onInstalled(`custom:${preview.id}`);
                  }, 'characters.invalidPack')
                }
                style={[styles.choice, { backgroundColor: colors.accent, justifyContent: 'center' }]}
              >
                <Text style={[styles.label, { color: colors.accentText }]}>
                  {replacing ? tr('characters.replace') : tr('characters.install')}
                </Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              {choices.map(({ icon: Icon, title, hint, action, pack }) => (
                <TouchableOpacity
                  key={title}
                  accessibilityRole="button"
                  accessibilityLabel={title}
                  accessibilityHint={hint}
                  disabled={busy || (pack && !catalog.packs)}
                  onPress={() => run(action, pack ? 'characters.invalidPack' : 'characters.importFailedBody')}
                  style={[styles.choice, { backgroundColor: colors.background }]}
                >
                  <Icon size={22} color={colors.accentFg} />
                  <View style={styles.grow}>
                    <Text style={[styles.label, { color: colors.text }]}>{title}</Text>
                    <Text style={[styles.hint, { color: colors.textMuted }]}>{hint}</Text>
                  </View>
                </TouchableOpacity>
              ))}
              {catalog.failed && <Text style={{ color: colors.accentFg }}>{tr('characters.catalogError')}</Text>}
              {!!catalog.packs?.length && (
                <View style={styles.catalog}>
                  <Text style={[styles.label, { color: colors.text }]}>{tr('characters.installed')}</Text>
                  <Text style={[styles.hint, { color: colors.textMuted }]}>{tr('characters.removeHint')}</Text>
                  {catalog.packs.map((p) => (
                    <View key={p.id} style={styles.row}>
                      <Text style={[styles.grow, { color: colors.text }]}>
                        {p.name} · {p.id}
                      </Text>
                      <TouchableOpacity
                        accessibilityRole="button"
                        disabled={busy}
                        style={styles.close}
                        accessibilityLabel={tr('characters.removePack', { name: p.name })}
                        onPress={() => run(() => catalog.uninstall(p.id), 'characters.saveFailed')}
                      >
                        <Text style={{ color: colors.accentFg }}>{tr('common.remove')}</Text>
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              )}
            </>
          )}
          {error && (
            <Text accessibilityRole="alert" style={[styles.hint, { color: colors.accentFg }]}>
              {tr(error)}
            </Text>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    padding: 16,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(22,17,14,0.6)',
  },
  dialog: { width: '100%', maxWidth: 490, flexGrow: 0, maxHeight: '95%', borderRadius: 20 },
  content: { padding: 22, gap: 12 },
  row: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  title: { fontSize: 26, fontWeight: '700', flex: 1 },
  close: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  choice: { flexDirection: 'row', gap: 16, alignItems: 'center', padding: 16, borderRadius: 12 },
  label: { fontSize: 16, fontWeight: '600' },
  hint: { fontSize: 14, lineHeight: 21 },
  grow: { flex: 1, gap: 3 },
  catalog: { gap: 6, paddingTop: 8 },
});
