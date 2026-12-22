#!/usr/bin/env python3
"""crosscheck.cjs の棋譜を、別に書いた決まりで1手ずつたどって照らし合わせる。
読み（ObakePlan）の値は obake.c と比べる。"""
import json, os, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__))
D = json.load(open(sys.argv[1]))
ng = 0; plies = 0; ends = {}
for g in D['games']:
    W, H = g['W'], g['H']
    pos = {i: (c % W, c // W) for i, (o, c, b) in enumerate(g['start'])}
    own = [o for o, c, b in g['start']]; blue = [b for o, c, b in g['start']]
    seen = set(); quiet = 0; turn = 0; can = [bool(g['peek'])] * 2; end = None
    for e in g['log']:
        assert end is None; plies += 1
        at = {v: k for k, v in pos.items()}
        want = set(); pk = set()
        for i, (x, y) in pos.items():
            nb = [(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)) if 0 <= x + dx < W and 0 <= y + dy < H]
            if own[i] == turn:
                for t in nb:
                    if t not in at or own[at[t]] != turn: want.add((i, t[1] * W + t[0]))
                if blue[i] and x in (0, W - 1) and y == (H - 1 if turn else 0): want.add((i, -1))
            elif can[turn] and (turn, i) not in seen and any(t in at and own[at[t]] == turn for t in nb): pk.add(i)
        if e['cur'] != turn or set(map(tuple, e['legal'])) != want or len(e['legal']) != len(want) or set(e['pk']) != pk: ng += 1
        a, b = e['do']
        if a == 'p':
            seen.add((turn, b)); can[turn] = False; quiet += 1
        elif b == -1: end = [turn, 'exit']
        else:
            t = (b % W, b // W); quiet += 1
            if t in at:
                v = at[t]; del pos[v]; quiet = 0
                rest = [blue[i] for i in pos if own[i] != turn]
                if not any(rest): end = [turn, 'blue']
                elif all(rest): end = [1 - turn, 'red']
            pos[a] = t
        if end is None and quiet >= 100: end = [-1, 'draw']
        if e.get('end') != end: ng += 1
        turn = 1 - turn
    ends[end[1]] = ends.get(end[1], 0) + 1
print(f"決まりの照合  {len(D['games'])}局 のべ{plies}手  ちがい {ng}  終わりかた {ends}")
bad = 0; worst = 0
for key in sorted({(p['W'], p['H'], p['T']) for p in D['plans']}):
    ps = [p for p in D['plans'] if (p['W'], p['H'], p['T']) == key]
    r = subprocess.run([HERE + '/../obake', 'vals', str(key[0]), str(key[1]), '13', str(key[2])], capture_output=True, text=True,
        input='\n'.join(' '.join(map(str, p['me'] + p['op'] + [p['p'] / 12, p['q'] / 12])) for p in ps)).stdout.split()
    assert len(r) == len(ps)
    for p, c in zip(ps, r):
        d = abs(p['v'] - float(c)); worst = max(worst, d); bad += d > 1e-4
print(f"読みの照合  {len(D['plans'])}局面  ちがい {bad}  最大の差 {worst:.6f}")
print(f"のぞき見の検査  {D['leak']['n']}回  相手の色を入れかえて手が変わった回数 {D['leak']['ng']}")
sys.exit(bool(ng or bad or D['leak']['ng']))
