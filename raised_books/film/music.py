"""영상 배경음악을 합성한다. 사용법: python music.py <출력.wav>  (numpy 필요)"""
import sys
import wave

import numpy as np

SR, DUR = 44100, 82
rng = np.random.default_rng(2022)
out = np.zeros((SR * DUR, 2))
hz = lambda m: 440 * 2 ** ((m - 69) / 12)


def put(t, sig, gain, pan=0.0):
    i = int(t * SR)
    sig = sig[: max(0, len(out) - i)] * gain
    out[i:i + len(sig), 0] += sig * np.sqrt((1 - pan) / 2)
    out[i:i + len(sig), 1] += sig * np.sqrt((1 + pan) / 2)


def pluck(m, d=2.2):
    t = np.arange(int(d * SR)) / SR
    f = hz(m)
    s = np.sin(2 * np.pi * f * t) + .35 * np.sin(4 * np.pi * f * t) * np.exp(-4 * t) + .12 * np.sin(6 * np.pi * f * t) * np.exp(-8 * t)
    return s * np.exp(-2.6 * t) * np.minimum(1, t / .004)


def pad(m, d):
    t = np.arange(int(d * SR)) / SR
    s = sum(np.sin(2 * np.pi * hz(m) * k * t + p) for k, p in ((1, 0), (1.003, 1), (.997, 2)))
    return s * np.minimum(1, t / 1.4) * np.minimum(1, (d - t) / 1.4)


CH = [(50, 57, 62, 66, 69), (47, 54, 62, 66, 71), (43, 55, 59, 62, 69), (45, 57, 61, 64, 71)]  # D Bm G A
for n in range(DUR // 4 + 1):
    t0, c = n * 4, CH[n % 4]
    quiet = 50 <= t0 < 54  # 전기공학 0종: 화음만 낮게 남긴다
    for m in c[:3]:
        put(t0, pad(m, 5), .035 if not quiet else .02, 0)
    if t0 < 6 or quiet or t0 >= 80:
        continue
    for k in range(8 if t0 >= 20 else 4):
        put(t0 + k * (.5 if t0 >= 20 else 1), pluck(c[[1, 3, 2, 4, 3, 2, 4, 3][k]] + 12), .09, .4 * (-1) ** k)
# 노란 책이 솟는 순간: 앞에서부터 번지는 소리
scale = [74, 76, 78, 81, 83, 86, 88, 90]
for i in range(44):
    x = i / 44
    put(18.45 + 2.6 * x ** 1.2, pluck(scale[int(x * 7.9)] + rng.choice([0, 0, -12]), 1.4), .085 * (1 - .5 * x), rng.uniform(-.8, .8))
for t in (56.9, 57.15):
    put(t, pluck(86, 1.6), .12)
d = int(.31 * SR)  # 짧은 잔향
for g in (.32, .16, .08):
    out[d:] += out[:-d][:, ::-1] * g
out *= np.minimum(1, np.minimum(np.arange(len(out)) / SR / 1, (len(out) - np.arange(len(out))) / SR / 2.5))[:, None]
out *= .7 / np.abs(out).max()
with wave.open(sys.argv[1], "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((out * 32767).astype("<i2").tobytes())
