"""Render original mono dice-on-wood clips with deterministic noise and resonances."""
from math import exp, sin, tau
from pathlib import Path
from random import Random
from struct import pack
import wave

RATE = 24000
OUT = Path(__file__).resolve().parents[1] / "assets" / "dice"


def render(name, notes):
    rng = Random(27)
    samples = [0.0] * int(RATE * (0.85 if notes else 0.43))

    def strike(at, freq, volume, decay, noise=0):
        start = int(at * RATE)
        for i in range(start, min(len(samples), start + int(decay * 10 * RATE))):
            t = (i - start) / RATE
            body = sin(tau * freq * t) + 0.32 * sin(tau * freq * 2.43 * t)
            click = noise * rng.uniform(-1, 1) * exp(-t / 0.002)
            samples[i] += volume * (body * exp(-t / decay) + click)

    for at, strength in [(0, 1), (.067, .75), (.11, .93), (.166, .61), (.206, .48), (.241, .31), (.273, .18)]:
        strike(at, rng.uniform(880, 1550), .25 * strength, .009, 1.25)
        strike(at, rng.uniform(180, 255), .22 * strength, .018)
    for index, freq in enumerate(notes):
        strike(.29 + index * .06, freq, .12, .065)
    with wave.open(str(OUT / f"{name}.wav"), "wb") as output:
        output.setparams((1, 2, RATE, 0, "NONE", "not compressed"))
        output.writeframes(b"".join(pack("<h", round(s * 28000)) for s in samples))


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    render("roll", [])
    render("critical", [523, 659, 784])
    render("fumble", [196, 147, 98])
