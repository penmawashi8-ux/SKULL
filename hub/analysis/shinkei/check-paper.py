"""Zwick & Paterson の Table 1 と Table 2 をそのまま再現できるか。"""
from solve import *
T1 = {0:'0',1:'1 1',2:'-2/3 2/3 2',3:'-1/5 -1/5 1/3 3',4:'-4/35 4/35 4/15 0 4',5:'-1/35 -1/35 1/7 19/35 0 5',
      6:'2/1155 2/1155 2/21 13/105 27/35 0 6',7:'61/1155 61/1155 13/495 53/231 2/21 62/63 0 7'}
T2 = '21 221 2121 22121 212101 2112101 21212101 221212101 2121212101 22121212101 212121210101 2212121210101 21212121210101 221212121210101 2121212121210101'.split()
for must in (True, False):
    g = Game('gain', False, must); bad = n1 = 0; diff = []
    for n, row in T1.items():
        for k, v in enumerate(row.split()):
            n1 += 1; w = g.V((n - k, k, 0, -1, 0, 0))
            if w != F(v): bad += 1; diff.append((n, k, str(w), v))
    print('分かっている組は', 'すぐ取る' if must else '取らなくてもよい', ' Table 1 の', n1, '個 ちがい', bad, diff[:6])
g = Game('gain', False, True); bad = n2 = 0
for n, row in enumerate(T2, 1):
    for k, m in enumerate(row):
        n2 += 1; st = (n - k, k, 0, -1, 0, 0); one, two, ps = g.moves(st); v = g.V(st)
        ok = {'0': ps or (v == 0 and k > 1), '1': one == v, '2': two == v}[m]
        bad += not ok
        if not ok: print('  ', n, k, m, one, two, ps)
print('Table 2 の', n2, '個 ちがい', bad)
