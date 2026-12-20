"""ヤッツィー（/play/yacht/）を最適に遊んだときの期待点を厳密に計算する。

ゲーム側のルールに合わせてある（public/play/yacht/index.html の CATS）:
  上段  1の目〜6の目 … その目の合計
  下段  3つぞろい / 4つぞろい … 同じ目が3個以上/4個以上あれば5個の合計
        フルハウス 25点（3個+2個、5個そろいも可）
        小さい並び 30点（4つ連続）/ 大きい並び 40点（5つ連続）
        ヤッツィー 50点（5個そろい）/ チャンス … 5個の合計
  上段ボーナス  上段の合計が63点以上で +35点
  ヤッツィー加点  すでにヤッツィー欄で50点を取ったあと、もう一度5個そろいを
                 出すと +100点（どの欄に書いても付く。欄の強制は無い）
  振り直せる回数  2回 / 3回（初期設定）/ 4回

計算の方法:
  状態を（埋めた欄の組 13bit, 上段の合計を63で打ち切ったもの, ヤッツィー加点の権利）
  とし、埋めた欄が多いほうから順に期待値を決めていく（動的計画法）。
  1手番の中は、出目252通り × 残す組み合わせ462通りの遷移を行列で持ち、
  振り直しの回数だけ最大化を繰り返す。近似は使っていない。
"""

import os
import json
import sys
from itertools import combinations_with_replacement, combinations
from math import factorial

import numpy as np

# ---------------------------------------------------------------- 出目と確率

DICE = [tuple(d) for d in combinations_with_replacement(range(1, 7), 5)]
DI = {d: i for i, d in enumerate(DICE)}
ND = len(DICE)                      # 252


def multiset_prob(d):
    c = [0] * 7
    for v in d:
        c[v] += 1
    ways = factorial(5)
    for n in c:
        ways //= factorial(n)
    return ways / 6 ** 5


P0 = np.array([multiset_prob(d) for d in DICE])     # 5個を振ったときの分布

# 残す組（0〜5個の多重集合）
KEEPS = []
for n in range(6):
    KEEPS += [tuple(k) for k in combinations_with_replacement(range(1, 7), n)]
KI = {k: i for i, k in enumerate(KEEPS)}
NK = len(KEEPS)                     # 462


def build_T():
    """T[k, j] = 残す組 k から、振り直し後に出目 j になる確率。"""
    T = np.zeros((NK, ND))
    for ki, k in enumerate(KEEPS):
        m = 5 - len(k)
        if m == 0:
            T[ki, DI[tuple(sorted(k))]] = 1.0
            continue
        for add in combinations_with_replacement(range(1, 7), m):
            c = [0] * 7
            for v in add:
                c[v] += 1
            ways = factorial(m)
            for n in c:
                ways //= factorial(n)
            T[ki, DI[tuple(sorted(k + add))]] += ways / 6 ** m
    return T


def build_sub():
    """SUB[j] = 出目 j から残せる組の番号（重複を除き、32個に詰める）。"""
    out = np.zeros((ND, 32), dtype=np.int32)
    for j, d in enumerate(DICE):
        s = set()
        for n in range(6):
            for c in combinations(range(5), n):
                s.add(tuple(sorted(d[i] for i in c)))
        lst = sorted(KI[k] for k in s)
        out[j, :len(lst)] = lst
        out[j, len(lst):] = lst[-1]     # 余りは同じものを入れておく（最大値は変わらない）
    return out


# ---------------------------------------------------------------- 役の点数

def counts(d):
    c = [0] * 7
    for v in d:
        c[v] += 1
    return c


def has_run(d, n):
    u = sorted(set(d))
    run = best = 1
    for i in range(1, len(u)):
        run = run + 1 if u[i] == u[i - 1] + 1 else 1
        best = max(best, run)
    return best >= n


CAT_NAMES = ['1の目', '2の目', '3の目', '4の目', '5の目', '6の目',
             '3つぞろい', '4つぞろい', 'フルハウス', '小さい並び', '大きい並び',
             'ヤッツィー', 'チャンス']
NC = 13
YZ = 11


def score(cat, d):
    c = counts(d)
    s = sum(d)
    if cat < 6:
        return c[cat + 1] * (cat + 1)
    if cat == 6:
        return s if any(n >= 3 for n in c) else 0
    if cat == 7:
        return s if any(n >= 4 for n in c) else 0
    if cat == 8:
        three = any(n == 3 for n in c)
        two = any(n == 2 for n in c)
        five = any(n == 5 for n in c)
        return 25 if (three and two) or five else 0
    if cat == 9:
        return 30 if has_run(d, 4) else 0
    if cat == 10:
        return 40 if has_run(d, 5) else 0
    if cat == 11:
        return 50 if any(n == 5 for n in c) else 0
    return s


SCORE = np.array([[score(c, d) for d in DICE] for c in range(NC)], dtype=np.float64)
IS_YAH = np.array([1 if any(n == 5 for n in counts(d)) else 0 for d in DICE], dtype=bool)

# 状態の並び: s = up * 2 + yz   （up は 0..63 で打ち切り）
NUP = 64
NS = NUP * 2


def build_index():
    """IDX[c][s, j] = 欄 c に出目 j を書いたあとの状態番号。"""
    idx = np.zeros((NC, NS, ND), dtype=np.int32)
    for c in range(NC):
        for s in range(NS):
            up, yz = divmod(s, 2)
            for j in range(ND):
                add = int(SCORE[c, j]) if c < 6 else 0
                nup = min(63, up + add)
                nyz = yz
                if c == YZ and SCORE[c, j] == 50:
                    nyz = 1
                idx[c, s, j] = nup * 2 + nyz
    return idx


