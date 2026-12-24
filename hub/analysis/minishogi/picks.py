# 1回目の結果で、先手がいちばん勝った6つ・負けた6つと、ふつうの並べ方を選ぶ（2回目は別の種で測り直す）
import itertools, collections
C = '歩銀金角飛王'; ids = {}
for i, o in enumerate(itertools.permutations([1, 2, 3, 4, 5])): ids[''.join('王' if x == 1 else C[x - 1] for x in o)] = i
c = collections.defaultdict(lambda: [0, 0])
for l in open('out_setup.txt'): a = l.split(); c[a[3]][0] += int(a[5]) + int(a[9]) / 2; c[a[3]][1] += int(a[5]) + int(a[7]) + int(a[9])
r = sorted(c, key=lambda k: c[k][0] / max(1, c[k][1])); p = r[:6] + r[-6:]
if '王金銀角飛' not in p: p.append('王金銀角飛')
open('picks.txt', 'w').write('\n'.join(str(ids[x]) for x in p) + '\n'); print(p)
