#!/usr/bin/env python3
"""神経衰弱（2人・おたがい全部覚えている）を最後まで解く。泥棒セブンつき。

状態  (j, k, p, s, a, b)
  j … 7以外で、1枚も見えていない数字の数
  k … 7以外で、1枚だけ場所が分かっている数字の数
  p … 7以外で、2枚とも場所が分かっている数字の数
  s … 7の見えている枚数（0,1,2）。取られたら -1。特別な札なしで解くときも -1
  a, b … 手番の人と相手の取った組の数
手番の人は、1枚目も2枚目も「新しい札」「分かっている札」のどちらでも選べる。
分かっている組を取らずにおくことも許す（論文では、すぐ取ると仮定している）。

何も新しく分からない手（パス）では、手番だけが移って同じ局面に戻る。
おたがいにパスし続けるときは、そこで終わりにして今の組数で決める。
この扱いは Zwick & Paterson, The Memory Game (1991) に合わせた。
"""
import sys
from fractions import Fraction as F
from functools import lru_cache
sys.setrecursionlimit(100000)

NEW, IDLE = 'new', 'idle'

class Game:
    """goal: 'gain'=組数の差, 'win'=勝ち+1/引き分け0/負け-1。thief: 7を取ると1組奪う。
    must: True なら、分かっている組は必ずすぐ取る。only: 使ってよい2枚目の選びかた（None=全部）"""
    def __init__(self, goal='win', thief=True, must=False, nopass=False):
        self.goal, self.thief, self.must, self.nopass = goal, thief, must, nopass
        self.V = lru_cache(None)(self._V)
        self.nonpass = lru_cache(None)(self._nonpass)

    def f(self, d):
        return F(d) if self.goal == 'gain' else F((d > 0) - (d < 0))

    # ---- 札の種類: 'k'=1枚見えている数字 'p'=組が見えている数字 7は 's'
    def take(self, st, seven):
        """手番の人がその組を取ったあとの局面（手番はそのまま）。p か s==2 から取る。"""
        j, k, p, s, a, b = st
        if seven:
            a += 1
            if self.thief and b > 0: a, b = a + 1, b - 1
            return (j, k, p, -1, a, b)
        return (j, k, p - 1, s, a + 1, b)

    @staticmethod
    def flip(st): return st[:4] + (st[5], st[4])

    @staticmethod
    def unknown(st):
        j, k, p, s = st[:4]
        return 2 * j + k + (2 - s if s >= 0 else 0)

    def draws(self, st):
        """新しい札を1枚めくった結果: (確率, 局面, その札の種類)。種類は 'k','p','s'。"""
        j, k, p, s, a, b = st; u = self.unknown(st); o = []
        if j: o.append((F(2 * j, u), (j - 1, k + 1, p, s, a, b), 'k'))
        if k: o.append((F(k, u), (j, k - 1, p + 1, s, a, b), 'p'))
        if s in (0, 1): o.append((F(2 - s, u), (j, k, p, s + 1, a, b), 's'))
        return o

    def second(self, st, c, idle=True):
        """1枚目（種類c）が表になっている。2枚目の選びかたごとの値。"""
        j, k, p, s, a, b = st; res = {}
        if c == 'p' or (c == 's' and s == 2):
            res['take'] = self.V(self.take(st, c == 's'))
        known = k + p + (1 if s > 0 else 0)
        if idle and known >= 2: res[IDLE] = -self.V(self.flip(st))       # ほかの分かっている札
        u = self.unknown(st)
        if u:
            v = F(0)
            for q, t, c2 in self.draws(st):
                # 1枚目の相方を引く確率を分ける
                if c == 'k' and c2 == 'p':
                    hit = F(1, u)
                    v += hit * self.V(self.take(t, False)) + (q - hit) * -self.V(self.flip(t))
                elif c == 's' and s == 1 and c2 == 's':
                    v += q * self.V(self.take(t, True))
                else:
                    v += q * -self.V(self.flip(t))
            res[NEW] = v
        return res

    def options(self, st):
        """1枚目の選びかたごとの値。パスは入れない。"""
        j, k, p, s, a, b = st; o = {}
        if p: o['組を取る'] = self.V(self.take(st, False))
        if s == 2: o['7を取る'] = self.V(self.take(st, True))
        if self.must and o: return o
        u = self.unknown(st)
        if u:
            one = two = best = F(0)
            for q, t, c in self.draws(st):
                r = self.second(t, c)
                if self.must and 'take' in r: r = {'take': r['take']}
                best += q * max(r.values())
                g = r.get('take')
                pick = lambda x: max(g, r[x]) if g is not None and x in r else (g if g is not None else r.get(x))
                x1, x2 = pick(IDLE), pick(NEW)
                one = None if one is None or x1 is None else one + q * x1
                two = None if two is None or x2 is None else two + q * x2
            o['新しい札から'] = best
            self.split = (one, two)
            for c, n in (('k', k), ('p', p), ('s', 1 if s > 0 else 0)):
                if n:
                    r = self.second(st, c, False)
                    if NEW in r: o['先に見た札、次に新しい札（%s）' % c] = r[NEW]
        return o

    def canpass(self, st):
        j, k, p, s = st[:4]
        return not self.nopass and k + p + (1 if s > 0 else 0) >= 2 and not (self.must and (p or s == 2))

    def _nonpass(self, st):
        o = self.options(st)
        return max(o.values()) if o else None

    def _V(self, st):
        a, b = st[4:]
        if sum(st[:3]) == 0 and st[3] == -1: return self.f(a - b)
        x = self.nonpass(st)
        if not self.canpass(st): return x
        y = self.nonpass(self.flip(st))
        if x + y >= 0: return x
        # どちらも自分から動くと損。今の点で止めた値を、動いて良くできる人がいれば直す
        return max(x, min(-y, self.f(a - b)))

    def passes(self, st): return self.canpass(st) and self.V(st) > self.nonpass(st)

    def moves(self, st):
        """k枚分かっている局面での3つの手の値（組が見えていないとき）。"""
        self.options(st); one, two = self.split
        return one, two, self.passes(st)

def start(n, thief): return (n - 1, 0, 0, 0, 0, 0) if thief else (n, 0, 0, -1, 0, 0)
