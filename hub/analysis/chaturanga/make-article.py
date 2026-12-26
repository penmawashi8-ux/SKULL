import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../lib')); from article import *
A = Article(__file__, 'chaturanga', 'チャトランガ'); O = A.data(); N = O['ふつう']; NM = ['兵', '馬', '象', '車', '大臣']; n = N['n']; g = lambda k: N.get(k, 0)
# 駒の数の差（白−黒）5つと先手の得から、白の勝ちやすさを当てはめる（ロジスティック回帰。引き分けは半分）。向きは対称なので黒から見た形も同じ式
R = [([1.0] + [float(x) for x in k.split('|')[0].split(',')], {'0': 1.0, '1': 0.0, '-1': .5}[k.split('|')[1]], c) for k, c in O['駒おち'].items()]; M = sum(c for *_, c in R)
def solve(a, b):
    m = len(b); a = [r[:] + [b[i]] for i, r in enumerate(a)]
    for i in range(m):
        p = max(range(i, m), key=lambda r: abs(a[r][i])); a[i], a[p] = a[p], a[i]
        for r in range(m):
            if r != i: f = a[r][i] / a[i][i]; a[r] = [x - f * y for x, y in zip(a[r], a[i])]
    return [a[i][m] / a[i][i] for i in range(m)]
w = [0.0] * 6
for _ in range(30):
    G = [0.0] * 6; Q = [[0.0] * 6 for _ in range(6)]
    for x, y, c in R:
        p = 1 / (1 + math.exp(-sum(a * b for a, b in zip(w, x)))); s = c * p * (1 - p)
        for i in range(6):
            G[i] += c * (y - p) * x[i]
            for j in range(6): Q[i][j] += s * x[i] * x[j]
    d = solve(Q, G); w = [a + b for a, b in zip(w, d)]
