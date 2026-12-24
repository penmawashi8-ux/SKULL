# out.txt から記事を作る。数字は全部ここで読み込む。--check で、いまの記事と合っているかを見る
import re, sys, os, math
D = os.path.dirname(os.path.abspath(__file__)) + '/'; BLOG = D + '../../public/blog/'; OUT = BLOG + 'backgammon-complete-analysis.html'
SE, RC, PL, OP = [0] * 7, [0] * 122, {}, {}
for l in open(D + 'out.txt'):
    if l[:4] == 'self': SE = [x + int(y) for x, y in zip(SE, l.split()[1:])]
    elif l[:4] == 'race': RC = [x + int(y) for x, y in zip(RC, l.split()[1:])]
    elif l[:4] == 'plan': k, *v = l.split(); PL[k[5]] = list(map(int, v))
    elif l[:4] == 'open':
        h, *c = l.split('|'); k, n = h.split(); L = []
        for x in c:
            m1, m2, e, er = x.split(); (a, b), (p, q) = (tuple(map(int, m.split('/'))) for m in (m1, m2)); L.append((f'{a}/{q}' if b == p and a != p else f'{p}/{b}' if q == a else ' '.join(sorted((m1, m2), key=lambda z: -int(z.split('/')[0]))), float(e), float(er)))
        OP[k[5:]] = (int(n), sorted(L, key=lambda t: -t[1]))
G, W, GA, BK, PLY, HT, PT = SE; race = lambda lo, hi: 100 * sum(RC[2 * (i + 30) + 1] for i in range(lo, hi + 1)) / sum(RC[2 * (i + 30)] for i in range(lo, hi + 1))
plan = lambda k: (PL[k][0], 100 * PL[k][1] / PL[k][0], -PL[k][2] / PL[k][0])
CK = re.findall(r'[\d.]+', open(D + 'out_crosscheck.txt').readline()); assert CK[2] == '0' and float(CK[3]) < .01
# 1つだけの駒が、d 目はなれた相手に当てられる出目（36通りのうち）。あいだに、じゃまは無いものとする
def hits(d): return sum(1 for a in range(1, 7) for b in range(1, 7) if d in ({a, b, a + b} if a != b else {a, 2 * a, 3 * a, 4 * a}))
HI = {d: hits(d) for d in range(1, 13)}; assert HI[6] == 17 and HI[7] == 6
assert len(OP) == 15 and 50.5 < 100 * W / G < 53
