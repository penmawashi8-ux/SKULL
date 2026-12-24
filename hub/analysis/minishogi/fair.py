# 五分に近い並べ方を選ぶ。1回目（out_setup）で先手の勝率40〜60%、かつ詰みまで読み切られていないものを fair.txt に書き、
# 別の種で測り直したあと（out_fair）、44〜56%に残ったものを fair-list.txt に書く。ゲームのくじは、この一覧だけを使う
import re, sys, collections
def load(f):
    c = collections.defaultdict(lambda: [0, 0])
    for l in open(f): a = l.split(); c[a[3]][0] += int(a[5]) + int(a[9]) / 2; c[a[3]][1] += int(a[5]) + int(a[7]) + int(a[9])
    return {k: (100 * v[0] / v[1], v[1]) for k, v in c.items() if v[1]}
pr = {l.split()[1]: (int(l.split()[3]), int(l.split()[5])) for l in open('out_prove.txt')}
if len(sys.argv) > 1:
    r = load('out_setup.txt'); k = [x for x in r if 40 <= r[x][0] <= 60 and pr[x][1] == 0]
    open('fair.txt', 'w').write('\n'.join(str(pr[x][0]) for x in k) + '\n'); print('候補', len(k))
else:
    r = load('out_fair.txt'); k = sorted(x for x in r if 44 <= r[x][0] <= 56); T = {'王': 6, '銀': 2, '金': 3, '角': 4, '飛': 5}
    open('fair-list.txt', 'w').write('\n'.join(f'{x} {r[x][0]:.1f} {r[x][1]}' for x in k) + '\n')
    print('残った', len(k), '局数の最小', min(v[1] for v in r.values()), '範囲', min(v[0] for v in r.values()), max(v[0] for v in r.values())); print("'" + ' '.join(''.join(str(T[c]) for c in x) for x in k) + "'")
