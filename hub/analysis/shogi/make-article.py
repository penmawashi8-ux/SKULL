import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../lib')); from article import *
A = Article(__file__, 'shogi', '将棋'); O = A.data(); H = ['平手', '香落ち', '角落ち', '飛車落ち', '飛香落ち', '二枚落ち', '四枚落ち', '六枚落ち']; K = '上手の勝ち'; P = {k: rate(v, K) for k, v in O.items()}; n2, n3 = O['平手/2-2']['n'], O['平手/3-1']['n']
for k in O: print(k, O[k]['n'], round(P[k][0], 1), round(P[k][1], 1))
big = [100 * O[f'{h}/2-2'][K] / O[f'{h}/2-2']['n'] for h in ('二枚落ち', '四枚落ち', '六枚落ち')]; W3 = sum(O[f'{h}/3-1'][K] for h in H if f'{h}/3-1' in O); N3 = sum(O[f'{h}/3-1']['n'] for h in H if f'{h}/3-1' in O); D = 100 * sum(v['打つ手'] for v in O.values()) / sum(v['手数'] for v in O.values()); PLY = sum(v['手数'] for v in O.values()) / sum(v['n'] for v in O.values())
print(big, W3, N3, D, PLY)
