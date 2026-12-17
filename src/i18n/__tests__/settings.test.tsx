import { act } from 'react';
import { create, type ReactTestRenderer } from 'react-test-renderer';
import SettingsScreen from '../../../app/(tabs)/settings';
import { ThemeProvider, resolveThemeStyle, type ThemeStyle } from '@/hooks/useTheme';
import { LocaleProvider, type Locale } from '..';

const mockDb = { getFirstAsync: jest.fn(), runAsync: jest.fn() };
// Settings may choose its storage backend at module load, before the first render.
jest.mock('react-native', () => {
  const native = jest.requireActual('react-native');
  jest.replaceProperty(native.Platform, 'OS', 'web');
  return native;
});
jest.mock('expo-sqlite', () => ({ useSQLiteContext: () => mockDb }));
jest.mock('expo-audio', () => ({ createAudioPlayer: jest.fn() }));
jest.mock('@/auth/AuthProvider', () => ({ useAuth: () => ({ session: null, loading: false }) }));
jest.mock('@/components/ui/AccountSheet', () => ({ AccountSheet: () => null }));

describe('Settings', () => {
  let screen: ReactTestRenderer;
  const persist = jest.fn();
  const persistStyle = jest.fn();

  async function render(initialLocale?: Locale, initialStyle?: ThemeStyle) {
    mockDb.getFirstAsync.mockResolvedValue({ value: 'false' });
    await act(async () => {
      screen = create(
        <ThemeProvider initialStyle={initialStyle} onStyleChange={persistStyle}>
          <LocaleProvider initialLocale={initialLocale} onLocaleChange={persist}>
            <SettingsScreen />
          </LocaleProvider>
        </ThemeProvider>,
      );
    });
  }

  afterEach(async () => {
    await act(async () => { screen.unmount(); });
    jest.clearAllMocks();
  });

  afterAll(() => jest.restoreAllMocks());

  test('changing the visual theme preserves dark mode and only saves a user selection', async () => {
    await render();
    const radio = (accessibilityLabel: string) => screen.root.findByProps({ accessibilityLabel }).props;
    expect(radio('Illuminated')['aria-checked']).toBe(true);
    await act(async () => { radio('Dark').onPress(); });
    expect(persistStyle).not.toHaveBeenCalled();
    await act(async () => { radio('Compact').onPress(); });
    expect(radio('Compact')['aria-checked']).toBe(true);
    expect(radio('Dark')['aria-checked']).toBe(true);
    expect(persistStyle).toHaveBeenCalledWith('compact');
  });

  test('restores a localized theme and safely defaults unknown preferences', async () => {
    await render('es', resolveThemeStyle('compact'));
    expect(screen.root.findByProps({ accessibilityLabel: 'Compacto' }).props['aria-checked']).toBe(true);
    expect(persistStyle).not.toHaveBeenCalled();
    expect(resolveThemeStyle('invalid')).toBe('illuminated');
    expect(resolveThemeStyle(null)).toBe('illuminated');
  });

  test('restores the initial language without treating startup as a user choice', async () => {
    await render('es');
    expect(screen.root.findByProps({ accessibilityLabel: 'Idioma: Español' }).props['aria-expanded']).toBe(false);
    expect(persist).not.toHaveBeenCalled();
  });

  test('selecting a language updates screen labels and persists its ID', async () => {
    await render();
    const language = screen.root.findByProps({ accessibilityLabel: 'Language: English' });
    await act(async () => { language.props.onPress(); });
    const spanish = screen.root.findByProps({ accessibilityLabel: 'Español' });
    expect(spanish.props['aria-checked']).toBe(false);
    await act(async () => { spanish.props.onPress(); });
    expect(persist).toHaveBeenCalledWith('es');
    expect(screen.root.findByProps({ accessibilityLabel: 'Idioma: Español' }).props['aria-expanded']).toBe(false);
  });

  test.each([['Haptics', 'haptics_enabled'], ['Sound Effects', 'sound_enabled']])(
    'restores and saves %s on web',
    async (label, key) => {
      await render();
      const toggle = screen.root.findByProps({ accessibilityLabel: label });
      expect(toggle.props.value).toBe(false);
      await act(async () => { toggle.props.onValueChange(true); });
      expect(mockDb.runAsync).toHaveBeenCalledWith(expect.any(String), [key, 'true']);
    },
  );
});
