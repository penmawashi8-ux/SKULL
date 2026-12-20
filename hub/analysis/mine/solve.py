"""マインスイーパ（/play/mine/）が運に頼らず解けるかを数える。

ゲーム側のルールに合わせてある（public/play/mine/index.html）:
  9×9 地雷10 / 12×12 地雷25 / 14×18 地雷50
  「はじめの1手は必ず安全」を入れると、最初に押したマスとその周り8マスには
  地雷を置かない（初期設定は入り）。地雷の総数は画面に出ている。

やっていること:
  盤を作って1手目を開き、そのあとは
    1. いま見えている数字から、地雷だと確定するマス・安全だと確定するマスを
       すべて求める（フロンティアを連結成分に分け、成分ごとに全パターンを
       数え上げ、地雷の総数の条件も合わせて重みづけする）
    2. 確定するマスがあれば全部開く／旗を立てる。1に戻る
    3. 1つも確定しなければ、そこは「勘に頼るしかない場面」。
       いちばん地雷である確率が低いマスを選んで開く
  これを終わりまで繰り返し、勘が何回必要だったか、勘なしで解けた盤が
  どれくらいあるかを数える。
"""

import os
import json
import random
import sys
from math import comb
from collections import defaultdict

LEVELS = {
    'easy':   (9, 9, 10, '9×9 地雷10'),
    'normal': (12, 12, 25, '12×12 地雷25'),
    'hard':   (14, 18, 50, '14×18 地雷50'),
}


class Board:
    def __init__(self, w, h, mines, first, rng, safe_first=True):
        self.w, self.h, self.mines = w, h, mines
        self.n = w * h
        ban = {first}
        if safe_first:
            ban |= set(self.around(first))
        pool = [i for i in range(self.n) if i not in ban]
        rng.shuffle(pool)
        self.mine = [False] * self.n
        for i in pool[:mines]:
            self.mine[i] = True
        self.num = [0] * self.n
        for i in range(self.n):
            if not self.mine[i]:
                self.num[i] = sum(1 for j in self.around(i) if self.mine[j])
        self.open = [False] * self.n

    def around(self, i):
        x, y = i % self.w, i // self.w
        out = []
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                if dx == 0 and dy == 0:
                    continue
                nx, ny = x + dx, y + dy
                if 0 <= nx < self.w and 0 <= ny < self.h:
                    out.append(ny * self.w + nx)
        return out

    def reveal(self, i):
        """0なら周りも芋づるで開く。地雷を踏んだら False。"""
        if self.mine[i]:
            self.open[i] = True
            return False
        stack = [i]
        while stack:
            k = stack.pop()
            if self.open[k]:
                continue
            self.open[k] = True
            if self.num[k] == 0:
                for j in self.around(k):
                    if not self.open[j] and not self.mine[j]:
                        stack.append(j)
        return True

    def cleared(self):
        return all(self.open[i] or self.mine[i] for i in range(self.n))


def analyse(b, flagged):
    """いまの情報から、各未開マスが地雷である確率を求める。

    返り値: (prob, total) prob は {マス番号: 確率}。
    確定しているものは 0.0 または 1.0 になる。
    """
    unknown = [i for i in range(b.n) if not b.open[i] and i not in flagged]
    if not unknown:
        return {}, 0
    uset = set(unknown)
    # 制約: 開いている数字マスごとに（周りの未開マス, 残りの地雷数）
    cons = []
    for i in range(b.n):
        if not b.open[i]:
            continue
        nb = [j for j in b.around(i) if j in uset]
        k = b.num[i] - sum(1 for j in b.around(i) if j in flagged)
        if nb:
            cons.append((frozenset(nb), k))
        elif k != 0:
            return None, 0        # 矛盾（起きないはず）
    remaining = b.mines - len(flagged)

    # 制約にかかっているマスだけを連結成分に分ける
    inc = set()
    for s, _ in cons:
        inc |= s
    outside = [i for i in unknown if i not in inc]

    adj = defaultdict(set)
    for ci, (s, _) in enumerate(cons):
        for cell in s:
            adj[cell].add(ci)
    comp_cells, comp_cons, seen_c = [], [], set()
    for cell in inc:
        if cell in seen_c:
            continue
        cells, consi, stack = set(), set(), [cell]
        while stack:
            c = stack.pop()
            if c in seen_c:
                continue
            seen_c.add(c)
            cells.add(c)
            for ci in adj[c]:
                consi.add(ci)
                for d in cons[ci][0]:
                    if d not in seen_c:
                        stack.append(d)
        comp_cells.append(sorted(cells))
        comp_cons.append(sorted(consi))

    # 成分ごとに「使った地雷の数 → (パターン数, 各マスが地雷だったパターン数)」
    comp_tab = []
    for cells, consi in zip(comp_cells, comp_cons):
        idx = {c: k for k, c in enumerate(cells)}
        local = [([idx[c] for c in cons[ci][0]], cons[ci][1]) for ci in consi]
        tab = defaultdict(lambda: [0, [0] * len(cells)])
        assign = [None] * len(cells)

        def ok(pos):
            for cel, k in local:
                lo = hi = 0
                for c in cel:
                    if assign[c] is None:
                        hi += 1
                    elif assign[c]:
                        lo += 1
                        hi += 1
                if k < lo or k > hi:
                    return False
            return True

        def rec(pos, used):
            if used > remaining:
                return
            if pos == len(cells):
                e = tab[used]
                e[0] += 1
                for k in range(len(cells)):
                    if assign[k]:
                        e[1][k] += 1
                return
            for v in (False, True):
                assign[pos] = v
                if ok(pos):
                    rec(pos + 1, used + (1 if v else 0))
            assign[pos] = None

        rec(0, 0)
        if not tab:
            return None, 0
        comp_tab.append(dict(tab))

    # 成分をまたいで「合計いくつ地雷を使ったか」で畳み込む
    dp = {0: 1}
    for tab in comp_tab:
        nd = defaultdict(int)
        for u, w in dp.items():
            for k, (cnt, _) in tab.items():
                if u + k <= remaining:
                    nd[u + k] += w * cnt
        dp = dict(nd)
    nout = len(outside)
    total = 0
    weight = {}
    for u, w in dp.items():
        rest = remaining - u
        if 0 <= rest <= nout:
            weight[u] = w * comb(nout, rest)
            total += weight[u]
    if total == 0:
        return None, 0

    prob = {}
    # 成分の各マス
    for ti, (tab, cells) in enumerate(zip(comp_tab, comp_cells)):
        # この成分を除いた畳み込み
        others = {0: 1}
        for tj, t2 in enumerate(comp_tab):
            if tj == ti:
                continue
            nd = defaultdict(int)
            for u, w in others.items():
                for k, (cnt, _) in t2.items():
                    if u + k <= remaining:
                        nd[u + k] += w * cnt
            others = dict(nd)
        num = [0] * len(cells)
        for k, (cnt, mcnt) in tab.items():
            for u, w in others.items():
                rest = remaining - u - k
                if 0 <= rest <= nout:
                    f = w * comb(nout, rest)
                    for ci in range(len(cells)):
                        num[ci] += mcnt[ci] * f
        for ci, c in enumerate(cells):
            prob[c] = num[ci] / total
    # 制約にかかっていないマス
    if nout:
        exp_out = 0
        for u, w in weight.items():
            exp_out += w * (remaining - u)
        p = exp_out / total / nout
        for c in outside:
            prob[c] = p
    return prob, total


