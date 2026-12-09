#!/usr/bin/env python3
"""ショート用のBGMと効果音をその場で合成する（素材ファイル不要・権利フリー）。

  python3 audio.py <出力.wav>

132BPM。フック（0-4.7秒）はアルペジオとライザーだけ、対戦中（4.7-28.7秒）は
ビート入り、ルール一覧（28.7-33.7秒）でそのまま押し切り、エンドカードで
ジャーンと止める。gamekeiba の bgm.py と同じ作り方。
"""
import os
import sys
import wave

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from frames import scene_clips  # noqa: E402

SR = 44100
BPM = 132
BEAT = 60 / BPM
BAR = BEAT * 4

TAKES = sys.argv[2] if len(sys.argv) > 2 else "build/take"
CLIPS = scene_clips(TAKES)

PLAY_IN = 4.7                                     # 見どころパートの頭
WALL_IN = PLAY_IN + sum(c["dur"] for c in CLIPS)  # ルール一覧
END_IN = WALL_IN + 4.5                            # エンドカード
TOTAL = END_IN + 3.8

# C-G-Am-F（明るいループ）。(ベースのMIDI, コード構成音)
PROG = [
    (48, [60, 64, 67]),
    (55, [59, 62, 67]),
    (57, [60, 64, 69]),
    (53, [60, 65, 69]),
]


def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def env(n, a=0.005, d=0.1, s=0.6, r=0.05, length=None):
    length = length if length is not None else n / SR
    t = np.arange(n) / SR
    e = np.where(t < a, t / np.maximum(a, 1e-6),
                 np.where(t < a + d, 1 - (1 - s) * (t - a) / d, s))
    rel = t > length
    e[rel] *= np.exp(-(t[rel] - length) / max(r, 1e-3))
    return e


def lowpass(x, cutoff):
    a = np.exp(-2 * np.pi * cutoff / SR)
    y = np.empty_like(x)
    acc = 0.0
    for i, v in enumerate(x):
        acc = (1 - a) * v + a * acc
        y[i] = acc
    return y


def saw(fq, n, detune=0.0):
    t = np.arange(n) / SR
    out = 0
    for d in (-detune, 0, detune):
        out = out + (2 * ((fq * (1 + d) * t) % 1.0) - 1)
    return out / 3


def square(fq, n, duty=0.5):
    t = np.arange(n) / SR
    return np.where((fq * t) % 1.0 < duty, 1.0, -1.0)


def sine(fq, n):
    return np.sin(2 * np.pi * fq * np.arange(n) / SR)


class Mix:
    def __init__(self, total):
        self.buf = np.zeros(int(total * SR) + SR)

    def add(self, t, x, g=1.0):
        i = int(t * SR)
        if i < 0:
            x, i = x[-i:], 0
        self.buf[i:i + len(x)] += x * g


def kick(n=int(0.3 * SR)):
    t = np.arange(n) / SR
    f = 120 * np.exp(-t * 26) + 48
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 11)


def snare(rng, n=int(0.17 * SR)):
    t = np.arange(n) / SR
    return (rng.uniform(-1, 1, n) * np.exp(-t * 26) * 0.8
            + sine(190, n) * np.exp(-t * 34) * 0.4)


def hat(rng, n=int(0.045 * SR)):
    t = np.arange(n) / SR
    x = rng.uniform(-1, 1, n)
    return (x - lowpass(x, 5500)) * np.exp(-t * 95)


def crash(rng, n=int(2.2 * SR)):
    t = np.arange(n) / SR
    x = rng.uniform(-1, 1, n)
    return (x - lowpass(x, 2500)) * np.exp(-t * 2.2)


def whoosh(rng, n=int(0.45 * SR)):
    t = np.arange(n) / SR
    x = rng.uniform(-1, 1, n)
    return (x - lowpass(x, 900)) * (np.sin(np.pi * t / t[-1]) ** 2)


def pling(m=84, n=int(0.5 * SR)):
    return sine(hz(m), n) * np.exp(-np.arange(n) / SR * 9) * 0.8


def ding():
    n = int(1.0 * SR)
    out = 0
    for m, g in ((79, 1.0), (84, 0.6), (88, 0.35)):
        out = out + sine(hz(m), n) * np.exp(-np.arange(n) / SR * 4.5) * g
    return out / 2


