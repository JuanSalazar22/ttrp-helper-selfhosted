// Metro emits a URL for web assets. Keep play()'s promise so browser autoplay
// restrictions and interrupted requests never produce an unhandled rejection.
export function createRollPlayer(source: string) {
  const audio = new Audio(source);
  return {
    play: () => audio.play().catch(() => {}),
    remove: () => audio.pause(),
  };
}
