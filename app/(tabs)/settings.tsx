import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Check, ChevronDown, ChevronRight, ChevronUp, Languages, Monitor, Moon, Sun, UserRound } from 'lucide-react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { getSetting, setSetting } from '@/db/queries';
import { themeColors, useTheme, useThemeMode, type ThemeMode } from '@/hooks/useTheme';
import { setHapticsEnabled } from '@/lib/haptics';
import { setSoundEnabled } from '@/lib/sound';
import { LOCALES, localeIds, useTranslation, useLocale, type TKey } from '@/i18n';
import { fontSize, fontWeight, textStyle } from '@/tokens/typography';
import { radius, spacing } from '@/tokens/spacing';
import { useAuth } from '@/auth/AuthProvider';
import { AccountSheet } from '@/components/ui/AccountSheet';
import { expo } from '../../app.json';

const MODES: { id: ThemeMode; labelKey: TKey; icon: typeof Sun }[] = [
  { id: 'system', labelKey: 'settings.system', icon: Monitor },
  { id: 'light', labelKey: 'settings.light', icon: Sun },
  { id: 'dark', labelKey: 'settings.dark', icon: Moon },
];

const THEMES = [
  { id: 'illuminated', label: 'settings.illuminated', hint: 'settings.illuminatedHint' },
  { id: 'compact', label: 'settings.compact', hint: 'settings.compactHint' },
] as const;

const FEEDBACK = {
  haptics_enabled: { label: 'settings.haptics', apply: setHapticsEnabled },
  sound_enabled: { label: 'settings.sound', apply: setSoundEnabled },
} as const;

function FeedbackRow({ setting }: { setting: keyof typeof FEEDBACK }) {
  const { colors } = useTheme();
  const tr = useTranslation();
  const db = useSQLiteContext();
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);
  const { label, apply } = FEEDBACK[setting];

  useEffect(() => {
    getSetting(db, setting)
      .then(value => setEnabled(value !== 'false'))
      .catch(error => console.warn(`Could not read ${setting}`, error));
  }, [db, setting]);

  async function toggle(value: boolean) {
    if (saving || enabled === null) return;
    setSaving(true);
    setEnabled(value);
    apply(value);
    try {
      await setSetting(db, setting, String(value));
    } catch (error) {
      setEnabled(enabled);
      apply(enabled);
      console.warn(`Could not save ${setting}`, error);
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={styles.row}>
      <Text style={[styles.rowLabel, { color: colors.text }]}>{tr(label)}</Text>
      <Switch
        accessibilityLabel={tr(label)}
        disabled={enabled === null || saving}
        value={enabled ?? false}
        onValueChange={toggle}
        hitSlop={12}
        style={Platform.OS === 'web' ? styles.webSwitch : undefined}
        trackColor={{ true: colors.accent, false: colors.textMuted }}
      />
    </View>
  );
}

