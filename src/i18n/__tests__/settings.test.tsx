import { act } from 'react';
import { create, type ReactTestRenderer } from 'react-test-renderer';
import SettingsScreen from '../../../app/(tabs)/settings';
import { ThemeProvider } from '@/hooks/useTheme';
import { LocaleProvider, type Locale } from '..';

const mockDb = { getFirstAsync: jest.fn(), runAsync: jest.fn() };
// Settings may choose its storage backend at module load, before the first render.
jest.mock('react-native', () => {
  const native = jest.requireActual('react-native');
  jest.replaceProperty(native.Platform, 'OS', 'web');
  return native;
});
jest.mock('expo-sqlite', () => ({ useSQLiteContext: () => mockDb }));
jest.mock('@/auth/AuthProvider', () => ({ useAuth: () => ({ session: null, loading: false }) }));
jest.mock('@/components/ui/AccountSheet', () => ({ AccountSheet: () => null }));

describe('Settings', () => {
  let screen: ReactTestRenderer;
  const persist = jest.fn();

  async function render(initialLocale?: Locale) {
    mockDb.getFirstAsync.mockResolvedValue({ value: 'false' });
    await act(async () => {
      screen = create(
        <ThemeProvider>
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