def play(level, rng, safe_first=True, guess_policy='best'):
    w, h, mines, _ = LEVELS[level]
    first = rng.randrange(w * h)
    b = Board(w, h, mines, first, rng, safe_first)
    b.reveal(first)
    flagged = set()
    guesses = 0
    died = False
    while not b.cleared():
        prob, _ = analyse(b, flagged)
        if prob is None:
            return None
        safe = [c for c, p in prob.items() if p < 1e-12]
        sure = [c for c, p in prob.items() if p > 1 - 1e-12]
        if sure:
            for c in sure:
                assert b.mine[c], '地雷と判定したマスに地雷が無かった（解析の誤り）'
            flagged |= set(sure)
        if safe:
            for c in safe:
                if not b.open[c]:
                    assert not b.mine[c], '安全と判定したマスに地雷があった（解析の誤り）'
                    b.reveal(c)
            continue
        if not sure:
            # 確定するマスが1つも無い＝勘に頼る場面
            guesses += 1
            c = min(prob, key=lambda k: prob[k])
            if not b.reveal(c):
                died = True
                break
    return {'guesses': guesses, 'died': died, 'cleared': b.cleared()}


if __name__ == '__main__':
    level = sys.argv[1] if len(sys.argv) > 1 else 'easy'
    games = int(sys.argv[2]) if len(sys.argv) > 2 else 500
    seed = int(sys.argv[3]) if len(sys.argv) > 3 else 1
    safe_first = (sys.argv[4] != '0') if len(sys.argv) > 4 else True
    rng = random.Random(seed)
    w, h, m, name = LEVELS[level]
    res = []
    for i in range(games):
        r = play(level, rng, safe_first)
        if r:
            res.append(r)
    ng = sum(1 for r in res if r['guesses'] == 0)
    cl = sum(1 for r in res if r['cleared'])
    gs = sum(r['guesses'] for r in res)
    print(f'=== {name}  はじめの1手が安全={safe_first}  {len(res)}局')
    print(f'    地雷の密度            {m / (w * h) * 100:.1f}%')
    print(f'    勘が1度も要らなかった  {ng / len(res) * 100:.1f}%')
    print(f'    最後までクリアできた   {cl / len(res) * 100:.1f}%（最善に勘を使った場合）')
    print(f'    1局あたりの勘の回数    {gs / len(res):.2f} 回')
    hist = defaultdict(int)
    for r in res:
        hist[min(r['guesses'], 8)] += 1
    for k in sorted(hist):
        print(f'      勘 {k}{"回以上" if k == 8 else "回"}: {hist[k] / len(res) * 100:5.1f}%')
    out = {'level': level, 'n': len(res), 'noguess': ng / len(res), 'clear': cl / len(res),
           'guesses': gs / len(res), 'hist': {str(k): v / len(res) for k, v in hist.items()}}
    path = os.path.join(os.path.dirname(__file__), f'results_{level}{"" if safe_first else "_nosafe"}.json')
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
