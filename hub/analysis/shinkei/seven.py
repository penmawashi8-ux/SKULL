from play import *
from itertools import product
pc = lambda x: f'{float(x)*100:.3f}'
par, parr = Parity(), Parity(True); two, one = Simple(NEW), Simple(IDLE)
print('== 偶数・奇数の決まり（10組、先手と後手を半分ずつ）')
for t in (False, True):
    w = Opt('win', t)
    for na, A in (('偶奇', par), ('偶奇とパス', parr)):
        for nb, B in (('最善', w), ('2枚目も新しい札', two), ('2枚目は知っている札', one)):
            x, y = match(A, B, 10, t), match(B, A, 10, t)
            print('泥棒' if t else '普通', na, '対', nb, '勝', pc((x[0] + y[2]) / 2), '分', pc((x[1] + y[1]) / 2), '負', pc((x[2] + y[0]) / 2), '組差', f'{float(x[3]-y[3])/2:+.4f}')
def states(thief, n=10):
    """10組から始めて、取った組の数がつじつまの合う局面を全部。"""
    for left in range(1, n + 1):
        for s in ((-1, 0, 1, 2) if thief else (-1,)):
            r = left - (s >= 0)
            for k in range(r + 1):
                for p in range(r - k + 1):
                    for a in range(n - left + 1): yield (r - k - p, k, p, s, a, n - left - a)
print('== 組がもう見えているとき、取らないほうが得な局面')
for t in (False, True):
    g = Game('win', t); N = {}; 
    for st in states(t):
        if t and st[3] == -1 and sum(st[:3]) == 10: continue
        for kind, ok, take in (('7以外', st[2] > 0, False), ('7', st[3] == 2, True)):
            if not ok: continue
            key = (kind, '相手0組' if st[5] == 0 else '相手1組以上'); c = N.setdefault(key, [0, 0, 0, F(0), None]); c[0] += 1
            v, w = g.V(st), g.V(g.take(st, take))
            if w < v:
                c[1] += 1
                if v - w > c[3]: c[3], c[4] = v - w, st
            elif g.canpass(st): c[2] += 0
    for k, c in N.items(): print('泥棒' if t else '普通', *k, '局面', c[0], '取らないほうが得', c[1], '最大の差', pc(c[3]), c[4])
print('== 泥棒セブンの7だけ待つ局面（ほかに見えている組が無いとき）')
g = Game('win', True); ex = []
for st in states(True):
    if st[3] == 2 and st[2] == 0:
        v, w = g.V(st), g.V(g.take(st, True))
        if w < v: ex.append((float(v - w), st, 'パス' if g.passes(st) else max(g.options(st).items(), key=lambda x: x[1])[0]))
ex.sort(reverse=True); print(len(ex)); [print(*e) for e in ex[:12]]
print('== 泥棒セブンで、2枚目の選びかたが普通と変わる局面（7が1枚も見えていない／1枚見えている）')
N0 = Game('win', False)
for s in (0, 1):
    tot = dif = 0
    for st in states(True):
        if st[3] != s or st[2]: continue
        j, k, p, _, a, b = st; m = (j + (s == 0), k + (s == 1), 0, -1, a, b)
        def best(g, z):
            x, y, ps = g.moves(z); v = g.V(z); return {'0'} if ps else {c for c, q in (('1', x), ('2', y)) if q == v}
        tot += 1; dif += not (best(g, st) & best(N0, m))
    print(s, '枚', tot, '局面のうち', dif)
