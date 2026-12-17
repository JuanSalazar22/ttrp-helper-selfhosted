import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  FlatList,
  ScrollView,
  ActivityIndicator,
  Platform,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Plus, Upload, Copy, Trash2, User, Search, X } from 'lucide-react-native';
import { useTheme } from '@/hooks/useTheme';
import { useCharacterList } from '@/hooks/useCharacterList';
import { useTranslation, useLocale } from '@/i18n';
import { useAuth } from '@/auth/AuthProvider';

import type { CharacterRow } from '@/types';
import { summarize } from '@/systems/registry';
import { useRulesCatalog } from '@/hooks/useRulesCatalog';
import { ImportModal } from '@/components/ui/ImportModal';
import { LibraryEmblem } from '@/components/ui/LibraryEmblem';
import { SyncBadge } from '@/components/SyncBadge';
import { AccountSheet } from '@/components/ui/AccountSheet';
import { CreateCharacterModal } from '@/components/ui/CreateCharacterModal';
import { DeleteCharacterModal } from '@/components/ui/DeleteCharacterModal';
import { extractTags, matchesQuery } from '@/lib/characterSearch';
import { hoverTitle } from '@/lib/a11y';

function CharacterCard({
  row,
  onPress,
  onDuplicate,
  onDelete,
}: {
  row: CharacterRow;
  onPress: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  const t = useTheme();
  const tr = useTranslation();
  const { locale } = useLocale();
  const { label, subtitle } = useMemo(() => summarize(row.data, row.system), [row.data, row.system]);
  const tags = useMemo(() => extractTags(row), [row]);

  const updated = new Date(row.updated_at);
  const updatedStr = updated.toLocaleDateString(locale, { month: 'short', day: 'numeric' });
  const duplicateLabel = tr('characters.duplicateA11y', { name: row.name });
  const deleteLabel = tr('characters.deleteA11y', { name: row.name });

  return (
    <View style={[styles.card, { backgroundColor: t.colors.card }]}>
      <TouchableOpacity style={styles.open} accessibilityRole="button" onPress={onPress} activeOpacity={0.75}>
        {row.portrait_uri ? (
          <Image
            source={{ uri: row.portrait_uri }}
            style={[styles.cardAvatar, { borderColor: t.colors.border }]}
          />
        ) : (
          <View
            style={[
              styles.cardAvatar,
              styles.cardAvatarPlaceholder,
              { borderColor: t.colors.border, backgroundColor: t.colors.backgroundSecondary },
            ]}
          >
            <Text style={[styles.initial, { color: t.colors.accentFg, fontFamily: t.fontFamily.serif }]}>
              {row.name.trim().charAt(0).toUpperCase()}
            </Text>
          </View>
        )}
        <View style={styles.cardLeft}>
          <Text numberOfLines={1} style={[styles.systemText, { color: t.colors.accentFg }]}>
            {label ?? tr('characters.unsupported')}
          </Text>
          <Text
            style={[styles.charName, { color: t.colors.text, fontFamily: t.fontFamily.serif }]}
            numberOfLines={1}
          >
            {row.name}
          </Text>
          {!!subtitle && (
            <Text style={[styles.charSub, { color: t.colors.textSecondary }]} numberOfLines={1}>
              {subtitle}
            </Text>
          )}
          {tags.length > 0 && (
            <View style={styles.tagsRow}>
              {tags.map((tag, i) => (
                <View
                  key={`${tag}-${i}`}
                  style={[
                    styles.tagChip,
                    { borderColor: t.colors.accent, backgroundColor: t.colors.accent + '14' },
                  ]}
                >
                  <Text style={[styles.tagChipText, { color: t.colors.accentFg }]} numberOfLines={1}>
                    {tag}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>
      </TouchableOpacity>
      <View style={styles.cardRight}>
        <Text style={[styles.updatedText, { color: t.colors.textMuted }]}>{updatedStr}</Text>
        <View style={styles.cardActions}>
          <TouchableOpacity
            onPress={onDuplicate}
            accessibilityRole="button"
            style={styles.cardAction}
            accessibilityLabel={duplicateLabel}
            {...hoverTitle(duplicateLabel)}
          >
            <Copy size={18} color={t.colors.textMuted} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={onDelete}
            accessibilityRole="button"
            style={styles.cardAction}
            accessibilityLabel={deleteLabel}
            {...hoverTitle(deleteLabel)}
          >
            <Trash2 size={18} color={t.colors.textMuted} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

// Character list screen (all platforms — expo-sqlite works on web too)
export default function CharactersScreen() {
  const t = useTheme();
  const tr = useTranslation();
  const router = useRouter();
  const catalog = useRulesCatalog();
  const [createId, setCreateId] = useState<string | null>(null);
  const [showImport, setShowImport] = useState(false);
  const [showAccount, setShowAccount] = useState(false);
  const [deleting, setDeleting] = useState<CharacterRow | null>(null);
  const [query, setQuery] = useState('');
  const { characters, loading, refresh, create, remove, duplicate, importCharacter, importHammergenCharacter } =
    useCharacterList();
  const { session, displayName } = useAuth();

  const filtered = useMemo(
    () => (query.trim() ? characters.filter((c) => matchesQuery(c, query)) : characters),
    [characters, query],
  );

  const accountLabel = tr('characters.accountA11y');

  // Refresh list when screen re-focuses (coming back from a sheet)
  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  const actions = (
    <View style={styles.actions}>
      <TouchableOpacity
        accessibilityRole="button"
        onPress={() => setCreateId(catalog.systems[0].id)}
        style={[styles.action, { backgroundColor: t.colors.accent }]}
      >
        <Plus size={19} color={t.colors.accentText} />
        <Text style={[styles.actionText, { color: t.colors.accentText }]}>{tr('characters.createA11y')}</Text>
      </TouchableOpacity>
      <TouchableOpacity
        accessibilityRole="button"
        onPress={() => setShowImport(true)}
        style={[styles.action, { backgroundColor: t.colors.backgroundSecondary }]}
      >
        <Upload size={18} color={t.colors.text} />
        <Text style={[styles.actionText, { color: t.colors.text }]}>{tr('characters.import')}</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: t.colors.background }]} edges={['top']}>
      <View style={styles.frame}>
        <View style={styles.header}>
          <View style={styles.heading}>
            <Text
              accessibilityRole="header"
              style={[styles.title, { color: t.colors.text, fontFamily: t.fontFamily.serif }]}
            >
              {tr('characters.title')}
            </Text>
            <Text style={[styles.charSub, { color: t.colors.textMuted }]}>
              {tr('characters.gameCount', { count: catalog.systems.length })}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <SyncBadge />
            {Platform.OS === 'web' && (
              <TouchableOpacity
                accessibilityRole="button"
                style={[styles.addButton, { backgroundColor: t.colors.backgroundSecondary }]}
                onPress={() => setShowAccount(true)}
                activeOpacity={0.8}
                accessibilityLabel={accountLabel}
                {...hoverTitle(accountLabel)}
              >
                {session && displayName ? (
                  <View style={[styles.avatarBadge, { backgroundColor: t.colors.accent }]}>
                    <Text style={[styles.avatarChar, { color: t.colors.accentText }]}>
                      {(displayName ?? '?')[0].toUpperCase()}
                    </Text>
                  </View>
                ) : (
                  <User size={18} color={t.colors.accent} />
                )}
              </TouchableOpacity>
            )}
          </View>
        </View>

        {loading && characters.length === 0 ? (
          <ActivityIndicator color={t.colors.accent} style={{ marginTop: 40 }} />
        ) : characters.length === 0 ? (
          <ScrollView contentContainerStyle={styles.empty}>
            <LibraryEmblem />
            <Text style={[styles.emptyTitle, { color: t.colors.text, fontFamily: t.fontFamily.serif }]}>
              {tr('characters.emptyTitle')}
            </Text>
            <Text style={[styles.emptyBody, { color: t.colors.textMuted }]}>{tr('characters.emptyBody')}</Text>
            {actions}
          </ScrollView>
        ) : (
          <>
            <View style={styles.toolbar}>
              <View style={[styles.searchWrap, { borderColor: t.colors.border, backgroundColor: t.colors.card }]}>
                <Search size={16} color={t.colors.textMuted} />
                <TextInput
                  value={query}
                  accessibilityLabel={tr('characters.searchPlaceholder')}
                  onChangeText={setQuery}
                  placeholder={tr('characters.searchPlaceholder')}
                  placeholderTextColor={t.colors.textMuted}
                  style={[styles.searchInput, { color: t.colors.text }]}
                  autoCorrect={false}
                  autoCapitalize="none"
                />
                {!!query && (
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={tr('characters.clear')}
                    style={styles.cardAction}
                    onPress={() => setQuery('')}
                  >
                    <X size={18} color={t.colors.textMuted} />
                  </TouchableOpacity>
                )}
              </View>
              {actions}
            </View>
            {filtered.length === 0 ? (
              <View style={styles.empty}>
                <Text style={[styles.emptyBody, { color: t.colors.textMuted }]}>
                  {tr('characters.noMatches', { query: query.trim() })}
                </Text>
              </View>
            ) : (
              <FlatList
                data={filtered}
                keyExtractor={(r) => r.id}
                contentContainerStyle={styles.list}
                keyboardShouldPersistTaps="handled"
                renderItem={({ item }) => (
                  <CharacterCard
                    row={item}
                    onPress={() => router.push(`/character/${item.id}`)}
                    onDuplicate={() => duplicate(item.id)}
                    onDelete={() => setDeleting(item)}
                  />
                )}
                ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
              />
            )}
          </>
        )}
      </View>
      {createId && (
        <CreateCharacterModal
          systems={catalog.systems}
          initialId={createId}
          onClose={() => setCreateId(null)}
          onCreate={async (system, name) => {
            const id = await create(system, name);
            setQuery('');
            router.push(`/character/${id}`);
          }}
        />
      )}
      {showImport && (
        <ImportModal
          catalog={catalog}
          onClose={() => setShowImport(false)}
          onInstalled={(id) => {
            setShowImport(false);
            setCreateId(id);
          }}
          onCharacter={async (hammergen) => {
            const id = await (hammergen ? importHammergenCharacter() : importCharacter());
            if (!id) return;
            setShowImport(false);
            setQuery('');
            router.push(`/character/${id}`);
          }}
        />
      )}

      <DeleteCharacterModal
        visible={deleting !== null}
        name={deleting?.name ?? ''}
        onConfirm={() => {
          if (deleting) remove(deleting.id);
        }}
        onClose={() => setDeleting(null)}
      />

      <AccountSheet visible={showAccount} onClose={() => setShowAccount(false)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  frame: { flex: 1, width: '100%', maxWidth: 940, alignSelf: 'center', paddingHorizontal: 16 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    paddingVertical: 22,
    gap: 12,
  },
  heading: { gap: 4 },
  title: { fontSize: 34, fontWeight: '700', letterSpacing: -1 },
  toolbar: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12, marginBottom: 20 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10, maxWidth: '100%' },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    borderRadius: 12,
    minHeight: 48,
    paddingHorizontal: 14,
  },
  actionText: { fontSize: 15, fontWeight: '600', flexShrink: 1 },
  addButton: { width: 46, height: 46, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  avatarBadge: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  avatarChar: { fontSize: 13, fontWeight: '700' },
  list: { paddingBottom: 32 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    paddingRight: 6,
  },
  open: { flex: 1, flexDirection: 'row', alignItems: 'center', paddingVertical: 18, paddingLeft: 14, gap: 12 },
  cardLeft: { flex: 1, gap: 4 },
  cardAvatar: { width: 52, height: 60, borderRadius: 12, borderWidth: 1 },
  cardAvatarPlaceholder: { alignItems: 'center', justifyContent: 'center' },
  initial: { fontSize: 26, fontWeight: '700' },
  cardRight: { alignItems: 'flex-end', gap: 4, paddingTop: 10 },
  cardActions: { flexDirection: 'row' },
  cardAction: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  systemText: { fontSize: 12, fontWeight: '600', letterSpacing: 0.3 },
  charName: { fontSize: 21, fontWeight: '700', letterSpacing: -0.4 },
  charSub: { fontSize: 14, lineHeight: 20 },
  tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 4 },
  tagChip: { maxWidth: '100%', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  tagChipText: { fontSize: 12, fontWeight: '500' },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexGrow: 1,
    flexBasis: 240,
    minHeight: 48,
    paddingLeft: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  searchInput: { flex: 1, fontSize: 16, minHeight: 44, padding: 0 },
  updatedText: { fontSize: 12, marginRight: 14, fontVariant: ['tabular-nums'] },
  empty: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: 12, paddingBottom: 64 },
  emptyTitle: { fontSize: 28, textAlign: 'center', fontWeight: '700', letterSpacing: -0.6 },
  emptyBody: { maxWidth: 380, fontSize: 16, textAlign: 'center', lineHeight: 24, marginBottom: 12 },
});
