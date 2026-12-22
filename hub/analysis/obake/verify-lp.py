#!/usr/bin/env python3
"""obake.c とは別の解き方で値を確かめる。

obake.c は「見込みの格子 × 凹包」で解いている。こちらは格子も凹包も使わず、
ゲームの木を全部ひらいて、作戦そのものを変数にした線形計画（数列形式）で解く。
ルールも盤をまわさない書き方で別に書いてある。scipy が要る。
使い方: verify-lp.py [乱数の種] [問題数]
"""
import random, subprocess, sys, os
import numpy as np
from scipy.optimize import linprog
from scipy.sparse import coo_matrix
HERE = os.path.dirname(os.path.abspath(__file__))
# 正体: 種類0 = 番号の小さい（最初の並びで前の）おばけが青、種類1 = 後ろが青

def moves(W, H, own, opp, side):
    """(動かす番号, 行き先, 取る相手の番号 or None)。side0 は上（行が増える向き）へ攻める"""
    out = []
    for i, c in enumerate(own):
        r, k = divmod(c, W)
        for dr, dk in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            if 0 <= r + dr < H and 0 <= k + dk < W:
                t = (r + dr) * W + k + dk
                if t not in own:
                    out.append((i, t, opp.index(t) if t in opp else None))
    return out

def solve(W, H, a, b, p, q, T, want=False):
    """手番 = side0。返り値 = side0 の得。青1赤1どうし、T手で引き分け"""
    goal = [{(H - 1) * W, H * W - 1}, {0, W - 1}]
    pri = [[p, 1 - p], [q, 1 - q]]
    # 数列: 各側・各種類ごとに番号を振る。0,1 は「まだ何もしていない」
    nseq = [2, 2]; cons = [[], []]          # (親, [子...])
    pay = {}; names = [{}, {}]
    def add(x, y, v):
        pay[(x, y)] = pay.get((x, y), 0) + v
    def rec(gh, turn, seq, t, path):
        if t == T: return
        me, op = turn, 1 - turn
        sg = 1 if me == 0 else -1
        ms = moves(W, H, gh[me], gh[op], me)
        kids = [[], []]
        for ty in (0, 1):                     # 自分の種類ごとに手を選ぶ
            opts = list(ms)
            if gh[me][ty] in goal[me]: opts.append('exit')   # 青がすみにいる
            ids = list(range(nseq[me], nseq[me] + len(opts)))
            nseq[me] += len(opts)
            cons[me].append((seq[me][ty], ids)); kids[ty] = ids
            if want:
                for o, i in zip(opts, ids): names[me][i] = (path, ty, o)
            if opts[-1] == 'exit':
                for oy in (0, 1):
                    x, y = (ids[-1], seq[op][oy]) if me == 0 else (seq[op][oy], ids[-1])
                    add(x, y, sg * pri[me][ty] * pri[op][oy])
        for j, (i, to, cap) in enumerate(ms):
            ns = [None, None]; ns[me] = [kids[0][j], kids[1][j]]; ns[op] = seq[op]
            if cap is not None:
                for ty in (0, 1):
                    for oy in (0, 1):
                        v = sg * (1 if oy == cap else -1)
                        x, y = (ns[0][ty], ns[1][oy]) if me == 0 else (ns[0][oy], ns[1][ty])
                        add(x, y, v * pri[me][ty] * pri[op][oy])
            else:
                g2 = [list(gh[0]), list(gh[1])]; g2[me][i] = to
                rec(g2, op, ns, t + 1, path + ((i, to),))
    rec([list(a), list(b)], 0, [[0, 1], [0, 1]], 0, ())
    n0, n1 = nseq
    # max_x min_y x'Py  s.t. Ex=e, Fy=f, x,y>=0  →  max f'z, F'z <= P'x
    m1 = len(cons[1]) + 2
    def mat(cs, n):
        r, c, v = [0, 1], [0, 1], [1, 1]
        for i, (par, ch) in enumerate(cs):
            r += [i + 2] * (len(ch) + 1); c += [par] + ch; v += [-1] + [1] * len(ch)
        return coo_matrix((v, (r, c)), shape=(len(cs) + 2, n))
    E, F = mat(cons[0], n0), mat(cons[1], n1)
    if pay:
        k = np.array(list(pay)); P = coo_matrix((list(pay.values()), (k[:, 0], k[:, 1])), shape=(n0, n1))
    else: P = coo_matrix((n0, n1))
    from scipy.sparse import hstack
    A = hstack([-P.T, F.T]).tocsr()
    Aeq = hstack([E, coo_matrix((E.shape[0], m1))]).tocsr()
    c = np.zeros(n0 + m1); c[n0:n0 + 2] = -1
    be = np.zeros(E.shape[0]); be[:2] = 1
    R = linprog(c, A_ub=A, b_ub=np.zeros(n1), A_eq=Aeq, b_eq=be,
                bounds=[(0, None)] * n0 + [(None, None)] * m1, method='highs')
    assert R.status == 0, R.message
    if want: return -R.fun, R.x[:n0], -R.ineqlin.marginals, names, cons
    return -R.fun

if __name__ == '__main__':
    seed = int(sys.argv[1]) if len(sys.argv) > 1 else 1
    cnt = int(sys.argv[2]) if len(sys.argv) > 2 else 40
    rnd = random.Random(seed); G = 25
    worst = 0; tot = 0; frac = 0; big = 0
    for W, H, T, G in ((3, 3, 4, 61), (3, 3, 6, 61), (4, 4, 4, 25), (4, 4, 5, 25), (6, 6, 4, 13)):
        qs = []
        for _ in range(cnt):
            # 近くに寄った局面を多めに選ぶ（遠いと T手では何も起きず検算にならない）
            while True:
                x = rnd.sample(range(W * H), 4); a, b = sorted(x[:2]), sorted(x[2:])
                if W < 6 or max(a) >= (H - 2) * W or min(b) < 2 * W: break
            qs.append((a, b, rnd.randrange(1, 12), rnd.randrange(1, 12)))
        inp = '\n'.join(f'{a[0]} {a[1]} {b[0]} {b[1]} {p/12} {q/12}' for a, b, p, q in qs)
        c = subprocess.run([HERE + '/obake', 'vals', str(W), str(H), str(G), str(T)], input=inp,
                           capture_output=True, text=True).stdout.split()
        w = 0
        for (a, b, p, q), cv in zip(qs, c):
            v = solve(W, H, a, b, p / 12, q / 12, T); d = abs(v - float(cv)); w = max(w, d); tot += 1
            frac += min(abs(v - round(v)), 1) > 1e-3; big += d > 1e-3
        worst = max(worst, w)
        print(f'{W}x{H} {T}手 {cnt}局面  格子{G}  最大の差 {w:.6f}', flush=True)
    print(f'合計 {tot}局面  端数の値 {frac}  0.001より大きい差 {big}  最大の差 {worst:.6f}')
