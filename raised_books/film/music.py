"""영상 배경음악을 합성한다. 사용법: python music.py <출력.wav>  (numpy 필요, 120BPM)"""
import sys
import wave

import numpy as np

SR, DUR = 44100, 90
rng = np.random.default_rng(2022)
dry, wet = np.zeros((SR * DUR, 2)), np.zeros((SR * DUR, 2))
CUTS = [7, 20, 28, 45, 50, 57, 65, 72, 78]  # src/main.js의 PLAN과 맞춘다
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
    calm = 33.5 <= t0 < 38; still = 42 <= t0 < 45; end = t0 >= 84; intro = t0 < 2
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
# 화면의 동작과 맞춘 소리(초는 src/scenes*.js의 시각에서 온다)
for k in range(56):  # 서울에 층이 쌓인다
    put(10.1 + k * .052 + .17, pluck(60 + k * .5, .25), .05, rng.uniform(-.3, .3), .3)
put(17.28, CLAP, .35, send=.6); put(17.28, BOOM, .5)
for k in range(24):  # 종이가 날아든다
    put(20.5 + k * .15, HAT, .1, rng.uniform(-.8, .8), .5)
put(24.5, BOOM, .6, send=.4)
put(33.7, BOOM, .8, send=.8)  # 불이 꺼진다
for k in range(34):  # 창문에 불이 켜진다
    put(36.6 + rng.uniform(0, 1.5), pluck(rng.choice([74, 77, 81, 84, 86, 89]), .7), .045, rng.uniform(-.8, .8), .8)
put(38.3, BOOM, .6); put(38.3, CLAP, .3, send=.6)
put(42.23, BOOM, 1., send=.6); put(42.23, CLAP, .45, send=.9)  # 0이 떨어진다
for i, ok in enumerate([1, 0, 1, 0, 0]):  # 책 검사대
    x = 50 + i * 1.4 + .55
    for m in ((81, 86) if ok else (50, 51)):
        put(x, pluck(m, .8), .2, send=.4)
    put(x, CLAP, .3)
    if not ok:
        put(x + .2, BOOM, .5)
for k in range(260):  # 구슬이 쏟아진다
    put(58 + 3.2 * rng.random() ** .8, pluck(rng.integers(84, 104), .08), .02, rng.uniform(-.9, .9), .2)
put(62.1, CLAP, .3, send=.5)
for k in range(30):  # 공이 떨어진다
    put(72.44 if k == 0 else 73 + k * .055 + .27, BOOM if k < 3 else pluck(76 - k, .3), [.8, .4, .4][k] if k < 3 else .07, rng.uniform(-.5, .5), .3)
for k in range(11):  # 점자가 솟는다
    if k != 7:
        put(80.15 + k * .09, pluck([74, 77, 81, 84, 86, 89, 86, 0, 89, 93, 98][k], 1.4), .12, (k - 5) / 7, .8)
rev = np.zeros_like(wet)
for d, g in ((.031, .5), (.067, .42), (.113, .35), (.179, .27), (.263, .2), (.375, .15), (.53, .09)):
    k = int(d * SR); rev[k:] += wet[:-k][:, ::-1 if int(d * 1000) % 2 else 1] * g
out = np.tanh((dry + rev) * 1.1)
n = np.arange(len(out)) / SR
out *= (np.minimum(1, n / .3) * np.minimum(1, (DUR - n) / 2.5))[:, None]
out *= .72 / np.abs(out).max()
with wave.open(sys.argv[1], "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((out * 32767).astype("<i2").tobytes())
