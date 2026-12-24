# ゲームの engine.js とは別に書いた決まりで、対局を1手ずつたどり直す。 node sim.cjs 1 dump 99 20 3 | python3 check.py
import sys, json
XY = [(x, y) for y in range(-3, 4) for x in range(-3, 4) if -3 <= x + y <= 3]; ID = {p: i for i, p in enumerate(XY)}
ADJ = [[ID[(x + a, y + b)] for a in (-1, 0, 1) for b in (-1, 0, 1) if a != b and (x + a, y + b) in ID] for x, y in XY]
DIST = [max(abs(x), abs(y), abs(x + y)) for x, y in XY]; HARB = [DIST[i] == 3 and 0 in (x, y, x + y) for i, (x, y) in enumerate(XY)]; LAKE = ID[(0, 0)]
assert sum(HARB) == 6 and len(XY) == 37 and all(len(ADJ[i]) == (3 if HARB[i] else 4 if DIST[i] == 3 else 6) for i in range(37))
def goal(k, L):      # L: その人の [(マス, 段階)]
    if k < 3: return sum(kind[h] == k for h, _ in L) >= 4
    return [sum(HARB[h] for h, _ in L) >= 2, sum(DIST[h] == 1 for h, _ in L) >= 3, sum(v == 2 for _, v in L) >= 3, sum(DIST[h] == 3 for h, _ in L) >= 5, len({num[h] for h, _ in L}) == 6][k - 3]
bad = games = steps = 0
def moves():
    H = hand[t]; n = 0
    if st == 'start': return sum(i not in b and i != LAKE for i in range(37))
    if st == 'roll': return 1
    if st == 'die': return 1 if dice[0] == dice[1] else 2
    if st == 'gift': return 3
    mine = {h for h, (p, v) in b.items() if p == t}; n = 1
    if H[0] and H[2]: n += sum(i not in b and i != LAKE and bool(mine & set(ADJ[i])) for i in range(37))
    if H[1] > 1 and H[2]: n += sum(b[h][1] == 1 for h in mine)
    r = 2 if any(HARB[h] for h in mine) else 3; return n + 2 * sum(x >= r for x in H)
def pts(p): return sum({1: 1, 2: 3}[v] for q, v in b.values() if q == p) + 2 * got.count(p)
for l in sys.stdin:
    j = json.loads(l)
    if 'set' in j:
        np_, f, tg = j['np'], j['first'], j['target']; T = j['set']['tiles']; G = j['set']['goals']; assert sorted(x for x in T if x >= 0) == sorted(list(range(18)) * 2) and T[LAKE] == -1
        kind = [x % 3 if x >= 0 else -1 for x in T]; num = [x // 3 + 1 if x >= 0 else 0 for x in T]; order = [(f + i) % np_ for i in range(np_)]; order += order[::-1]
        b, hand, got, t, st, dice, last, games = {}, [[0] * 3 for _ in range(np_)], [-1] * 3, f, 'start', None, False, games + 1; continue
    m = j['m']; a = m['a']; steps += 1; over = -1
    if moves() != j['k']: bad += 1
    if a == 'place':
        assert m['h'] not in b; b[m['h']] = (t, 1); hand[t][kind[m['h']]] += 1; order.pop(0); st, t = ('start', order[0]) if order else ('roll', f)
    elif a == 'roll': dice = j['d']; st = 'die'
    elif a == 'die':
        A, O = dice[m['i']], dice[1 - m['i']]; g = 0
        for h, (p, v) in b.items():
            if num[h] == A: hand[p][kind[h]] += v; g += p == t
            if num[h] == O and p == t: hand[p][kind[h]] += 2 * v; g += 1
        st = 'act' if g else 'gift'
    elif a == 'gift': hand[t][m['r']] += 1; st = 'act'
    elif a == 'swap': hand[t][m['from']] -= 2 if any(HARB[h] and p == t for h, (p, _) in b.items()) else 3; hand[t][m['to']] += 1
    elif a == 'end':
        t = (t + 1) % np_; st = 'roll'
        if last and t == f: over = max(range(np_), key=lambda i: (pts((f + i) % np_), i)); over = (f + over) % np_
    else:
        if a == 'hut': b[m['h']] = (t, 1); hand[t][0] -= 1; hand[t][2] -= 1
        else: b[m['h']] = (t, 2); hand[t][1] -= 2; hand[t][2] -= 1
        L = [(h, v) for h, (p, v) in b.items() if p == t]; got = [t if x < 0 and goal(k, L) else x for x, k in zip(got, G)]; last = last or pts(t) >= tg
    if hand != j['hand'] or (over < 0 and t != j['turn']) or [pts(p) for p in range(np_)] != j['score'] or got != j['got'] or over != j['over'] or min(map(min, hand)) < 0: bad += 1
print(f'局 {games} 手 {steps} 食い違い {bad}'); sys.exit(bad > 0)
