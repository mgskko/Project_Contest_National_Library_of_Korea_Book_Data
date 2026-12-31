"""영상 배경음악을 합성한다. 사용법: python music.py <출력.wav>  (numpy 필요, 120BPM)"""
import sys
import wave

import numpy as np

SR, DUR = 44100, 87
rng = np.random.default_rng(2022)
dry, wet = np.zeros((SR * DUR, 2)), np.zeros((SR * DUR, 2))
CUTS = [5, 11, 17, 23, 28, 36, 42, 48, 51, 57, 64, 70, 76]  # film.js의 장면 시작 시각
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
T = lambda d: np.arange(int(d * SR)) / SR


def put(t, s, g, pan=0.0, send=0.0):
    i = int(t * SR)
    if i < 0 or i >= len(dry):
        return
    s = s[: len(dry) - i] * g
    lr = np.stack([s * np.sqrt((1 - pan) / 2), s * np.sqrt((1 + pan) / 2)], 1)
    dry[i:i + len(s)] += lr
    wet[i:i + len(s)] += lr * send


def noise(d, hp=True):
    n = rng.standard_normal(int(d * SR))
    return np.diff(n, prepend=0) if hp else np.convolve(n, np.ones(30) / 30, "same")


t = T(.35); KICK = np.sin(2 * np.pi * (48 * t + 9 * (1 - np.exp(-28 * t)))) * np.exp(-9 * t)
t = T(.06); HAT = noise(.06)[: len(t)] * np.exp(-70 * t)
t = T(.22); CLAP = noise(.22)[: len(t)] * np.exp(-22 * t)
t = T(1.6); BOOM = np.sin(2 * np.pi * (36 * t + 6 * (1 - np.exp(-9 * t)))) * np.exp(-2.6 * t)
t = T(.5); RISE = noise(.5, False)[: len(t)] * (t / .5) ** 3


def pluck(m, d=.9):
    t = T(d); f = hz(m)
    return (np.sin(2 * np.pi * f * t) + .5 * np.sin(4 * np.pi * f * t) * np.exp(-7 * t) + .25 * np.sin(6 * np.pi * f * t) * np.exp(-12 * t)) * np.exp(-5 * t) * np.minimum(1, t / .003)


def bass(m, d=.42):
    t = T(d); f = hz(m)
    return np.tanh(1.6 * (np.sin(2 * np.pi * f * t) + .4 * np.sin(4 * np.pi * f * t))) * np.minimum(1, t / .005) * np.minimum(1, (d - t) / .05)


def pad(m, d):
    t = T(d)
    return sum(np.sin(2 * np.pi * hz(m) * k * t + p) for k, p in ((1, 0), (1.004, 1), (.996, 2), (2, 0))) * np.minimum(1, t / .3) * np.minimum(1, (d - t) / .5)


CH = [[50, 57, 62, 65, 69], [46, 53, 62, 65, 70], [41, 53, 60, 65, 69], [48, 55, 60, 64, 67]]  # Dm Bb F C
for b in range(DUR * 2):
    t0 = b / 2; c = CH[int(t0 // 2) % 4]
    calm = 23 <= t0 < 28.5; still = 48 <= t0 < 50.5; end = t0 >= 81; intro = t0 < 2
    if b % 4 == 0 and not still:
        for m in c[:4]:
            put(t0, pad(m + (12 if m < 50 else 0), 2.5), .022 if not calm else .03, send=.5)
    if still or end:
        continue
    if not calm and not intro:
        put(t0, KICK, .75)
        put(t0 + .25, HAT, .12, .3); put(t0 + .125, HAT, .05, -.3); put(t0 + .375, HAT, .05, -.3)
        if b % 2:
            put(t0, CLAP, .13, send=.4)
        for k in (0, .25):
            put(t0 + k, bass(c[0] - 12 + (12 if k and b % 4 == 3 else 0), .22), .17)
    for k in range(2 if calm or intro else 4):
        step = .25 if calm or intro else .125
        if calm and b % 2:
            break
        put(t0 + k * step, pluck(c[1 + (b * 3 + k * 2) % 4] + 12), .085, .5 * (-1) ** k, .5)
for x in CUTS:  # 장면이 바뀔 때
    put(x - .5, RISE, .5, send=.3); put(x, BOOM, .5)
put(48.1, BOOM, .9, send=.6); put(48.1, CLAP, .4, send=.8)
for i in range(6):
    put(23.9 + i * .16, pluck([74, 77, 81, 84, 86, 89][i], 1.6), .16, send=.8)
for i in range(30):
    put(28.8 + i * .05, pluck(96 - i, .4), .05, rng.uniform(-.7, .7), .4)
for i, ok in enumerate([1, 0, 1, 0, 0]):
    x = 51 + i * 1.2 + .5
    for m in ((81, 86) if ok else (50, 51)):
        put(x, pluck(m, .8), .2, send=.4)
    put(x, CLAP, .3)
for i in range(9):
    put(42.5 + i * .28, pluck(86 - i * 2, .5), .1, send=.3)
rev = np.zeros_like(wet)
for d, g in ((.031, .5), (.067, .42), (.113, .35), (.179, .27), (.263, .2), (.375, .15), (.53, .09)):
    k = int(d * SR); rev[k:] += wet[:-k][:, ::-1 if int(d * 1000) % 2 else 1] * g
out = np.tanh((dry + rev) * 1.1)
n = np.arange(len(out)) / SR
out *= (np.minimum(1, n / .3) * np.minimum(1, (DUR - n) / 2.5))[:, None]
out *= .8 / np.abs(out).max()
with wave.open(sys.argv[1], "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((out * 32767).astype("<i2").tobytes())
