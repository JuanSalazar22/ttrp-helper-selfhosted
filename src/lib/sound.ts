import type { WfrpFlair } from '@/dice/wfrp';
import { createRollPlayer } from './rollPlayer';

const roll = require('../../assets/dice/roll.wav');
const critical = require('../../assets/dice/critical.wav');
const fumble = require('../../assets/dice/fumble.wav');
const clips = { crit: critical, autoSuccess: critical, fumble, autoFailure: fumble, chaos: fumble };

let player: ReturnType<typeof createRollPlayer> | undefined;
let cleanup: ReturnType<typeof setTimeout> | undefined;
let enabled = true;

function stop() {
  clearTimeout(cleanup);
  try { player?.remove(); } catch { /* device was disconnected */ }
  player = undefined;
}

export function setSoundEnabled(value: boolean) {
  enabled = value;
  if (!value) stop();
}

export function playRollSound(flair: WfrpFlair) {
  if (!enabled) return;
  stop();
  try {
    player = createRollPlayer(flair ? clips[flair] : roll);
    player.play();
    // Clips are under one second. Also release if playback never starts.
    cleanup = setTimeout(stop, 2500);
  } catch {
    stop();
  }
}
