import { useEffect, useState } from 'react';
import {
  View, Text, Modal, TextInput, TouchableOpacity, FlatList, ScrollView,
  StyleSheet, KeyboardAvoidingView, Platform, ActivityIndicator,
} from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { Info, Search, X } from 'lucide-react-native';
import { useTheme } from '@/hooks/useTheme';
import { useLocale, useTranslation } from '@/i18n';
import { searchContent } from '@/db/queries';
import { hoverTitle } from '@/lib/a11y';
import type { ContentCategory, ContentRecord } from '@/data/wfrp-content';
import { WikiModal } from './WikiModal';

// Comfortably above the largest seeded category (Trappings, ~640 entries) so browsing
// with an empty query — or a broad search — returns everything instead of silently
// truncating to an alphabetical slice. FlatList only renders what's on screen, so a
// generous fetch here doesn't cost anything at render time. `rows.length === SEARCH_LIMIT` is a safety net in
// case a future content update ever pushes a category past this.
const SEARCH_LIMIT = 1000;
const CATEGORIES: ContentCategory[] = [
  'skill', 'talent', 'career', 'spell', 'prayer', 'trapping', 'quality',
  'mutation', 'creature_trait', 'rune', 'critical_wound',
];

type Props = {
  visible: boolean;
  category: ContentCategory;
  title: string;
  /** Without a selection handler this is a read-only, cross-category library. */
  onSelect?: (record: ContentRecord, query: string) => void;
  onClose: () => void;
  /** Optional one-line summary shown under each result name. */
  subtitle?: (r: ContentRecord) => string;
  /** If set, shows a "Use <query>" row so the typed text can be used as a custom entry. */
  onUseCustom?: (query: string) => void;
  /** Optional client-side filter applied to search results (e.g. weapons-only). */
  filter?: (r: ContentRecord) => boolean;
};

