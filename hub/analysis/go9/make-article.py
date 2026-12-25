import sys, os, re; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../lib')); from article import *
A = Article(__file__, 'go9', '9路囲碁'); O = A.data(); S = {(h, w, c): int(v) for h, w, c, v in re.findall(r'(\d)x(\d) 1手目 (\d-\d) 黒の得 (-?\d+)', open(A.dir + 'out_small.txt', encoding='utf-8').read())}; assert S['3', '3', '2-2'] == 9 and S['3', '3', '2-1'] == 3 and S['3', '3', '1-1'] == -9 and S['2', '2', '1-1'] == 1
def grp(f):
    r = {'n': 0, '勝ち': 0, '引き分け': 0}
    for k, v in O.items():
        if k.startswith('1手目/') and f(*map(int, k[4:].split('-'))): r['n'] += v['n']; r['勝ち'] += v['黒の勝ち']; r['引き分け'] += v['引き分け']
    return r
G = [('いちばん外の線', grp(lambda x, y: min(x, y) == 1)), ('外から2本目', grp(lambda x, y: min(x, y) == 2)), ('外から3本目より内側', grp(lambda x, y: min(x, y) >= 3))]; R = [(n, rate(v), v['n']) for n, v in G]; print([(n, round(a[0], 1), round(a[1], 1), c) for n, a, c in R])
D = [abs(int(k[2:])) for v in O.values() for k, c in v.items() if k.startswith('差_') for _ in range(c)]; D.sort(); N = len(D); med = D[N // 2]; wipe = 100 * sum(x == 81 for x in D) / N; close = 100 * sum(x <= 10 for x in D) / N; PLY = sum(v['手数'] for v in O.values()) / N; print(N, med, wipe, close, PLY); assert med > 15 and max(a[0] for _, a, _ in R) - min(a[0] for _, a, _ in R) < 15
m = lambda v: ('黒が%d目勝ち' % v) if v > 0 else '引き分け' if v == 0 else '白が%d目勝ち' % -v
def board(h, w, mark):
    c = 34; o = f'<rect width="{w * c + 16}" height="{h * c + 16}" fill="#e6bd72" stroke="#4a3524" stroke-width="2"/><path d="' + ''.join(f'M{25} {25 + i * c}H{25 + (w - 1) * c}' for i in range(h)) + ''.join(f'M{25 + i * c} 25V{25 + (h - 1) * c}' for i in range(w)) + '" stroke="#4a3524" stroke-width="1.5"/>'
    for (x, y), t in mark.items(): o += f'<circle cx="{25 + x * c}" cy="{25 + y * c}" r="14.5" fill="{"#3a3330" if t > 0 else "#fffaf0"}" stroke="#4a3524" stroke-width="2"/><text x="{25 + x * c}" y="{30 + y * c}" text-anchor="middle" font-size="14" font-weight="700" fill="{"#fffaf0" if t > 0 else "#4a3524"}">{abs(t)}</text>'
    return f'<svg viewBox="0 0 {w * c + 16} {h * c + 16}" style="width:{(w * c + 16) * 1.5:.0f}px;max-width:100%;height:auto;display:block;margin:12px 0" role="img" aria-label="1手目ごとの結果">{o}</svg>'
c, s, k = S['3', '3', '2-2'], S['3', '3', '2-1'], S['3', '3', '1-1']
A.write(title='9路盤の囲碁、1手目はどこがいいのか｜小さな盤は最後まで解けた', short='9路盤の囲碁、1手目はどこがいいのか', h1='9路盤の囲碁、<br>1手目はどこがいいのか',
 desc=f'9路盤の囲碁の1手目は、どこがよいのでしょう。3×3の盤は最後まで解き、まん中なら黒の{c}目勝ち、かどなら白の{-k}目勝ちと確かめました。強いAIが調べた9路盤の答えと、ふつうの強さでは1手目より何が大事なのかもまとめます。',
 lead=f'9×9の「9路盤」は、囲碁の入り口によく使われる小さな盤です。では、最初の1手はどこに打つのがよいのでしょう。もっと小さい盤を最後まで解き、強いAIの研究を調べ、CPUどうしの対局でも確かめました。<strong>答えは「まん中の近く」。でも、はじめのうちは、1手目より大事なことがあります。</strong>',
 h2=[('kotae', '先に答え', box('この記事で分かること', ['<strong>3×3の盤なら、まん中が正解。</strong>かどに打つと、逆に全部取られます。', '<strong>9路盤は、まだ解けていません。</strong>強いAIの研究では、いちばん良い1手目が4つあり、コミは7目でちょうど釣り合うと考えられています。', f'<strong>ふつうの強さどうしでは、最後の差が{med}目ほども付きます。</strong>1手目の良し悪しより、石を取られないことのほうがずっと大事です。'])),
 ('chiisai', '小さな盤を、最後まで解いてみた', f'''<p>盤が小さければ、すべての打ち方を調べて、本当の答えを出せます。おたがいに最善をつくしたとき、黒が何目勝つかを、1手目ごとに計算しました。3×3の結果は、次のとおりです。</p>
{board(3, 3, {(x, y): (c if (x, y) == (1, 1) else s if 1 in (x, y) else k) for x in range(3) for y in range(3)})}
<p class="knote">その点に黒が打ったときの結果です。黒い丸は黒の勝ち、白い丸は白の勝ち。数字は、何目差かを表します。</p>
<p><strong>まん中なら黒が{c}目、つまり盤の全部を取れます。</strong>はしのまん中でも{s}目勝ち。ところが、かどに打つと、白が{-k}目勝ちます。1手目をまちがえただけで、全部取られてしまうのです。</p>
{table(['盤', '1手目', '最善をつくした結果'], [[f'{h}×{w}', {('1', '3', '1-1'): 'はし', ('1', '3', '2-1'): 'まん中', ('1', '5', '1-1'): 'はし', ('1', '5', '2-1'): 'はしから2つ目', ('1', '5', '3-1'): 'まん中', ('2', '2', '1-1'): 'どこでも同じ', ('2', '3', '1-1'): 'かど', ('2', '3', '2-1'): 'まん中の列', ('2', '4', '1-1'): 'かど', ('2', '4', '2-1'): '内側', ('3', '3', '1-1'): 'かど', ('3', '3', '2-1'): 'はしのまん中', ('3', '3', '2-2'): 'まん中'}[h, w, q], m(v)] for (h, w, q), v in S.items()])}
<p>どの盤でも、<strong>かどやはしは、いちばん悪い手</strong>でした。かどの石は、となりが2つしかなく、すぐに囲まれるからです。</p>
<p>もっと大きい盤は、専門の研究で解かれています。オランダのエリック・ファン・デル・ウェルフさんたちは、<a href="https://cris.maastrichtuniversity.nl/en/publications/solving-go-on-small-boards/">5×5までの正方形の盤</a>をすべて解きました。黒は、<a href="https://link.springer.com/10.1038/s41598-024-57338-x">4×4で2目、5×5では盤の全部にあたる25目</a>勝てます。</p>'''),
 ('kyuuro', '9路盤で、分かっていること', '''<p>9路盤に石を並べる並べ方のうち、ルール上ありうるものは、<a href="https://en.wikipedia.org/wiki/Go_and_mathematics">およそ10の38乗通り</a>あります。全部を調べることは、とてもできません。いまのところ、はっきり解けてはいないのです。</p>
<p>その代わり、強い囲碁AI「KataGo」を使って、9路盤の序盤を調べ続けた記録が<a href="https://katagobooks.org/9x9highlights.html">公開されています</a>。</p>
<ul><li>盤の石と陣地を足す数え方では、<strong>コミは7目がちょうど釣り合う</strong>と考えられています。日本の数え方なら6目です。</li><li>いちばん良い1手目は、<strong>4つ</strong>あるとみられています。まん中に近い手だけでなく、少しはずれた手も、同じくらい良いそうです。</li><li>良い手かどうかの評価が、調べるうちに変わった手もあります。強いAIにとっても、まだ決着のついていない問題です。</li></ul>
<p>このサイトの9路囲碁が、コミを7目にしているのも、この研究に合わせたものです。ちょうど同点なら、引き分けになります。</p>'''),
 ('futsuu', 'ふつうの強さでは、1手目の差は見えない', f'''<p>では、はじめたばかりの人どうしなら、どうでしょう。1手目の場所を決めて、同じ強さのCPUどうしに打たせました。CPU「よわい」に近い、浅い読みです。</p>
{table(['黒の1手目', '対局数', '黒の成績'], [[n, c2, f'{a[0]:.1f}%（±{a[1]:.0f}）'] for n, a, c2 in R])}
<p>どこに打っても、大きな差はありませんでした。違いはあっても、誤差の中です。いちばん外の線という、とても悪いはずの1手目でも、勝負になっています。</p>
<p>理由は、最後の差の大きさにあります。{N:,}局の対局で、<strong>最後の差のまん中の値は{med}目</strong>でした。10目以内の接戦は{close:.0f}%だけ。{wipe:.0f}%の対局では、片方の石が盤から全部無くなっています。1手目の数目の損は、そのあとの大きな取り合いで、かくれてしまうのです。</p>'''),
 ('jissen', 'はじめのうちに、気をつけること', '''<ol><li><strong>1手目は、まん中か、その近くへ。</strong>どこに打っても、いちばん外の線よりはましです。</li><li><strong>石は、つなげて打つ。</strong>ばらばらの石は、1つずつ囲まれます。ななめに並んだ石は、間に打たれると切れます。</li><li><strong>あと1手で取られる形を、毎回さがす。</strong>自分の石のまわりの空いた点が、残り1つになっていないかを見ます。</li><li><strong>囲まれたら、空いた点を2つ作る。</strong>はなれた空き点が2つある石は、取られません。</li></ol>
<p>1手目の細かい差が効いてくるのは、大きな石を取られなくなってからです。まずは、最後まで石を残すことを目標にしてください。</p>'''),
 ('data', '計算のしかた', f'''<p>小さな盤の計算では、盤の石と囲んだ点を足して数えました。前と同じ盤面にもどる手と、自分の石を死なせる手は禁止です。2回続けてパスすると終わります。3×3の答えは、発表されている値と同じになりました。</p>
<p>CPUどうしの対局は、1手ごとに200回か800回、最後までくじで打ってみて、勝ちが多い手を選ぶ方法です。1手目の場所1つにつき、{min(v['n'] for q, v in O.items() if q[0] == '1')}局以上を打ちました。局数が少ないので、点ごとの細かい順位は付けていません。</p>
<h3>計算に使ったもの</h3><ul><li><code>hub/analysis/go9/small.c</code> — 小さな盤を最後まで解く</li><li><code>hub/public/play/go9/engine.js</code> — ルールとCPU（ゲームと同じもの）</li><li><code>hub/analysis/go9/run.cjs</code> — 1手目を変えた対局</li></ul>''')],
 related=[('/blog/gomoku-complete-analysis.html', '五目並べの必勝を計算で調べた'), ('/blog/reversi-complete-analysis.html', 'リバーシを計算で調べた'), ('/blog/hex-complete-analysis.html', 'ヘックスを計算で調べた')], cta='無料・登録不要。CPU4段階とオンライン対戦')
