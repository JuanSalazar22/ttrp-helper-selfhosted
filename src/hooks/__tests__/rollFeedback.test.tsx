import { act } from 'react';
import { create, type ReactTestRenderer } from 'react-test-renderer';
import { useRoll } from '../useRoll';
import { useWfrpRoll } from '../useWfrpRoll';
import { playRollSound } from '@/lib/sound';

jest.mock('@/lib/haptics', () => ({ haptic: jest.fn(), hapticHeavy: jest.fn() }));
jest.mock('@/lib/sound', () => ({ playRollSound: jest.fn() }));

let dice: ReturnType<typeof useRoll>;
let wfrp: ReturnType<typeof useWfrpRoll>;
let screen: ReactTestRenderer;

function Roller() {
  dice = useRoll();
  wfrp = useWfrpRoll();
  return null;
}

beforeEach(async () => {
  await act(async () => { screen = create(<Roller />); });
});

afterEach(async () => {
  await act(async () => { screen.unmount(); });
  jest.restoreAllMocks();
  jest.clearAllMocks();
});

test('checks, expressions, individual dice and rerolls each play once', () => {
  const rng = jest.spyOn(Math, 'random').mockReturnValue(0.99);
  act(() => dice.rollCheck(2, 'Dexterity'));
  expect(playRollSound).toHaveBeenLastCalledWith('crit');
  rng.mockReturnValue(0);
  act(() => dice.reroll());
  expect(playRollSound).toHaveBeenLastCalledWith('fumble');
  act(() => dice.rollExpression('2d6+1'));
  act(() => dice.rollDie(8));
  act(() => dice.dismiss());
  expect(playRollSound).toHaveBeenCalledTimes(4);
  expect(playRollSound).toHaveBeenLastCalledWith(null);
});

test('only virtual WFRP rolls trigger a throw, even when the physical roll is a critical', () => {
  jest.spyOn(Math, 'random').mockReturnValue(0.31);
  act(() => wfrp.rollTest(54, 'Perception'));
  expect(playRollSound).toHaveBeenCalledTimes(1);
  jest.mocked(playRollSound).mockClear();
  act(() => wfrp.setDifficulty(-10));
  expect(wfrp.result?.roll).toBe(32);
  act(() => wfrp.setManualRoll(22));
  expect(wfrp.result?.isCrit).toBe(true);
  expect(playRollSound).not.toHaveBeenCalled();
  act(() => wfrp.reroll());
  expect(playRollSound).toHaveBeenCalledTimes(1);
  expect(wfrp.result?.difficulty).toBe(-10);
});