// Searchable autocomplete over the seeded WFRP book content. Picking a row hands the
// full trimmed record back to the caller, which prefills its own add/edit form.
export function ContentPicker({ visible, category: initialCategory, title, onSelect, onClose, subtitle, onUseCustom, filter }: Props) {
  const t = useTheme();
  const tr = useTranslation();
  const db = useSQLiteContext();
  const { locale } = useLocale();
  const [query, setQuery] = useState('');
  const [rows, setRows] = useState<ContentRecord[]>([]);
  const [truncated, setTruncated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [browseCategory, setBrowseCategory] = useState(initialCategory);
  const [preview, setPreview] = useState<ContentRecord | null>(null);
  const category = onSelect ? initialCategory : browseCategory;

  useEffect(() => {
    if (!visible) return;
    setQuery('');
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    setRows([]);
    setLoading(true);
    const handle = setTimeout(async () => {
      try {
        const res = await searchContent(db, category, query, SEARCH_LIMIT, locale);
        if (!cancelled) {
          setRows(filter ? res.filter(filter) : res);
          // Only meaningful for the unfiltered case — a filter can legitimately shrink
          // a full result set well under SEARCH_LIMIT with nothing missing.
          setTruncated(!filter && res.length >= SEARCH_LIMIT);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 150);
    return () => { cancelled = true; clearTimeout(handle); };
  }, [visible, query, category, db, locale]);

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.overlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <TouchableOpacity style={StyleSheet.absoluteFill as any} onPress={onClose} />
        <View style={[styles.sheet, { backgroundColor: t.colors.card, borderColor: t.colors.border }]}>
          <View style={styles.headerRow}>
            <Text style={[styles.title, { color: t.colors.text, fontFamily: t.fontFamily.serif }]}>{title}</Text>
            <TouchableOpacity onPress={onClose} hitSlop={12} accessibilityLabel={tr('wfrp.contentPicker.closeA11y')} {...hoverTitle(tr('wfrp.contentPicker.closeA11y'))}><X size={22} color={t.colors.textMuted} /></TouchableOpacity>
          </View>

          <View style={[styles.searchBox, { borderColor: t.colors.border, backgroundColor: t.colors.backgroundSecondary }]}>
            <Search size={16} color={t.colors.textMuted} />
            <TextInput
              style={[styles.searchInput, { color: t.colors.text }]}
              placeholder={tr('wfrp.contentPicker.searchPlaceholder')}
              placeholderTextColor={t.colors.textMuted}
              value={query}
              onChangeText={setQuery}
              autoFocus
              autoCorrect={false}
            />
          </View>

          {!onSelect && (
            <ScrollView horizontal style={styles.categories} keyboardShouldPersistTaps="handled">
              {CATEGORIES.map(key => (
                <TouchableOpacity key={key} accessibilityRole="button" accessibilityState={{ selected: key === category }}
                  style={[styles.tab, { borderBottomColor: key === category ? t.colors.accent : 'transparent' }]}
                  onPress={() => setBrowseCategory(key)}>
                  <Text style={{ color: key === category ? t.colors.accentFg : t.colors.textSecondary }}>
                    {tr(`wfrp.wiki.categories.${key}`)}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
          <FlatList
            data={rows}
            keyExtractor={(r) => r.id}
            keyboardShouldPersistTaps="handled"
            style={styles.list}
            ListHeaderComponent={
              onUseCustom && query.trim() ? (
                <TouchableOpacity
                  style={[styles.customRow, { borderColor: t.colors.accent }]}
                  onPress={() => { onUseCustom(query.trim()); onClose(); }}
                  activeOpacity={0.6}
                >
                  <Text style={[styles.customText, { color: t.colors.accentFg }]} numberOfLines={1}>
                    {tr('wfrp.contentPicker.useCustom', { query: query.trim() })}
                  </Text>
                </TouchableOpacity>
              ) : null
            }
            ListEmptyComponent={
              loading
                ? <ActivityIndicator style={{ marginTop: 24 }} color={t.colors.accent} />
                : <Text style={[styles.empty, { color: t.colors.textMuted }]}>{tr(onSelect ? 'wfrp.contentPicker.noMatches' : 'wfrp.wiki.empty')}</Text>
            }
            ListFooterComponent={
              truncated ? (
                <Text style={[styles.truncatedHint, { color: t.colors.textMuted }]}>
                  {tr('wfrp.contentPicker.truncatedHint', { n: SEARCH_LIMIT })}
                </Text>
              ) : null
            }
            renderItem={({ item }) => (
              <View style={[styles.rowItem, { borderBottomColor: t.colors.border }]}>
                <TouchableOpacity style={{ flex: 1, paddingVertical: 12 }}
                  onPress={() => {
                    if (!onSelect) return setPreview(item);
                    onSelect(item, query);
                    onClose();
                  }}>
                  <Text style={[styles.rowName, { color: t.colors.text }]}>{item.name}</Text>
                  {(subtitle || !!item.page) && (
                    <Text style={[styles.rowSub, { color: t.colors.textSecondary }]} numberOfLines={2}>
                      {[item.page, subtitle?.(item)].filter(Boolean).join(' · ')}
                    </Text>
                  )}
                </TouchableOpacity>
                {!!onSelect && (
                  <TouchableOpacity style={{ padding: 12 }} onPress={() => setPreview(item)}
                    accessibilityRole="button" accessibilityLabel={tr('wfrp.wiki.infoFor', { name: item.name })}>
                    <Info size={20} color={t.colors.accentFg} />
                  </TouchableOpacity>
                )}
              </View>
            )}
          />
        </View>
      </KeyboardAvoidingView>
      <WikiModal visible={!!preview} title={preview?.name ?? ''} onClose={() => setPreview(null)}
        subtitle={[preview?.page, preview?.tests, preview?.range, preview?.target, preview?.duration].filter(Boolean).join(' · ')}
        body={[preview?.description, Array.isArray(preview?.levels) && preview.levels.map(l => l.name).join(' → ')].filter(Boolean).join('\n\n')}
      />
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 16, borderTopRightRadius: 16, borderTopWidth: 1, padding: 20, paddingBottom: 28, height: '80%' },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  title: { fontSize: 18, fontWeight: '700' },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, height: 44 },
  searchInput: { flex: 1, fontSize: 15 },
  list: { marginTop: 8 },
  empty: { textAlign: 'center', marginTop: 24, fontSize: 13, paddingHorizontal: 20 },
  truncatedHint: { textAlign: 'center', marginTop: 8, marginBottom: 4, fontSize: 12, paddingHorizontal: 20 },
  customRow: { paddingVertical: 12, paddingHorizontal: 12, borderWidth: 1, borderRadius: 8, borderStyle: 'dashed', marginBottom: 6 },
  customText: { fontSize: 14, fontWeight: '700' },
  categories: { flexGrow: 0, flexShrink: 0, marginTop: 6 },
  tab: { padding: 12, borderBottomWidth: 2 },
  rowItem: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: StyleSheet.hairlineWidth },
  rowName: { fontSize: 15, fontWeight: '600' },
  rowSub: { fontSize: 12, marginTop: 2 },
});
