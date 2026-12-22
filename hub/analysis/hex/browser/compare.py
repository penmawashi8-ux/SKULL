import json, subprocess
from collections import deque
GAMES = json.load(open('/tmp/claude-0/s/154510954249/scratchpad/hex-games.json'))
HEXDIR = '/home/user/SKULL/hub/analysis/hex'

def nbrs(n, i):
    r, c = divmod(i, n)
    for dr, dc in ((0,-1),(0,1),(-1,0),(-1,1),(1,-1),(1,0)):
        rr, cc = r+dr, c+dc
        if 0 <= rr < n and 0 <= cc < n:
            yield rr*n+cc

def won(n, B, who):
    """who=1 は上下、who=2 は左右。ゲーム本体とは別に、Python で素直に幅優先する。"""
    seed = [k for k in range(n)] if who == 1 else [k*n for k in range(n)]
    seen = set(i for i in seed if B[i] == who)
    q = deque(seen)
    while q:
        i = q.popleft()
        if (i // n == n-1) if who == 1 else (i % n == n-1):
            return True
        for j in nbrs(n, i):
            if j not in seen and B[j] == who:
                seen.add(j); q.append(j)
    return False

py_plies = py_bad = 0
c_plies = c_bad = 0
c_games = 0
for gi, g in enumerate(GAMES):
    n, wall, moves = g['n'], g['wall'], g['moves']
    # (1) Python で独立に盤を組み立てて、ゲーム画面の盤・勝敗と突き合わせる
    B = [0]*(n*n)
    if wall >= 0: B[wall] = 3
    who = 1
    finished = False
    for k, m in enumerate(moves):
        js = g['boards'][k]
        if finished:
            py_bad += 1; print('NG 決着後に手が進んだ g=%d k=%d' % (gi, k)); break
        if B[m] != 0:
            py_bad += 1; print('NG 埋まったマスに置いた g=%d k=%d' % (gi, k)); break
        B[m] = who
        w1, w2 = won(n, B, 1), won(n, B, 2)
        full = all(v != 0 for v in B)
        over = w1 or w2 or full
        if list(js['B']) != B:
            py_bad += 1; print('NG 盤がちがう g=%d k=%d' % (gi, k))
        if js['over'] != over:
            py_bad += 1; print('NG 決着の判定がちがう g=%d k=%d js=%s py=%s' % (gi, k, js['over'], over))
        if w1 and w2:
            py_bad += 1; print('NG 両方が勝っている g=%d k=%d' % (gi, k))
        if js['win']:
            whoW = 1 if w1 else 2
            if not (w1 or w2) or any(js['B'][i] != whoW for i in js['win']):
                py_bad += 1; print('NG 光った道が勝者の石でない g=%d k=%d' % (gi, k))
        if full and not (w1 or w2) and wall < 0:
            py_bad += 1; print('NG かべ無しで引き分けた g=%d k=%d' % (gi, k))
        py_plies += 1
        finished = over
        who = 3 - who
    # (2) 8辺までは C の解析プログラムとも突き合わせる
    if n <= 8:
        out = subprocess.run([HEXDIR+'/hex', 'replay', str(n), str(wall), ','.join(map(str, moves))],
                             capture_output=True, text=True, cwd=HEXDIR).stdout
        rows = [l.split() for l in out.splitlines() if l.startswith('P ')]
        c_games += 1
        if len(rows) != len(moves):
            c_bad += 1; print('NG 手数がちがう g=%d' % gi); continue
        for k, (_, _, bs, st) in enumerate(rows):
            js = g['boards'][k]
            if ''.join(map(str, js['B'])) != bs:
                c_bad += 1; print('NG C と盤がちがう g=%d k=%d' % (gi, k))
            if js['over'] != (st != 'go'):
                c_bad += 1; print('NG C と決着がちがう g=%d k=%d' % (gi, k))
            c_plies += 1

sizes = sorted(set(g['n'] for g in GAMES))
walls = sum(1 for g in GAMES if g['wall'] >= 0)
draws = sum(1 for g in GAMES if g['boards'] and not g['boards'][-1]['win'])
print('盤の大きさ %s / かべあり %d局 / 引き分け %d局' % (sizes, walls, draws))
print('Python で照合   %d局 のべ%d手  ちがい %d' % (len(GAMES), py_plies, py_bad))
print('C の解析と照合  %d局 のべ%d手  ちがい %d' % (c_games, c_plies, c_bad))
