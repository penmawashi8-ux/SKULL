"""打ちかたどうしを、確率を厳密に足し合わせて対戦させる。"""
from solve import *

class Opt:
    """最善手。値が同じ手が並んだら、組を取る→7を取る→新しい札→先に見た札→パス の順で選ぶ。"""
    def __init__(self, goal, thief, must=False): self.g = Game(goal, thief, must); self.c = {}
    def first(self, st):
        if st not in self.c:
            o = self.g.options(st); v = self.g.V(st); best = max(o.values())
            self.c[st] = 'pass' if v > best else next(m for m in o if o[m] == best)
        return self.c[st]
    def second(self, st, c):
        r = self.g.second(st, c); b = max(r.values())
        return next(m for m in ('take', NEW, IDLE) if r.get(m) == b)

class Simple:
    """見えている組は必ず取り、1枚目は新しい札。相方を知らなければ、2枚目は mode の札。
    late7: 7の組が見えても、相手が組を持つまで（late7=1）／ほかに取れる組がある間は（2）待つ"""
    def __init__(self, mode, late7=0): self.mode, self.late7 = mode, late7
    def ok7(self, st):
        return not self.late7 or st[5] > 0
    def first(self, st):
        j, k, p, s, a, b = st
        if p: return '組を取る'
        if s == 2 and (self.ok7(st) or not Game.unknown(st)): return '7を取る'
        return '新しい札から'
    def second(self, st, c):
        j, k, p, s, a, b = st
        if c == 'p' or (c == 's' and s == 2 and self.ok7(st)): return 'take'
        known = k + p + (1 if s > 0 else 0)
        if self.mode == IDLE and known >= 2 or not Game.unknown(st): return IDLE if known >= 2 else 'take'
        return NEW

def match(P, Q, n, thief, seen=None):
    """P が先手。(P勝ち, 引き分け, Q勝ち, P-Q の組数の差の平均) を返す。seen に局面の通過確率をためる。"""
    g = Game('win', thief); memo = {}
    def add(x, q, y): return [m + q * w for m, w in zip(x, y)]
    def go(st, who, passed=False):
        key = (st, who, passed)
        if key in memo: return memo[key]
        a, b = st[4:]
        def end():
            d = (a - b) * (1 if who == 0 else -1); return [F(d > 0), F(d == 0), F(d < 0), F(d)]
        if sum(st[:3]) == 0 and st[3] == -1: r = end()
        else:
            pl = (P, Q)[who]; m = pl.first(st)
            if m == 'pass':
                r = end() if passed else go(g.flip(st), 1 - who, True)
            elif m == '組を取る': r = go(g.take(st, False), who)
            elif m == '7を取る': r = go(g.take(st, True), who)
            else:
                def sec(t, c, force=None):
                    x = force or pl.second(t, c)
                    if x == 'take': return go(g.take(t, c == 's'), who)
                    if x == IDLE: return go(g.flip(t), 1 - who)
                    u = g.unknown(t); o = [F(0)] * 4
                    for q, w, c2 in g.draws(t):
                        if c == 'k' and c2 == 'p':
                            o = add(o, F(1, u), go(g.take(w, False), who)); q -= F(1, u)
                            if q: o = add(o, q, go(g.flip(w), 1 - who))
                        elif c == 's' and t[3] == 1 and c2 == 's': o = add(o, q, go(g.take(w, True), who))
                        else: o = add(o, q, go(g.flip(w), 1 - who))
                    return o
                if m == '新しい札から':
                    r = [F(0)] * 4
                    for q, t, c in g.draws(st): r = add(r, q, sec(t, c))
                else: r = sec(st, m[-2], NEW)
        memo[key] = r; return r
    return go(start(n, thief), 0)

class Parity(Simple):
    """覚えやすい決まりだけ。1枚目を開ける前に（残りの組数＋1枚だけ場所を知っている札の数）を数え、
    偶数なら2枚目は知っている札、奇数なら新しい札。パスは rest=True のときだけ論文の条件で使う。"""
    def __init__(self, rest=False): self.rest, self.late7 = rest, 0
    @staticmethod
    def nk(st):
        j, k, p, s = st[:4]; return j + k + p + (s >= 0), k + (s == 1)
    def first(self, st):
        m = Simple.first(self, st); n, k = self.nk(st)
        if self.rest and m == '新しい札から' and k >= 2 and (n + k) % 2 and 3 * k >= 2 * (n + 1): return 'pass'
        return m
    def second(self, st, c):
        n, k = self.nk(st)
        # いま表の札が増やした1枚を引いて、めくる前の数に戻す
        self.mode = IDLE if (n + k - 1) % 2 == 0 else NEW
        return Simple.second(self, st, c)
