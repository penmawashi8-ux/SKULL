"""out_duel.txt（捨て札15通り）を、その組み合わせの出やすさで重みをつけてまとめる。make-article.py から使う。"""
import re, os
def load(path):
    t = open(path, encoding='utf-8').read(); B = re.split(r'(?=^捨て札 )', t, flags=re.M)[1:]; D = {}; L = {1: [], 2: []}
    N = ['将軍', '刺客', '海賊', '忍者', '女王']; tot = {}; ex = []; fw = 0; W = 0; per = {}
    def add(k, v, w): tot[k] = tot.get(k, 0) + v * w
    for b in B:
        d1, d2, lim = map(int, re.match(r'捨て札 (\d) (\d) 制限 (\d)', b).groups()); w = (3 if d1 == d2 else 9) / 105
        if lim: L[lim].append((w, float(re.search(r'2枚ずつ (\S+)', b)[1]))); continue
        W += w; fw += w * float(re.search(r'先番の勝ち 2枚ずつ (\S+)', b)[1]); ex.append((w, float(re.search(r'つけこみ学習 \d+局 勝ち (\S+)', b)[1])))
        for n, *v in re.findall(r'^(\S+) 宣言 (\d+) うそ (\d+) 疑われた (\d+) ブロック (\d+) うそ (\d+) 疑われた (\d+)', b, re.M):
            for k, x in zip(('c', 'l', 'h', 'b', 'bl', 'bh'), v): add((n, k), int(x), w)
            per[d1, d2, n] = [int(x) for x in v]
        for n, *v in re.findall(r'^最初の手 (\S+) (\d+) (\d+) (\d+) (\d+) (\d+) (\d+)', b, re.M):
            for k, x in enumerate(v): add(('first', n, k), int(x), w)
        m = re.search(r'手番 (\d+) 勝負 (\d+) チャレンジで決着 (\d+)', b); add('turns', int(m[1]), w); add('games', int(m[2]), w); add('end', int(m[3]), w)
        m = re.search(r'女王なし 女王と名乗る (\d+) 疑う (\d+) 女王あり 名乗る (\d+) 疑う (\d+)', b)
        for k, x in enumerate(m.groups()): add(('ass', k), int(x), w)
    assert len(ex) == len(L[1]) == len(L[2]) == 15 and abs(W - 1) < 1e-9
    return dict(N=N, tot=tot, first=fw, ex=sum(w * x for w, x in ex), exmax=max(x for _, x in ex), nolie=sum(w * x for w, x in L[1]), nochal=sum(w * x for w, x in L[2]), nolieR=(min(x for _, x in L[1]), max(x for _, x in L[1])), nochalR=(min(x for _, x in L[2]), max(x for _, x in L[2])), per=per)
if __name__ == '__main__':
    d = load(os.path.dirname(os.path.abspath(__file__)) + '/out_duel.txt'); T = d['tot']; print({k: v for k, v in d.items() if k not in ('tot', 'per')})
    for n in d['N']:
        for a, b, c, s in (('c', 'l', 'h', '宣言'), ('b', 'bl', 'bh', 'ブロック')):
            if T[n, a] > 0: print(n, s, '1局あたり %.3f うそ %.1f%% 疑われる %.1f%%' % (T[n, a] / T['games'], 100 * T[n, b] / T[n, a], 100 * T[n, c] / T[n, a]))
    cl = sum(T[n, 'c'] for n in d['N']); print('手番の宣言のうそ', sum(T[n, 'l'] for n in d['N']) / cl, '疑われる', sum(T[n, 'h'] for n in d['N']) / cl, '手番', T['turns'] / T['games'], 'チャレンジで決着', T['end'] / T['games'])
    print('暗殺', T['ass', 0] / (T['ass', 0] + T['ass', 1]), T['ass', 2] / (T['ass', 2] + T['ass', 3]))
    for n in d['N']: z = sum(T['first', n, k] for k in range(6)); print('最初', n, *['%s %.0f' % (a, 100 * T['first', n, k] / z) for k, a in enumerate(('収入', '援助', '徴収', '強奪', '探索', '暗殺'))])
