import { createAudioPlayer } from 'expo-audio';
import { playRollSound, setSoundEnabled } from '../sound';

jest.mock('expo-audio', () => ({ createAudioPlayer: jest.fn() }));

const player = { play: jest.fn(), remove: jest.fn() };

beforeEach(() => {
  setSoundEnabled(true);
  jest.mocked(createAudioPlayer).mockReturnValue(player as unknown as ReturnType<typeof createAudioPlayer>);
});
afterEach(() => {
  setSoundEnabled(false);
  jest.clearAllMocks();
});

test('normal throws play and muting immediately stops the current clip', () => {
  playRollSound(null);
  expect(player.play).toHaveBeenCalledTimes(1);
  setSoundEnabled(false);
  expect(player.remove).toHaveBeenCalledTimes(1);
  playRollSound('crit');
  expect(player.play).toHaveBeenCalledTimes(1);
});

test('repeated throws replace playback and a missing player does not break rolling', () => {
  playRollSound('crit');
  playRollSound('fumble');
  expect(player.remove).toHaveBeenCalledTimes(1);
  jest.mocked(createAudioPlayer).mockImplementationOnce(() => { throw new Error('No audio device'); });
  expect(() => playRollSound('chaos')).not.toThrow();
  playRollSound(null);
  expect(player.play).toHaveBeenCalledTimes(3);
});
