#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""ボドゲ広場のナンプレ（数独）の解析。

実装 (hub/public/play/sudoku/index.html) の makePuzzle をそのまま写してある。
  * 完成盤を1つ作る（候補をシャッフルしながら前から埋める）
  * マスの順番をシャッフルして、解が1つのままでいられる範囲で消していく
  * 目標のヒント数まで消せなかったらそこで止める（解は必ず1つ）

測るもの
  1. 実際に残ったヒント数（目標に届いたか）
  2. その問題を解くのに必要な手筋の段階
       S1 裸の単数   … 候補が1つしかないマス
       S2 隠れた単数 … その数字が入れる場所が列/行/枠で1つしかない
       S3 線上の候補 … 枠と行/列の交わりで候補を狭める
       S4 裸/隠れた組 … 2〜3マスの組で候補を狭める
       S5 それ以上   … 上の4つでは止まる（総当たりが要る）
  3. 候補の数の分布

使い方:
  python3 solve.py gen <level> <n> <seed>     問題を作って手筋の段階を調べる
  python3 solve.py check                      検算
"""

import json
import os
import random
import sys
from itertools import combinations

N = 81
LEVELS = {'easy': 45, 'normal': 36, 'hard': 30, 'expert': 24}
LEVEL_NAME = {'easy': 'やさしい', 'normal': 'ふつう', 'hard': 'むずかしい', 'expert': '鬼'}

ROW = [i // 9 for i in range(N)]
COL = [i % 9 for i in range(N)]
BOX = [(i // 9 // 3) * 3 + (i % 9) // 3 for i in range(N)]

PEERS = []
for i in range(N):
    s = set()
    for j in range(N):
        if j != i and (ROW[j] == ROW[i] or COL[j] == COL[i] or BOX[j] == BOX[i]):
            s.add(j)
    PEERS.append(frozenset(s))

UNITS = []
for r in range(9):
    UNITS.append([i for i in range(N) if ROW[i] == r])
for c in range(9):
    UNITS.append([i for i in range(N) if COL[i] == c])
for b in range(9):
    UNITS.append([i for i in range(N) if BOX[i] == b])

UNITS_OF = [[u for u in UNITS if i in u] for i in range(N)]

ALL = frozenset(range(1, 10))


def can_put(g, i, n):
    return all(g[j] != n for j in PEERS[i])


def fill(g, rng):
    """空いているマスを埋めていく。実装と同じく、候補をシャッフルして前から。"""
    try:
        i = g.index(0)
    except ValueError:
        return True
    order = list(range(1, 10))
    rng.shuffle(order)
    for n in order:
        if not can_put(g, i, n):
            continue
        g[i] = n
        if fill(g, rng):
            return True
        g[i] = 0
    return False


def count_solutions(g, limit):
    """解の数を数える。limit に届いたら打ち切る。実装と同じ方針。"""
    best, best_cand = -1, None
    for i in range(N):
        if g[i]:
            continue
        cand = [n for n in range(1, 10) if can_put(g, i, n)]
        if not cand:
            return 0
        if best_cand is None or len(cand) < len(best_cand):
            best, best_cand = i, cand
            if len(cand) == 1:
                break
    if best < 0:
        return 1
    total = 0
    for n in best_cand:
        g[best] = n
        total += count_solutions(g, limit - total)
        g[best] = 0
        if total >= limit:
            break
    return total


def make_puzzle(givens, rng):
    """実装の makePuzzle をそのまま写したもの。"""
    sol = [0] * N
    fill(sol, rng)
    puz = sol[:]
    left = N
    order = list(range(N))
    rng.shuffle(order)
    for i in order:
        if left <= givens:
            break
        keep = puz[i]
        puz[i] = 0
        if count_solutions(puz[:], 2) != 1:
            puz[i] = keep
            continue
        left -= 1
    return puz, sol, left


# ── ここから手筋 ──────────────────────────────────────────

def candidates(g):
    """各マスの候補。埋まっているマスは None。"""
    cand = [None] * N
    for i in range(N):
        if g[i]:
            continue
        used = {g[j] for j in PEERS[i] if g[j]}
        cand[i] = ALL - used
    return cand


def naked_single(g, cand):
    """候補が1つしかないマスを埋める。"""
    for i in range(N):
        if cand[i] is not None and len(cand[i]) == 1:
            g[i] = next(iter(cand[i]))
            return True
    return False


def hidden_single(g, cand):
    """その数字が入れる場所が、どこかの列/行/枠で1つしかない。"""
    for u in UNITS:
        for n in range(1, 10):
            spots = [i for i in u if cand[i] is not None and n in cand[i]]
            if len(spots) == 1:
                g[spots[0]] = n
                return True
    return False


def locked_candidates(cand):
    """枠と行/列の交わりで候補を狭める（ポインティング/クレーミング）。"""
    changed = False
    for b in range(9):
        box = [i for i in range(N) if BOX[i] == b]
        for n in range(1, 10):
            spots = [i for i in box if cand[i] is not None and n in cand[i]]
            if not spots:
                continue
            rows = {ROW[i] for i in spots}
            cols = {COL[i] for i in spots}
            if len(rows) == 1:
                r = next(iter(rows))
                for i in range(N):
                    if ROW[i] == r and BOX[i] != b and cand[i] is not None and n in cand[i]:
                        cand[i] = cand[i] - {n}
                        changed = True
            if len(cols) == 1:
                c = next(iter(cols))
                for i in range(N):
                    if COL[i] == c and BOX[i] != b and cand[i] is not None and n in cand[i]:
                        cand[i] = cand[i] - {n}
                        changed = True
    # 行/列のほうから枠を狭める
    for u in UNITS[:18]:
        for n in range(1, 10):
            spots = [i for i in u if cand[i] is not None and n in cand[i]]
            if not spots:
                continue
            boxes = {BOX[i] for i in spots}
            if len(boxes) == 1:
                b = next(iter(boxes))
                for i in range(N):
                    if BOX[i] == b and i not in u and cand[i] is not None and n in cand[i]:
                        cand[i] = cand[i] - {n}
                        changed = True
    return changed


def naked_hidden_subset(cand):
    """2〜3マスの裸の組・隠れた組で候補を狭める。"""
    changed = False
    for u in UNITS:
        open_cells = [i for i in u if cand[i] is not None]
        for k in (2, 3):
            # 裸の組: k マスの候補の和集合がちょうど k 種類
            for combo in combinations(open_cells, k):
                union = set()
                for i in combo:
                    union |= cand[i]
                if len(union) != k:
                    continue
                for i in open_cells:
                    if i in combo:
                        continue
                    if cand[i] & union:
                        cand[i] = cand[i] - union
                        changed = True
            # 隠れた組: k 種類の数字が、ちょうど同じ k マスにしか入らない
            for combo in combinations(range(1, 10), k):
                spots = [i for i in open_cells if cand[i] & set(combo)]
                if len(spots) != k:
                    continue
                if not all(any(n in cand[i] for i in spots) for n in combo):
                    continue
                for i in spots:
                    if cand[i] - set(combo):
                        cand[i] = cand[i] & set(combo)
                        changed = True
    return changed


def grade(puz, sol):
    """必要な手筋の段階を返す（1〜5）。

    1 裸の単数だけ / 2 隠れた単数まで / 3 線上の候補まで /
    4 裸・隠れた組まで / 5 それ以上（上の4つでは止まる）
    """
    for level in (1, 2, 3, 4):
        g = puz[:]
        ok = True
        while 0 in g:
            cand = candidates(g)
            if any(len(c) == 0 for c in cand if c is not None):
                ok = False
                break
            moved = naked_single(g, cand)
            if not moved and level >= 2:
                moved = hidden_single(g, cand)
            if not moved and level >= 3:
                # 候補を狭めてから、もう一度単数を探す
                if locked_candidates(cand):
                    moved = naked_single(g, cand) or hidden_single(g, cand)
            if not moved and level >= 4:
                if naked_hidden_subset(cand):
                    moved = naked_single(g, cand) or hidden_single(g, cand)
                    if not moved and locked_candidates(cand):
                        moved = naked_single(g, cand) or hidden_single(g, cand)
            if not moved:
                ok = False
                break
        if ok:
            assert g == sol, '解けたはずなのに答えと違う'
            return level
    return 5


def cand_stats(puz):
    cand = candidates(puz)
    ns = [len(c) for c in cand if c is not None]
    return sum(ns) / len(ns), min(ns), max(ns)


def gen(level, n, seed):
    rng = random.Random(seed)
    givens = LEVELS[level]
    left_list = []
    grades = {1: 0, 2: 0, 3: 0, 4: 0, 5: 0}
    hit = 0
    cand_avg = 0.0
    for t in range(n):
        puz, sol, left = make_puzzle(givens, rng)
        assert count_solutions(puz[:], 2) == 1, '解が1つでない問題ができた'
        assert all(puz[i] == 0 or puz[i] == sol[i] for i in range(N))
        assert sum(1 for v in puz if v) == left
        left_list.append(left)
        if left <= givens:
            hit += 1
        grades[grade(puz, sol)] += 1
        a, _, _ = cand_stats(puz)
        cand_avg += a
        if (t + 1) % 20 == 0:
            print('  %d/%d' % (t + 1, n), flush=True)

    res = {
        'level': level,
        'target': givens,
        'n': n,
        'seed': seed,
        'left_mean': sum(left_list) / n,
        'left_min': min(left_list),
        'left_max': max(left_list),
        'target_hit': hit / n,
        'grades': {str(k): v / n for k, v in grades.items()},
        'cand_mean': cand_avg / n,
        'left_hist': {str(v): left_list.count(v) for v in sorted(set(left_list))},
    }
    print()
    print('■ %s（目標ヒント %d個）%d問' % (LEVEL_NAME[level], givens, n))
    print('  実際に残ったヒント: 平均 %.2f個（最小 %d / 最大 %d）'
          % (res['left_mean'], res['left_min'], res['left_max']))
    print('  目標まで消せた割合: %.1f%%' % (100 * res['target_hit']))
    print('  空きマスの候補の数: 平均 %.2f個' % res['cand_mean'])
    print('  必要な手筋:')
    names = {1: '裸の単数だけ', 2: '隠れた単数まで', 3: '線上の候補まで',
             4: '裸・隠れた組まで', 5: 'それ以上（4つでは止まる）'}
    for k in range(1, 6):
        print('    %s: %.1f%%' % (names[k], 100 * grades[k] / n))
    print('  残ったヒント数の内訳:', res['left_hist'])

    out = os.path.join(os.path.dirname(os.path.abspath(__file__)),
                       'results_%s.json' % level)
    with open(out, 'w') as f:
        json.dump(res, f, ensure_ascii=False, indent=1)
    print('  ->', out)


def check():
    """検算。"""
    rng = random.Random(1)
    print('[1] 完成盤が規則を満たすか')
    for _ in range(50):
        g = [0] * N
        fill(g, rng)
        for u in UNITS:
            assert sorted(g[i] for i in u) == list(range(1, 10))
    print('    OK（50盤）')

    print('[2] 解が1つだけの問題から、同じ答えが出るか')
    for _ in range(20):
        puz, sol, _ = make_puzzle(36, rng)
        assert count_solutions(puz[:], 2) == 1
        g = puz[:]
        assert fill(g, rng)
        assert g == sol
    print('    OK（20問）')

    print('[3] 目標に届かなかった問題は、本当に1つも消せないか')
    #   消す向きは一方通行（他を消しても、消せなかったマスは消せないまま）なので、
    #   目標に届かずに止まった問題は「これ以上1つも消せない」はず。
    #   逆に目標に届いて止まった問題は、まだ消せるマスが残っていてよい。
    tested = 0
    for _ in range(12):
        puz, sol, left = make_puzzle(24, rng)
        if left > 24:
            spots = [i for i in range(N) if puz[i]]
            more = 0
            for i in spots:
                t = puz[:]
                t[i] = 0
                if count_solutions(t, 2) == 1:
                    more += 1
            assert more == 0, 'まだ消せるのに止まっている: %d個' % more
            tested += 1
    print('    OK（目標に届かずに止まった %d問、どれも1つも消せない）' % tested)

    print('[4] 既知の値との照合')
    print('    17ヒントより少ない問題は存在しない（McGuire, Tugemann, Civario 2012）')
    print('    完成盤の総数 6,670,903,752,021,072,936,960（Felgenhauer & Jarvis 2005）')
    print('    どちらもこちらでは計算していない。他の方の結果。')


if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else 'check'
    if cmd == 'gen':
        gen(sys.argv[2], int(sys.argv[3]), int(sys.argv[4]) if len(sys.argv) > 4 else 1)
    else:
        check()
