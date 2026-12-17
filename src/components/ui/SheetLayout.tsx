import { useRef, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '@/hooks/useTheme';
import { useWideLayout } from '@/hooks/useWideLayout';
import { useTranslation } from '@/i18n';
import type { Messages } from '@/i18n/types';
import { CharacterPortrait } from './CharacterPortrait';
import { TagEditor } from './TagEditor';
import { TextEditModal } from './TextEditModal';

type Tab = keyof Messages['sheet']['tabs'];
type LayoutProps = {
  header: ReactNode;
  initialTab: Tab;
  groups: { id: Tab; left: ReactNode; right?: ReactNode }[];
};

export function SheetLayout({ header, initialTab, groups }: LayoutProps) {
  const { compact, colors } = useTheme();
  const { wide, width, height } = useWideLayout();
  const tr = useTranslation();
  const [active, setActive] = useState(initialTab);
  const scroll = useRef<ScrollView>(null);
  const headerHeight = useRef(0);
  const narrow = width < 720;
  const inset = compact ? 12 : narrow ? 16 : 24;

  function tab(id: Tab) {
    const selected = id === active;
    const label = tr(`sheet.tabs.${id}`);
    return (
      <TouchableOpacity
        key={id}
        accessibilityRole="tab"
        accessibilityLabel={label}
        accessibilityState={{ selected }}
        onPress={() => {
          setActive(id);
          // Don't land below the new group, or hide it behind a tall identity block.
          const y = headerHeight.current > height / 3 ? headerHeight.current : 0;
          scroll.current?.scrollTo({ y, animated: false });
        }}
        style={[styles.tab, {
          minHeight: compact ? 44 : 48,
          paddingHorizontal: compact ? 9 : 12,
          borderBottomColor: selected ? colors.accentFg : 'transparent',
        }]}
      >
        <Text style={{ color: selected ? colors.accentFg : colors.textSecondary, fontWeight: selected ? '700' : '500', fontSize: 14 }}>
          {label}
        </Text>
      </TouchableOpacity>
    );
  }

  return (
    <ScrollView ref={scroll} stickyHeaderIndices={[1]} keyboardShouldPersistTaps="handled"
      style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ paddingBottom: 48 }}>
      <View onLayout={e => { headerHeight.current = e.nativeEvent.layout.height; }}>{header}</View>
      <View style={[styles.nav, { backgroundColor: colors.background, borderColor: colors.border }]}>
        <View accessibilityRole="tablist" style={[styles.container, styles.row, { paddingHorizontal: inset - 9 }]}>
          {/* On phones Combat stays in reach even when the other labels scroll. */}
          {narrow && <View style={{ borderRightWidth: 1, borderRightColor: colors.border }}>{tab('combat')}</View>}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            {groups.map(({ id }) => narrow && id === 'combat' ? null : tab(id))}
          </ScrollView>
        </View>
      </View>
      <View style={[styles.container, { paddingHorizontal: inset, paddingTop: compact ? 12 : 20 }]}>
        {groups.map(({ id, left, right }) => {
          const columns = wide && !narrow && !!right;
          // Keep the same editor instances, including drafts, across tabs and rotation.
          return (
            <View key={id} testID={`sheet-panel-${id}`} accessibilityElementsHidden={id !== active}
              importantForAccessibility={id === active ? 'auto' : 'no-hide-descendants'}
              style={{
                display: id === active ? 'flex' : 'none',
                flexDirection: columns ? 'row' : 'column',
                gap: columns ? inset : 0,
                maxWidth: columns ? undefined : 720,
                width: '100%',
                alignSelf: 'center',
              }}>
              <View style={columns && styles.column}>{left}</View>
              {right && <View style={columns && [styles.column, { borderLeftWidth: 1, borderLeftColor: colors.border, paddingLeft: inset }]}>{right}</View>}
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}

type IdentityProps = {
  character: { system: 'wfrp4e' | 'dnd5e'; name: string; tags: string[] };
  onChange: (patch: { name: string } | { tags: string[] }) => void;
  portraitUri?: string | null;
  onPortraitChange?: (uri: string | null) => void;
  action?: ReactNode;
  children: ReactNode;
  resources: { label: string; value: string | number }[];
};

export function SheetIdentity({ character, onChange, portraitUri, onPortraitChange, action, children, resources }: IdentityProps) {
  const { compact, headingFont, colors } = useTheme();
  const { width } = useWideLayout();
  const tr = useTranslation();
  const [editing, setEditing] = useState(false);
  const narrow = width < 720;
  const wfrp = character.system === 'wfrp4e';
  const nameLabel = tr(wfrp ? 'wfrp.header.name' : 'create.characterName');
  const name = character.name || tr(wfrp ? 'wfrp.header.unnamed' : 'sheet.unnamed');
  const spacing = compact ? 8 : 14;

  return (
    <View style={{ backgroundColor: colors.backgroundSecondary }}>
      <View style={[styles.container, {
        paddingHorizontal: compact ? 12 : narrow ? 16 : 24,
        paddingVertical: compact ? 10 : narrow ? 14 : 20,
        gap: spacing,
        flexDirection: narrow ? 'column' : 'row',
        alignItems: narrow ? 'stretch' : 'center',
      }]}>
        <View style={[!narrow && styles.column, { gap: compact ? 5 : 8 }]}>
          <View style={[styles.row, { alignItems: 'center', gap: spacing }]}>
            {onPortraitChange && (
              <View style={[styles.frame, compact ? { borderColor: colors.border } : { borderColor: colors.goldText, padding: 5, borderRadius: 32 }]}>
                <CharacterPortrait size="sm" portraitUri={portraitUri ?? null} onChange={onPortraitChange} />
              </View>
            )}
            <TouchableOpacity style={[styles.column, styles.nameButton]} disabled={!onPortraitChange}
              accessibilityRole="button" accessibilityLabel={`${nameLabel}: ${name}`} onPress={() => setEditing(true)}>
              <Text style={[styles.caption, { color: colors.goldText }]}>{tr(wfrp ? 'report.systemWfrp' : 'report.systemDnd')}</Text>
              <Text numberOfLines={1} style={[styles.name, {
                color: colors.text, fontFamily: headingFont, fontSize: compact ? 21 : narrow ? 24 : 28,
                borderBottomColor: colors.accentFg + '59',
              }]}>{name}</Text>
            </TouchableOpacity>
            {action}
          </View>
          {children}
          <TagEditor tags={character.tags ?? []} onChange={tags => onChange({ tags })} />
        </View>
        <View style={[styles.row, !narrow && { width: '43%', maxWidth: 410 }]}>
          {resources.map(({ label, value }, index) => (
            <View key={label} accessible accessibilityLabel={`${label}: ${value}`}
              style={[styles.stat, { borderLeftWidth: narrow && !index ? 0 : 1, borderColor: colors.border }]}>
              <Text style={[styles.caption, { color: colors.goldText, textAlign: 'center' }]}>{label}</Text>
              <Text adjustsFontSizeToFit numberOfLines={1} style={[styles.value, {
                color: colors.text, fontFamily: headingFont, fontSize: compact ? 19 : narrow ? 22 : 25,
              }]}>{value}</Text>
            </View>
          ))}
        </View>
        <TextEditModal visible={editing} title={nameLabel} value={character.name}
          onSave={name => onChange({ name })} onClose={() => setEditing(false)} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { width: '100%', maxWidth: 1148, alignSelf: 'center' },
  row: { flexDirection: 'row' },
  column: { flex: 1, minWidth: 0 },
  nav: { borderTopWidth: 1, borderBottomWidth: 1 },
  tab: { justifyContent: 'center', paddingTop: 3, borderBottomWidth: 3 },
  frame: { borderWidth: 1, borderRadius: 12, overflow: 'hidden' },
  nameButton: { justifyContent: 'center', minHeight: 44, gap: 2 },
  name: { fontWeight: '600', alignSelf: 'flex-start', maxWidth: '100%', borderBottomWidth: 1 },
  caption: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1 },
  stat: { flex: 1, minWidth: 0, paddingHorizontal: 3, gap: 3, justifyContent: 'center' },
  value: { textAlign: 'center', fontWeight: '700', fontVariant: ['tabular-nums'] },
});
