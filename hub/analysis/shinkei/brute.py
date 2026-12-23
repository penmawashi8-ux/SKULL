"""solve.py と考えかたを共有しない検算。
札の並びを全部持ち、「どの位置に何が見えているか」だけで木を開く。数字の種類や確率の式は使わない。
同じ見えかたの並びをまとめて数え、パスの往復は、手数の上限までさかのぼって値が落ちつくのを待つ。"""
import sys
from functools import lru_cache
from fractions import Fraction as F
from itertools import permutations
from solve import Game, start
sys.setrecursionlimit(100000)

def brute(n, thief, goal, rounds, a0, b0):
    cards = sorted(list(range(n)) * 2)             # 0 が 7 の役
    deals = sorted(set(permutations(cards)))
    f = (lambda d: F(d)) if goal == 'gain' else (lambda d: F((d > 0) - (d < 0)))
    @lru_cache(None)
    def poss(kn): return tuple(d for d in deals if all(v < 0 or d[i] == v for i, v in enumerate(kn)))
    # gone: 取られた位置。kn: 見えたことのある位置の数字（-1=まだ）
    @lru_cache(None)
    def val(kn, gone, a, b, t):
        """t … 続けて許すパスの残り回数。0なら今の点で終わり"""
        live = [i for i in range(2 * n) if not gone >> i & 1]
        if not live: return f(a - b)
        best = None
        for i in live:
            v = F(0); outs = [kn[i]] if kn[i] >= 0 else sorted({d[i] for d in poss(kn)})
            tot = len(poss(kn))
            for x in outs:
                k1 = kn[:i] + (x,) + kn[i+1:]; q = F(len(poss(k1)), tot)
                b2 = None
                for m in live:
                    if m == i: continue
                    w = F(0); t1 = len(poss(k1))
                    for y in ([k1[m]] if k1[m] >= 0 else sorted({d[m] for d in poss(k1)})):
                        k2 = k1[:m] + (y,) + k1[m+1:]; r = F(len(poss(k2)), t1)
                        if x == y:
                            A, B = a + 1, b
                            if thief and x == 0 and b: A, B = A + 1, B - 1
                            w += r * val(k2, gone | 1 << i | 1 << m, A, B, rounds)
                        elif k2 == kn: w += r * (-val(k2, gone, b, a, t - 1) if t else f(a - b))
                        else: w += r * -val(k2, gone, b, a, rounds)
                    if b2 is None or w > b2: b2 = w
                v += q * b2
            if best is None or v > best: best = v
        return best
    return val((-1,) * (2 * n), 0, a0, b0, rounds)
bad = 0; N = 0; same = 0
for n in (2, 3):
    for thief in (False, True):
        for goal in ('gain', 'win'):
            for a0 in range(3):
                for b0 in range(3):
                    s0 = start(n, thief)[:4] + (a0, b0); g = Game(goal, thief).V(s0); r = [brute(n, thief, goal, k, a0, b0) for k in (1, 2)]
                    N += 1; bad += any(x != g for x in r); same += thief and Game(goal, False).V((n, 0, 0, -1, a0, b0)) != g
                    print(n, '組', '泥棒' if thief else '普通', goal, a0, b0, 'solve', g, 'brute', *r)
print('検算', N, '通り ちがい', bad, ' 泥棒セブンで値が普通と変わったもの', same)
