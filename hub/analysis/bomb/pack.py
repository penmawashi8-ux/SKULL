"""learn.cpp の表を、ゲームに入れる小さな形にする。 python3 pack.py 表 切り捨て(ppm) > out_table.txt と cpuTable.ts
使われる見込みの少ない目印を落とし、割合を0〜35の1文字にまるめる。"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); D = '0123456789abcdefghijklmnopqrstuvwxyz'
b36 = lambda n: (b36(n // 36) if n >= 36 else '') + D[n % 36]
T = {}
for l in open(sys.argv[1]):
    k, w, *v = l.split(); k = int(k); v = [int(x) for x in v]
    if float(w) < float(sys.argv[2]): continue
    m = max(v); q = [round(35 * x / m) for x in v]; T[k] = q
out = open(HERE + '/out_table.txt', 'w'); s = []; prev = 0
for k in sorted(T): out.write(f"{k} {' '.join(map(str, T[k]))}\n"); s.append(b36(k - prev) + ':' + ''.join(D[x] for x in T[k]).rstrip('0')); prev = k
ts = "// 自動生成: hub/analysis/bomb/pack.py。手で書きかえないこと。\n// 目印（前との差, 36進）: りんご・爆弾・降りる・宣言+1〜+4 を選ぶ割合（0〜z）\nexport const CPU_TABLE = '" + ','.join(s) + "'\n"
open(HERE + '/../../../bomb-game/src/lib/cpuTable.ts', 'w').write(ts); print(len(T), len(ts))