assert max(map(abs, d)) < 1e-9; se = [solve(Q, [float(i == j) for i in range(6)])[j] ** .5 for j in range(6)]
V = {k: 5 * w[i + 1] / w[4] for i, k in enumerate(NM)}; E = {k: 5 * 1.96 * se[i + 1] / w[4] for i, k in enumerate(NM)}; SU = {'車': 5, '馬': 3, '大臣': 2, '象': 2, '兵': 1}; XB = {'車': 5, '馬': 2.5, '大臣': 1.25, '象': .625, '兵': .625}
if '--v' in sys.argv: print(M, w, V, E, N); sys.exit()
one = lambda k: 100 / (1 + math.exp(-w[1 + NM.index(k)])); why = [('mate', '逃げられない王手（詰み）'), ('bare', '相手を王だけにした'), ('stale', '相手が動けなくなった'), ('rep', '同じ形が3回（引き分け）'), ('both', '両方とも王だけ（引き分け）'), ('long', '70手ずつ取り合いなし（引き分け）')]
assert sum(g('終わり_' + k) for k, _ in why) == n and V['車'] == 5 and V['馬'] > V['大臣'] > V['象'] and V['馬'] > V['兵']
A.write(title='チャトランガの駒の強さを、対局の結果から計算する｜車を5点とすると', short='チャトランガの駒の強さを、対局の結果から計算する', h1='チャトランガの駒の強さを、<br>対局の結果から計算する', date='2026-12-26',
 desc=f'チェスの先祖「チャトランガ」で、でたらめに駒をぬいた{M:,}局を戦わせ、駒1つの値打ちを勝敗から計算しました。車を5点とすると、馬は{V["馬"]:.1f}点、大臣は{V["大臣"]:.1f}点、象は{V["象"]:.1f}点。10世紀の名人が付けた点とくらべます。',
 lead=f'いまから1000年以上前、アラビアの名人アッ＝スーリーは、チェスの先祖の駒に点を付けました。車5、馬3、大臣2、象2、兵1。この点は、どのくらい正しかったのでしょうか。両方からでたらめに駒をぬいた対局を{M:,}局行い、勝ち負けだけを使って、駒の値打ちを計算し直しました。<strong>馬の点はほぼ当たり。いっぽう、象は点よりもずっと弱い駒でした。</strong>',
 h2=[('kotae', '先に答え', box('この記事で分かること', [f'<strong>車を5点とすると、馬は{V["馬"]:.1f}点。</strong>昔の3点と、ほぼ同じです。', f'<strong>象は{V["象"]:.1f}点しかありません。</strong>昔の2点は、付けすぎでした。', f'<strong>大臣は{V["大臣"]:.1f}点。</strong>いまのチェスのクイーンとは、まるで別の駒です。', f'<strong>CPUどうしの対局は、{pct(g("終わり_mate"), n)}が詰みで終わりました。</strong>'])),
 ('mukashi', '1000年前の点の付け方', '''<p>チャトランガは、7世紀ごろのインドのゲームです。細かい決まりは残っていないので、このサイトでは、すぐあとの時代に記録の残る「シャトランジ」に合わせています。</p>
<p>シャトランジには、プロのような名人がいました。10世紀の名人アッ＝スーリーが駒に付けた点が、<a href="https://en.wikipedia.org/wiki/Shatranj">英語版ウィキペディア</a>に紹介されています。いちばん強い車を5とすると、馬3、大臣2、象2、兵1くらいになります。</p>
<p>同じ記事は、象が「盤の8分の1のマスにしか行けない」ことも書いています。ななめに2マスずつ飛ぶので、64マスのうち8マスにしか立てないのです。</p>'''),
 ('hakari', '駒の値打ちの、はかり方', f'''<p>1局ごとに、白と黒の両方から、でたらめに何個か駒をぬいて始めます。白は車が1つ多く、黒は馬と兵が1つずつ多い、といった、つり合わない形がたくさんできます。</p>
<p>それを同じ強さのCPUに{M:,}局戦わせました。そして、「どの駒が何個多いと、どれだけ勝ちやすいか」に、いちばんよく合う点を計算しました。人が決めた点ではなく、<strong>勝ち負けから出てきた点</strong>です。</p>'''),
 ('kekka', '計算で出てきた駒の点', f'''{table(['駒', '計算した点', '誤差', '名人の点', 'xboard'], [[k, f'{V[k]:.1f}', '—' if k == '車' else f'±{E[k]:.1f}', str(SU[k]), f'{XB[k]:.1f}'] for k in ('車', '馬', '大臣', '象', '兵')])}
{bars('車を5点としたときの、駒の点', [(k, V[k]) for k in ('車', '馬', '大臣', '象', '兵')], '#8a4b2a', top=6, half=False, fmt=lambda x: '%.1f' % x, left=60)}
<p>いちばん右は、チェスの対局ソフト「xboard」の<a href="https://www.gnu.org/software/xboard/whats_new/rules/Shatranj.html">シャトランジの説明</a>にある点（車8、馬4、大臣2、象1、兵1）を、車が5になるように直したものです。</p>
@@KEKKA@@
<p>駒が1つだけ多いときの勝ちやすさに直すと、車は{f1(one('車'))}、馬は{f1(one('馬'))}、象は{f1(one('象'))}です。何も差が無ければ50%です。</p>'''),
 ('owari', '対局は、どう終わるのか', f'''<p>駒をぬかない、ふつうの対局も{n:,}局行いました。最初の4手だけは、でたらめに選んでいます。</p>
{table(['終わり方', '回数', '割合'], [[b, f'{g("終わり_" + a):,}', pct(g('終わり_' + a), n)] for a, b in why if g('終わり_' + a)])}
<p>1局の長さは平均{g('手数') / n:.0f}手（両方の合計）。白の勝ちが{pct(g('白'), n)}、黒の勝ちが{pct(g('黒'), n)}、引き分けが{pct(g('引き分け'), n)}でした。</p>
@@OWARI@@'''),
 ('kotsu', '遊ぶときのヒント', f'''<ol><li><strong>車と、弱い駒を交換しない。</strong>車1つは、馬{5 / V['馬']:.1f}個分です。</li><li><strong>象は、早めに働かせる。</strong>行ける場所が8つしかないので、役目が終わったら交換してかまいません。</li><li><strong>大臣は、王の近くに置く。</strong>1歩ずつしか動けないので、遠くへ行くともどれません。</li></ol>'''),
 ('data', '計算の条件', f'''<p>CPUは、1手に1,200局面を読んでいます。人の名人やもっと強いCPUなら、駒の点は少し変わるはずです。誤差は、同じ実験を100回くり返したとき、95回ほどが入る範囲です。</p>
<p>点は、足し算ができるという前提の計算です。「象が2つそろうと強い」のような組み合わせの力は、ふくまれていません。</p>
<h3>計算に使ったもの</h3><ul><li><code>hub/public/play/chaturanga/engine.js</code> — ルールとCPU（ゲームと同じもの）</li><li><code>hub/analysis/chaturanga/run.cjs</code> — 駒をぬいた対局と、ふつうの対局</li><li><code>hub/analysis/chaturanga/make-article.py</code> — 駒の点の計算（ロジスティック回帰）</li></ul>''')],
 related=[('/blog/chess-complete-analysis.html', 'チェスの解析'), ('/blog/xiangqi-complete-analysis.html', '中国象棋の駒の強さ'), ('/blog/two-player-online-boardgame.html', '2人で遊べる無料オンラインボードゲーム')], cta='無料・登録不要。行ける所が光る。CPU4段階')