def thud(n=int(0.35 * SR)):
    t = np.arange(n) / SR
    return (sine(95, n) + 0.5 * sine(62, n)) * np.exp(-t * 15)


def main():
    out_path = sys.argv[1]
    rng = np.random.default_rng(11)
    mix = Mix(TOTAL)
    band = Mix(TOTAL)
    k, sn, ht = kick(), snare(rng), hat(rng)

    t, bar = 0.0, 0
    while t < END_IN:
        root, chord = PROG[bar % 4]
        beats = t >= PLAY_IN
        n = int(BAR * SR)
        pad = sum(saw(hz(m), n, 0.006) for m in chord) / 3
        band.add(t, lowpass(pad * env(n, 0.09, 0.3, 0.8, 0.2, BAR * 0.95), 1700), 0.22)
        seq = chord + [chord[0] + 12, chord[2] + 12, chord[1] + 12, chord[0] + 12]
        for i in range(16):
            m = seq[i % len(seq)] + 12
            na = int(BEAT / 4 * 0.9 * SR)
            ar = square(hz(m), na, 0.3) * env(na, 0.002, 0.06, 0.3, 0.03)
            band.add(t + i * BEAT / 4, lowpass(ar, 5200), 0.10 if beats else 0.06)
        if beats:
            for b in range(4):
                bt = t + b * BEAT
                band.add(bt, k, 0.6)
                if b in (1, 3):
                    band.add(bt, sn, 0.3)
                for h in (0, 0.5):
                    band.add(bt + h * BEAT, ht, 0.18 if h else 0.09)
                    nb = int(BEAT * 0.45 * SR)
                    bs = saw(hz(root - 12), nb) + 0.6 * sine(hz(root - 12), nb)
                    band.add(bt + h * BEAT, lowpass(bs * env(nb, 0.003, 0.08, 0.6, 0.03), 950), 0.3)
        t += BAR
        bar += 1

    # エンドカードの瞬間でぴたっと止める
    cut, fade = int(END_IN * SR), int(0.03 * SR)
    band.buf[cut - fade:cut] *= np.linspace(1, 0, fade)
    band.buf[cut:] = 0
    mix.buf += band.buf

    # フックからビートに入るライザー
    n = int(PLAY_IN * SR)
    x = rng.uniform(-1, 1, n)
    mix.add(0, (x - lowpass(x, 2200)) * np.linspace(0, 1, n) ** 2.5, 0.22)

    # 場面の切れ目
    for at in (2.3, WALL_IN):
        mix.add(at - 0.3, whoosh(rng), 0.5)
    mix.add(2.3, pling(79), 0.5)                 # 「44」が出る
    mix.add(3.3, pling(84), 0.45)
    mix.add(4.15, pling(88), 0.5)                # 「ぜんぶONにして、1戦。」
    mix.add(WALL_IN + 2.95, thud(), 1.0)         # 「44種、全部入り」の判

    # 場面の頭でひと押し、決まった瞬間にひと撃ち
    t = PLAY_IN
    for i, c in enumerate(CLIPS):
        mix.add(t, pling(79 + (i % 3) * 4), 0.33)
        hit = t + (c["played"] - c["start"]) / c["pre_speed"] \
            + (c["freeze"] - c["played"])
        mix.add(hit, thud(), 0.85)
        t += c["dur"]

    # エンドカード：クラッシュ＋Cでジャーン
    mix.add(END_IN, crash(rng), 0.3)
    mix.add(END_IN, kick(), 1.0)
    n = int((TOTAL - END_IN) * SR)
    for m in (48, 60, 64, 67, 72, 76):
        tone = saw(hz(m), n, 0.006)
        mix.add(END_IN, lowpass(tone * env(n, 0.01, 0.4, 0.7, 1.2,
                                           (TOTAL - END_IN) * 0.5), 2400), 0.15)

    out = mix.buf[: int(TOTAL * SR)]
    fade = int(0.6 * SR)
    out[-fade:] *= np.linspace(1, 0, fade)
    out = out / max(1e-9, np.abs(out).max()) * 0.85
    pcm = (out * 32767).astype(np.int16)
    with wave.open(out_path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    print("wrote", out_path, "%.1fs" % TOTAL)


if __name__ == "__main__":
    main()