export default function SettingsScreen() {
  const { colors, headingFont, fontFamily } = useTheme();
  const tr = useTranslation();
  const { mode, setMode, style, setStyle, isDark } = useThemeMode();
  const { locale, setLocale } = useLocale();
  const [languageOpen, setLanguageOpen] = useState(false);
  const { session, loading } = useAuth();
  const [showAccount, setShowAccount] = useState(false);
  const accountLabel = session
    ? tr('settings.account.signedInAs', { name: session.user.name })
    : tr('settings.account.signInWithPasskey');
  const card = [styles.card, { backgroundColor: colors.card, borderColor: colors.border }];
  const heading = [styles.section, { color: colors.textSecondary }];
  const Arrow = languageOpen ? ChevronUp : ChevronDown;

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.text, fontFamily: headingFont }]}>
          {tr('settings.title')}
        </Text>

        <Text accessibilityRole="header" style={heading}>{tr('settings.appearance')}</Text>
        <View style={styles.modes} accessibilityRole="radiogroup" accessibilityLabel={tr('settings.appearance')}>
          {MODES.map(({ id, labelKey, icon: Icon }) => {
            const active = mode === id;
            const color = active ? colors.accentText : colors.text;
            return (
              <TouchableOpacity
                key={id}
                accessibilityRole="radio"
                accessibilityLabel={tr(labelKey)}
                aria-checked={active}
                onPress={() => setMode(id)}
                style={[card, styles.mode, active && { backgroundColor: colors.accent, borderColor: colors.accent }]}
              >
                <Icon size={21} color={color} />
                <Text style={[styles.modeLabel, { color }]}>{tr(labelKey)}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text accessibilityRole="header" style={heading}>{tr('settings.theme')}</Text>
        <View style={styles.modes} accessibilityRole="radiogroup" accessibilityLabel={tr('settings.theme')}>
          {THEMES.map(({ id, label, hint }) => {
            const active = style === id;
            const preview = themeColors(id, isDark);
            return (
              <TouchableOpacity
                key={id}
                accessibilityRole="radio"
                accessibilityLabel={tr(label)}
                accessibilityHint={tr(hint)}
                aria-checked={active}
                onPress={() => setStyle(id)}
                style={[styles.theme, { backgroundColor: preview.card, borderColor: active ? preview.accentFg : colors.border }]}
              >
                <View style={styles.swatches}>
                  {[preview.accent, preview.gold, preview.text].map(color => (
                    <View key={color} style={[styles.swatch, { backgroundColor: color }]} />
                  ))}
                  {active && <Check size={19} color={preview.accentFg} style={{ marginLeft: 'auto' }} />}
                </View>
                <Text style={[textStyle.subheading, { color: preview.text, fontFamily: id === 'compact' ? fontFamily.sans : fontFamily.serif }]}>
                  {tr(label)}
                </Text>
                <Text style={[textStyle.bodySmall, { color: preview.textSecondary }]}>{tr(hint)}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text accessibilityRole="header" style={heading}>{tr('settings.language')}</Text>
        <View style={card}>
          <TouchableOpacity
            style={styles.row}
            accessibilityRole="button"
            accessibilityLabel={`${tr('settings.language')}: ${LOCALES[locale].label}`}
            aria-expanded={languageOpen}
            onPress={() => setLanguageOpen(open => !open)}
          >
            <Languages size={20} color={colors.accentFg} />
            <Text style={[styles.rowLabel, { color: colors.text }]}>{LOCALES[locale].label}</Text>
            <Arrow size={20} color={colors.textSecondary} />
          </TouchableOpacity>
          {languageOpen && (
            <View accessibilityRole="radiogroup" accessibilityLabel={tr('settings.language')}>
              {localeIds.map(id => (
                <TouchableOpacity
                  key={id}
                  accessibilityRole="radio"
                  accessibilityLabel={LOCALES[id].label}
                  accessibilityLanguage={id}
                  aria-checked={id === locale}
                  style={[styles.row, styles.divider, { borderColor: colors.border }]}
                  onPress={() => { setLocale(id); setLanguageOpen(false); }}
                >
                  <Text style={[styles.rowLabel, { color: colors.text }]}>{LOCALES[id].label}</Text>
                  {id === locale && <Check size={20} color={colors.accentFg} />}
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        <Text accessibilityRole="header" style={heading}>{tr('settings.feedback')}</Text>
        <View style={card}>
          <FeedbackRow setting="haptics_enabled" />
          <View style={[styles.divider, { borderColor: colors.border }]} />
          <FeedbackRow setting="sound_enabled" />
        </View>

        {Platform.OS === 'web' && (
          <>
            <Text accessibilityRole="header" style={heading}>{tr('settings.account.title')}</Text>
            <TouchableOpacity
              style={[card, styles.row]}
              accessibilityRole="button"
              accessibilityLabel={loading ? tr('settings.account.title') : accountLabel}
              aria-busy={loading}
              disabled={loading}
              onPress={() => setShowAccount(true)}
            >
              <UserRound size={20} color={colors.accentFg} />
              {loading ? (
                <ActivityIndicator color={colors.accent} />
              ) : (
                <Text style={[styles.rowLabel, { color: colors.text }]}>{accountLabel}</Text>
              )}
              <ChevronRight size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </>
        )}

        <Text accessibilityRole="header" style={heading}>{tr('settings.about')}</Text>
        <View style={[card, styles.row]}>
          <Text style={[styles.rowLabel, { color: colors.text }]}>{tr('settings.version')}</Text>
          <Text style={[textStyle.body, { color: colors.textSecondary }]}>{expo.version}</Text>
        </View>
      </ScrollView>
      {Platform.OS === 'web' && (
        <AccountSheet visible={showAccount} onClose={() => setShowAccount(false)} />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: {
    width: '100%', maxWidth: 680, alignSelf: 'center',
    paddingHorizontal: spacing[4], paddingTop: spacing[5], paddingBottom: spacing[10],
  },
  title: { ...textStyle.heading, fontSize: fontSize['2xl'] },
  section: { ...textStyle.subheading, marginTop: spacing[6], marginBottom: spacing[2] },
  card: { borderWidth: 1, borderRadius: radius.lg },
  modes: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2] },
  theme: { flexGrow: 1, flexBasis: 138, borderRadius: radius.lg, borderWidth: 2, padding: spacing[3], gap: 6 },
  swatches: { flexDirection: 'row', alignItems: 'center', gap: 5, height: 22 },
  swatch: { width: 16, height: 16, borderRadius: 8 },
  mode: {
    flexGrow: 1, flexBasis: 88, alignItems: 'center', justifyContent: 'center',
    paddingVertical: spacing[3], paddingHorizontal: spacing[1], gap: spacing[2],
  },
  modeLabel: { ...textStyle.body, fontWeight: fontWeight.semibold, textAlign: 'center' },
  row: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing[3],
    minHeight: 56, paddingHorizontal: spacing[4], paddingVertical: spacing[3],
  },
  divider: { borderTopWidth: 1 },
  webSwitch: { height: 28, width: 56 },
  rowLabel: { ...textStyle.body, fontWeight: fontWeight.medium, flex: 1 },
});
