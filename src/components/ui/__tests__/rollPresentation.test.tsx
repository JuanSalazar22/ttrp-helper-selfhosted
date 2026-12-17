import { act } from 'react';
import { create, type ReactTestRenderer } from 'react-test-renderer';
import { evaluateWfrpTest } from '@/dice/wfrp';
import { rollD20 } from '@/dice/engine';
import { LocaleProvider } from '@/i18n';
import { ThemeProvider } from '@/hooks/useTheme';
import { RollModal } from '../RollModal';
import { WfrpRollModal } from '../WfrpRollModal';

const mockTiming = jest.fn((value: number) => value);
jest.mock('react-native-reanimated', () => ({
  __esModule: true,
  default: { View: 'AnimatedView' },
  useAnimatedStyle: () => ({}),
  useSharedValue: (value: number) => ({ value }),
  withTiming: (...args: [number]) => mockTiming(...args),
  withSpring: (value: number) => value,
  withSequence: (...args: number[]) => args.at(-1),
}));
jest.mock('lottie-react-native', () => 'Lottie');
jest.mock('@/hooks/useReducedMotion', () => ({ useReducedMotion: () => mockReduced }));
let mockReduced = false;
let screen: ReactTestRenderer;
const buttons = { onClose: jest.fn(), onReroll: jest.fn() };

afterEach(async () => {
  if (screen) await act(async () => { screen.unmount(); });
  mockReduced = false;
  jest.restoreAllMocks();
  jest.clearAllMocks();
});

test('the die shows the kept face separately from the modified total with motion disabled', async () => {
  mockReduced = true;
  jest.spyOn(Math, 'random').mockReturnValueOnce(0.51).mockReturnValueOnce(0.3);
  const result = rollD20(4, { mode: 'advantage' });
  await act(async () => {
    screen = create(<LocaleProvider><RollModal result={result} {...buttons} /></LocaleProvider>);
  });
  expect(screen.root.findByProps({ testID: 'roll-face' }).props.children).toBe(11);
  expect(screen.root.findByProps({ testID: 'roll-total' }).props.children).toBe(15);
  expect(mockTiming).not.toHaveBeenCalled();
});

test('adjusting a WFRP result keeps the editable number without replaying the throw', async () => {
  const result = { ...evaluateWfrpTest(32, 54, -10, 'Perception'), adjusted: true };
  const onManualRoll = jest.fn();
  await act(async () => {
    screen = create(
      <ThemeProvider initialStyle="compact">
        <LocaleProvider initialLocale="es">
          <WfrpRollModal result={result} {...buttons} onDifficulty={jest.fn()} onManualRoll={onManualRoll} />
        </LocaleProvider>
      </ThemeProvider>,
    );
  });
  expect(screen.root.findByProps({ testID: 'roll-face' }).props.children).toBe(32);
  expect(screen.root.findByProps({ accessibilityLabel: 'Ingresa tu propia tirada' })).toBeTruthy();
  expect(mockTiming).not.toHaveBeenCalled();
});
