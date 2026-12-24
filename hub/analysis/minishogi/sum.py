# 並列で出した out_*.txt を足し合わせて sum.txt にまとめる
import re, math, collections, glob, os
os.chdir(os.path.dirname(os.path.abspath(__file__))); out = []
def rate(w, l, d):
    n = w + l + d
    if not n: return 50, 99
    p = (w + d / 2) / n; return p * 100, 196 * math.sqrt(p * (1 - p) / n)
for f in sorted(glob.glob('out_self*.txt')):
    t = [0] * 6
    for l in open(f):
        m = re.match(r'self d(\d+)-(\d+) REP(\d) n (\d+) w (\d+) l (\d+) dr (\d+) rep (\d+) ply (\d+)', l)
        for i in range(6): t[i] += int(m[i + 4])
        h = m[1], m[3]
    if not t[0]: continue
    p, e = rate(*t[1:4]); out.append(f'self 深さ{h[0]} 千日手{"後手勝ち" if h[1] == "1" else "引き分け"} 局{t[0]} 先手{t[1]} 後手{t[2]} 分{t[3]} 千日手で終わり{t[4]} 平均{t[5] / t[0]:.1f}手 先手の勝率{p:.1f}% ±{e:.1f}')
for f in ('out_first.txt', 'out_setup.txt', 'out_pick.txt'):
    if not os.path.exists(f): continue
    c = collections.defaultdict(lambda: [0, 0, 0])
    for l in open(f):
        a = l.split(); k = a[3]
        for i, j in enumerate((5, 7, 9)): c[k][i] += int(a[j])
    for k, v in sorted(c.items(), key=lambda x: -rate(*x[1])[0]): p, e = rate(*v); out.append(f'{f[4:-4]} {k} 局{sum(v)} 先手の勝率{p:.1f}% ±{e:.1f}')
    if f == 'out_setup.txt':
        K = [[0, 0, 0] for _ in range(6)]
        for k, v in c.items():
            for i in range(3): K[k.index('王')][i] += v[i]; K[5][i] += v[i]
        for i in range(6): p, e = rate(*K[i]); out.append(f'king {"全部" if i == 5 else "左から%d番目" % (i + 1)} 局{sum(K[i])} 先手の勝率{p:.1f}% ±{e:.1f}')
if os.path.exists('out_feat.txt'):
    import numpy as np
    X = np.loadtxt('out_feat.txt'); y = X[:, -1]; X = X[:, :-1]; X = np.hstack([X, np.ones((len(X), 1))]); w = np.zeros(X.shape[1])
    for _ in range(30): p = 1 / (1 + np.exp(-X @ w)); H = (X * (p * (1 - p))[:, None]).T @ X + 1e-3 * np.eye(len(w)); w += np.linalg.solve(H, X.T @ (y - p) - 1e-3 * w)
    se = np.sqrt(np.diag(np.linalg.inv(H)))
    N = ['歩', '銀', '金', '角', '飛', 'と', '成銀', '馬', '龍', '持歩', '持銀', '持金', '持角', '持飛', '手番']
    for n, a, s in zip(N, w, se): out.append(f'feat {n} {a / w[2]:.2f} ±{1.96 * s / w[2]:.2f}（金=1） 局面{len(X)}')
open('sum.txt', 'w').write('\n'.join(out) + '\n'); print('\n'.join(out))
