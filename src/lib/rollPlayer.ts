import { createAudioPlayer } from 'expo-audio';

export function createRollPlayer(source: number) {
  return createAudioPlayer(source);
}