# ---------------------------------------------------------------- 本体

def solve(rolls=3, bonus=True, again=True, verbose=True):
    T = build_T().T.copy()              # (ND, NK) にして E3 @ T を使う
    SUB = build_sub()
    IDX = build_index()
    rerolls = rolls - 1                 # 最初の1回は必ず振るので、残すのはこの回数

    V = np.zeros((1 << NC, NS))
    # 終端：全部埋まった
    ups = np.repeat(np.arange(NUP), 2)
    V[(1 << NC) - 1] = np.where(ups >= 63, 35.0, 0.0) if bonus else 0.0

    yah_bonus = np.zeros((NS, ND))
    if again:
        yz_flag = np.tile(np.array([0, 1]), NUP).astype(bool)
        yah_bonus[np.ix_(yz_flag, IS_YAH)] = 100.0

    masks = sorted(range(1 << NC), key=lambda m: -bin(m).count('1'))
    for n, mask in enumerate(masks):
        if mask == (1 << NC) - 1:
            continue
        free = [c for c in range(NC) if not (mask >> c) & 1]
        # 3回目（最後）の出目ごとの最善値
        E = None
        for c in free:
            a = SCORE[c][None, :] + yah_bonus + V[mask | (1 << c)][IDX[c]]
            E = a if E is None else np.maximum(E, a)
        # 振り直しのぶんだけ、残す組を選んで最大化
        for _ in range(rerolls):
            K = E @ T                      # (NS, NK) 残す組ごとの期待値
            E = K[:, SUB].max(axis=2)      # (NS, ND)
        V[mask] = E @ P0
        if verbose and n % 1024 == 0:
            print(f'  ... {n}/{1 << NC}', file=sys.stderr, flush=True)
    return V


def policy_simulate(V, n_games, rolls=3, bonus=True, again=True, seed=1):
    """求めた期待値どおりに打って、実際の得点の分布を見る。"""
    T = build_T().T.copy()
    SUB = build_sub()
    IDX = build_index()
    rng = np.random.default_rng(seed)
    yah_bonus = np.zeros((NS, ND))
    if again:
        yz_flag = np.tile(np.array([0, 1]), NUP).astype(bool)
        yah_bonus[np.ix_(yz_flag, IS_YAH)] = 100.0

    totals, up_bonus_hit, yah_hit, yah_extra = [], 0, 0, 0
    for _ in range(n_games):
        mask, up, yz, score_sum = 0, 0, 0, 0
        got_yah = False
        for _turn in range(NC):
            free = [c for c in range(NC) if not (mask >> c) & 1]
            s = min(63, up) * 2 + yz
            # 最後の出目に対する値
            E3 = None
            for c in free:
                a = SCORE[c] + yah_bonus[s] + V[mask | (1 << c)][IDX[c, s]]
                E3 = a if E3 is None else np.maximum(E3, a)
            # 段階ごとの値を作っておく
            stages = [E3]
            for _ in range(rolls - 1):
                K = stages[-1] @ T
                stages.append(K[SUB].max(axis=1))
            d = tuple(sorted(rng.integers(1, 7, 5)))
            for r in range(rolls - 1):
                nxt = stages[rolls - 2 - r]        # 振り直し後に使う値
                K = nxt @ T
                subs = SUB[DI[d]]
                best_k = subs[int(np.argmax(K[subs]))]
                keep = KEEPS[best_k]
                m = 5 - len(keep)
                if m == 0:
                    break
                d = tuple(sorted(list(keep) + list(rng.integers(1, 7, m))))
            j = DI[d]
            best_c, best_v = None, -1e9
            for c in free:
                v = SCORE[c, j] + yah_bonus[s, j] + V[mask | (1 << c)][IDX[c, s, j]]
                if v > best_v:
                    best_v, best_c = v, c
            gain = SCORE[best_c, j] + (100 if (again and yz and IS_YAH[j]) else 0)
            if again and yz and IS_YAH[j]:
                yah_extra += 1
            score_sum += gain
            if best_c < 6:
                up += int(SCORE[best_c, j])
            if best_c == YZ and SCORE[best_c, j] == 50:
                yz = 1
                got_yah = True
            mask |= 1 << best_c
        if bonus and up >= 63:
            score_sum += 35
            up_bonus_hit += 1
        if got_yah:
            yah_hit += 1
        totals.append(score_sum)
    return np.array(totals), up_bonus_hit, yah_hit, yah_extra


if __name__ == '__main__':
    out = {}
    for rolls in (3, 2, 4):
        print(f'=== 振り直せる回数 {rolls}回', flush=True)
        V = solve(rolls=rolls, verbose=(rolls == 3))
        ev = V[0][0]
        print(f'    最適に遊んだときの期待点: {ev:.3f} 点', flush=True)
        out[f'rolls{rolls}'] = {'ev': ev}
        if rolls == 3:
            np.save(os.path.join(os.path.dirname(__file__), 'V3.npy'), V)
            # ボーナス・加点を切ったときの期待点
            for bo, ag, name in ((False, True, 'ボーナス無し'), (True, False, 'ヤッツィー加点無し'),
                                 (False, False, 'どちらも無し')):
                V2 = solve(rolls=3, bonus=bo, again=ag, verbose=False)
                print(f'    {name}: {V2[0][0]:.3f} 点', flush=True)
                out[name] = V2[0][0]
    with open(os.path.join(os.path.dirname(__file__), 'results.json'), 'w',
              encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    print('results.json に書き出しました')
