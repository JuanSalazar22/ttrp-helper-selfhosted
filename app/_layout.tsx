// Polyfill crypto.getRandomValues() for Hermes/React Native — must be imported
// before anything that uses `uuid` (e.g. db queries, list/row ids).
import 'react-native-get-random-values';
import { useEffect, useCallback, useState } from 'react';
import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { initDatabase, DB_NAME } from '@/db/schema';
import { getSetting, setSetting, seedContentLibrary, seedWfrpContentTranslations } from '@/db/queries';
import { ThemeProvider, useTheme, resolveThemeStyle, type ThemeMode, type ThemeStyle } from '@/hooks/useTheme';
import { setHapticsEnabled } from '@/lib/haptics';
import { setSoundEnabled } from '@/lib/sound';
import { LocaleProvider, resolveLocale, type Locale } from '@/i18n';
import { AuthProvider } from '@/auth/AuthProvider';
import { SyncProvider } from '@/sync/SyncProvider';
import { useWebDbLock } from '@/hooks/useWebDbLock';
import { DbLockedScreen } from '@/components/ui/DbLockedScreen';

function AppContent() {
  const t = useTheme();
  return (
    <>
      <StatusBar style={t.isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false }} />
    </>
  );
}

function ThemedApp() {
  const db = useSQLiteContext();
  const [initial, setInitial] = useState<{ locale: Locale; mode: ThemeMode; style: ThemeStyle } | null>(null);
  const persist = useCallback((key: string, value: string) => {
    setSetting(db, key, value).catch(error => console.warn(`Could not save ${key}`, error));
  }, [db]);

  // Restore preferences before presenting any roll buttons, including on a cold start.
  useEffect(() => {
    let active = true;
    const read = (key: string) => getSetting(db, key).catch(error => {
      console.warn(`Could not read ${key}`, error);
      return null;
    });
    (async () => {
      const [locale, mode, style, haptics, sound] = await Promise.all([
        read('locale'), read('theme_mode'), read('theme_style'), read('haptics_enabled'), read('sound_enabled'),
      ]);
      if (!active) return;
      setHapticsEnabled(haptics !== 'false');
      setSoundEnabled(sound !== 'false');
      setInitial({
        locale: resolveLocale(locale),
        mode: mode === 'light' || mode === 'dark' ? mode : 'system',
        style: resolveThemeStyle(style),
      });
      try { await seedContentLibrary(db); } catch (e) { console.warn('content seed failed', e); }
      try { await seedWfrpContentTranslations(db); } catch (e) { console.warn('es content seed failed', e); }
    })();
    return () => { active = false; };
  }, [db]);

  if (!initial) return null;
  return (
    <ThemeProvider initialMode={initial.mode} initialStyle={initial.style}
      onModeChange={mode => persist('theme_mode', mode)} onStyleChange={style => persist('theme_style', style)}>
      <LocaleProvider initialLocale={initial.locale} onLocaleChange={locale => persist('locale', locale)}>
        <SyncProvider>
          <AppContent />
        </SyncProvider>
      </LocaleProvider>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  // expo-sqlite now supports web (wa-sqlite), so the SQLite provider is mounted
  // on every platform — no web-only fallback tree. useWebDbLock gates that mount
  // behind a Web Locks request so a second browser tab doesn't crash wa-sqlite's
  // OPFS VFS (see useWebDbLock).
  const dbLock = useWebDbLock();
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      {dbLock === 'blocked' ? (
        <DbLockedScreen />
      ) : dbLock === 'granted' ? (
        <AuthProvider>
          <SQLiteProvider databaseName={DB_NAME} onInit={initDatabase}>
            <ThemedApp />
          </SQLiteProvider>
        </AuthProvider>
      ) : null}
    </GestureHandlerRootView>
  );
}
