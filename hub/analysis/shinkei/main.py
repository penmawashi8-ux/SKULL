from play import *
pc = lambda x: f'{float(x)*100:.3f}'
O = {(t, g): Opt(g, t) for t in (False, True) for g in ('win', 'gain')}
two, one = Simple(NEW), Simple(IDLE)
print('== 最善どうし')
for t in (False, True):
    for n in range(2, 14):
        w = O[t, 'win']; r = match(w, w, n, t); v = w.g.V(start(n, t)); assert r[0] - r[2] == v
        print('泥棒' if t else '普通', n, '組 先手', pc(r[0]), '引分', pc(r[1]), '後手', pc(r[2]), '差', pc(v))
print('== パスをしない約束（10組、最善どうし）')
for t in (False, True):
    w = Opt('win', t); w.g = Game('win', t, nopass=True); r = match(w, w, 10, t); assert r[0] - r[2] == w.g.V(start(10, t))
    print('泥棒' if t else '普通', '先手', pc(r[0]), '引分', pc(r[1]), '後手', pc(r[2]))
print('== 打ちかた別（10組、先手と後手を半分ずつ）')
for t in (False, True):
    w = O[t, 'win']
    L = [('最善', w), ('枚数の最善', O[t, 'gain']), ('2枚目も新しい札', two), ('2枚目は知っている札', one)]
    if t: L += [('普通の最善を流用', O[False, 'win']), ('2枚目も新しい札・7を待つ', Simple(NEW, 1))]
    for i, (na, A) in enumerate(L):
        for nb, B in L[i + 1:]:
            if '流用' in na + nb: continue
            x, y = match(A, B, 10, t), match(B, A, 10, t)
            print('泥棒' if t else '普通', na, '対', nb, '勝', pc((x[0] + y[2]) / 2), '分', pc((x[1] + y[1]) / 2), '負', pc((x[2] + y[0]) / 2), '組差', f'{float(x[3]-y[3])/2:+.4f}')
print('== 10組から進んだ局面の最善手（普通、組が見えていないとき）')
g = O[False, 'win'].g
for d in (-2, -1, 0, 1, 2):
    print('取った組の差', d)
    for n in range(1, 11):
        T = 10 - n
        if (T + d) % 2 or abs(d) > T: continue
        row = []
        for k in range(n + 1):
            st = (n - k, k, 0, -1, (T + d) // 2, (T - d) // 2); a, b, ps = g.moves(st); v = g.V(st)
            row.append('0' if ps else ''.join(c for c, x in (('1', a), ('2', b)) if x == v) or '?')
        print('  残り', n, ' '.join(row))
