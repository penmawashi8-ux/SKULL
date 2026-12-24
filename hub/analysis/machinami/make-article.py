# out.txt から記事を作る。数字は全部ここで読み込む。--check で、いまの記事と合っているかを見る
import re, sys, os, math
D = os.path.dirname(os.path.abspath(__file__)) + '/'; BLOG = D + '../../public/blog/'; OUT = BLOG + 'machinami-complete-analysis.html'
R = {l.split()[0]: [float(x) for x in l.split()[1:]] for l in open(D + 'out.txt')}
def duel(k): n, w, l, a, b = R['duel:' + k + ':6']; p = 100 * (w + (n - w - l) / 2) / n; return dict(n=int(n), p=p, e=98 / math.sqrt(n), a=a / n, b=b / n)
GR = duel('1:1:0:1'); LK = duel('2:1:1:1'); L3 = duel('3:1:1:1'); L32 = duel('3:1:2:1'); W = [(w, duel(f'2:{w}:2:1')) for w in ('0.25', '0.5', '0.75', '1.25', '1.5')]
SEAT = {}
for np, N in ((2, 5), (2, 6), (2, 7), (3, 6), (4, 6)):
    r = R[f'seat:{np}:{N}']; n = r[0]; SEAT[np, N] = dict(n=int(n), w=[100 * r[1 + 2 * i] / n for i in range(np)], s=[r[2 + 2 * i] / n for i in range(np)], hole=r[1 + 2 * np] / n)
n, c0, t0, c1, t1, c2, t2, own, al, one, oneg, none, noneg, lost = R['what']; BIG = R['big']
assert noneg == 0; OPP = 100 * (1 - own / al); HIT = 100 * oneg / one; C = [(c0, t0, 3), (c1, t1, 2), (c2, t2, 1)]; SUM = sum(t * v for c, t, v in C)
CN, CM = re.search(r'局 (\d+) 手 (\d+) 食い違い 0', open(D + 'out_crosscheck.txt').read()).groups()
n1 = lambda x: '%.1f' % float(x); pc = lambda x: n1(x) + '%'
num = lambda x: f'<td class="card-num">{x}</td>'
def table(h, rows): return '<div class="table-wrap"><table class="card-table"><thead><tr>' + ''.join(f'<th>{x}</th>' for x in h) + '</tr></thead><tbody>' + ''.join('<tr>' + f'<td>{r[0]}</td>' + ''.join(num(x) for x in r[1:]) + '</tr>' for r in rows) + '</tbody></table></div>'
def bars(title, rows, hot):
    o = '<path d="M%.1f 0v%d" stroke="#4a3524" stroke-width="1.5" stroke-dasharray="3 3"/>' % (110 + 85, len(rows) * 32)
    for i, (l, v) in enumerate(rows):
        y = i * 32; w = 170 * v / 100
        o += f'<text x="0" y="{y+18}">{l}</text><path d="M110 {y+5}h{max(w-4,1):.1f}q4 0 4 4v10q0 4 -4 4H110z" fill="{"#9c4a1f" if l in hot else "#d9ad8f"}"/><text x="{110+w+8:.1f}" y="{y+18}" font-weight="700" stroke="#fffaf0" stroke-width="4" paint-order="stroke">{v:.1f}%</text>'
    return f'<div class="info-box obfig"><p class="info-box-title">{title}</p><svg viewBox="0 0 340 {len(rows)*32}" role="img" aria-label="{title}" style="width:100%;height:auto;display:block">{o}</svg></div>'

assert SEAT[2, 5]['w'][1] > 55 and SEAT[2, 6]['w'][0] > 50 and SEAT[2, 7]['w'][0] > 50 and SEAT[4, 6]['w'][1] - SEAT[4, 6]['w'][2] > 3 and abs(SEAT[4, 6]['w'][2] - SEAT[4, 6]['w'][3]) < 1 and L3['p'] > LK['p'] and LK['p'] > 55 and all(abs(d['p'] - 50) < 3 for _, d in W) and L32['p'] > 50
LEAD = f'大きく育てた町は、だれのものになるのか。オリジナルゲーム「まちなみタイル」をCPUどうしで何万局も戦わせて、勝ちかたを調べました。目の前の点を取るだけの人に対して、<strong>次の人に渡さないことまで考えた人は{pc(LK["p"])}勝ちます</strong>。'
H2 = [('kotae', '先に答え'), ('senko', '似たゲームで分かっていたこと'), ('watasu', '「渡さない」と、どれだけ強くなるか'), ('ato1', '「あと1枚」は、どれくらい取られるか'), ('ten', '点は、家・森・道のどれから来るか'), ('junban', '先に置く人は有利か'), ('tsukuri', 'このルールに決めた理由'), ('data', '計算の方法と検算')]
h = lambda i: f'<h2 id="{i}">{dict(H2)[i]}</h2>'
body = f'''
{h('kotae')}
<div class="info-box"><p class="info-box-title">この記事で分かること</p><ul>
<li><strong>取れる点は、まず取る。</strong>毎回いちばん点の入る手を選ぶだけで、でたらめに置く人に{pc(GR['p'])}勝ちました。</li>
<li><strong>次に、渡さない。</strong>次の人がもらえる点まで見ると、点を取るだけの人に{pc(LK['p'])}勝ちます。</li>
<li><strong>5×5の地図では、後から置く人が有利です。</strong>勝率は{pc(SEAT[2, 5]['w'][1])}でした。</li>
<li><strong>「あと1枚」の形で番を渡すと、{HIT:.0f}%の割合で、すぐに点を取れる場面になりました。</strong></li>
<li><strong>閉じた町のタイルの{OPP:.0f}%は、相手が置いたものでした。</strong>町は2人で育てて、1人が受け取ります。</li></ul></div>

{h('senko')}
<p>まちなみタイルは、このサイトで作ったゲームです。同じルールの研究はありません。ただ、辺の絵をそろえてタイルを置くゲームは、昔からいろいろあります。中でも有名な「カルカソンヌ」は、コンピュータでも研究されてきました。</p>
<ul><li><a href="https://project.dke.maastrichtuniversity.nl/games/files/msc/MasterThesisCarcassonne.pdf">マーストリヒト大学の修士論文</a>は、2人で遊ぶカルカソンヌのCPUを作り、先を読む方法を比べました。</li>
<li><a href="https://arxiv.org/pdf/2009.12974">2020年の論文</a>は、何度も試し打ちをして手を選ぶ方法で、カルカソンヌを調べています。</li></ul>
<p>カルカソンヌでは、自分のコマを置いた町から点をもらいます。まちなみタイルにはコマがありません。<strong>最後に閉じた人が全部もらう</strong>、という決まりだけです。この決まりだとどう置けばよいのか、<strong>ここから先は、この記事で新しく計算したこと</strong>です。</p>

{h('watasu')}
<p>3つの置きかたを用意して、6×6の地図で2人対戦をさせました。</p>
<ul><li><b>でたらめ</b> … 置ける場所から、くじで選ぶ</li><li><b>取るだけ</b> … いま入る点が、いちばん大きい手を選ぶ</li><li><b>渡さない</b> … いま入る点から、次の人がすぐ取れる点を引いて選ぶ</li></ul>
{table(['対戦', '対局数', '勝率', '平均の点'], [['取るだけ 対 でたらめ', f"{GR['n']:,}", pc(GR['p']), f"{GR['a']:.0f} 対 {GR['b']:.0f}"], ['渡さない 対 取るだけ', f"{LK['n']:,}", pc(LK['p']), f"{LK['a']:.0f} 対 {LK['b']:.0f}"]])}
<p class="knote">引き分けは、半分の勝ちと数えました。</p>
<p>いちばん大きな差は、取れる点に気づくかどうかです。そこができるようになったら、次の人のことを考えます。</p>
<h3>少し気にするだけで、効きめは同じ</h3>
<p>では、どのくらい用心すればよいのでしょう。次の人に渡す点を、自分の点の何倍の重さで引くかを変えて、ふつうに1倍で引く人と戦わせました。</p>
{table(['引く重さ', '1倍の人への勝率'], [[f'{w}倍', pc(d['p'])] for w, d in W])}
<p>{W[0][0]}倍でも、ほとんど五分でした。つまり、細かい計算はいりません。<strong>同じくらい良い手が2つあったら、渡さないほうを選ぶ</strong>。それだけで、効きめの大部分が手に入ります。</p>
<p>場に新しく来る1枚まで予想すると、もう少しだけ強くなり、「渡さない」の人に{pc(L32['p'])}（誤差 ±{n1(L32['e'])}）でした。取るだけの人には{pc(L3['p'])}勝ちます。サイトのCPU「つよい」は、この置きかたをしています。</p>

{h('ato1')}
<p>あと1枚で閉じる場所があっても、合うタイルが場に無ければ閉じられません。「渡さない」どうしの対局{int(n):,}局で、番が来たときの場面を数えました。</p>
{bars('番が来たとき、すぐに点が取れた割合', [('あと1枚あり', HIT), ('あと1枚なし', 100 * noneg / none)], ('あと1枚あり',))}
<p>あと1枚の形が1つも無ければ、次の人は絶対に点を取れません。あと1枚の形があっても、取れたのは{HIT:.0f}%。<strong>残りの{100-HIT:.0f}%は、合うタイルが無くて手が出ませんでした</strong>。ただし、これはおたがいに気をつけて置いたときの数字です。気にせず置けば、もっと取られるはずです。</p>
<p>閉じた町や森や道について、だれのタイルだったかも数えました。最後の1枚を除くと、{OPP:.0f}%は相手が置いたタイルです。自分だけで育てて自分で閉じる、という形にはなかなかなりません。</p>

{h('ten')}
{table(['種類', '1局で閉じる数', '平均の枚数', '点の割合', '最大の枚数'], [[k, n1(c / n), n1(t / c), f'{100*t*v/SUM:.0f}%', f'{int(m)}枚'] for k, (c, t, v), m in zip(('家', '森', '道'), C, BIG)])}
<p>閉じる数も大きさも、3種類でほとんど変わりません。タイルの中での出やすさが同じだからです。差がつくのは1枚の値段だけなので、点の半分は家から来ます。同じ大きさなら、家を先に見るのが得です。</p>

{h('junban')}
<p>同じ強さの「渡さない」CPUだけで、置く順番ごとの1位の割合を調べました。同点のときは、1位を分け合ったと数えます。</p>
{table(['人数と地図', '1番目', '2番目', '3番目', '4番目'], [[f'{np}人 {N}×{N}'] + [pc(x) for x in SEAT[np, N]['w']] + ['—'] * (4 - np) for np, N in SEAT])}
<p>6×6で2人なら、先に置く人が{pc(SEAT[2, 6]['w'][0])}で、ほぼ五分です。ところが<strong>5×5だけは、後から置く人が{pc(SEAT[2, 5]['w'][1])}勝ちました</strong>。5×5は、はじめの1枚を除くと24マス。全部うまると、最後の1枚は後から置く人の番です。終わりぎわは1枚ごとに点が入りやすいので、そのせいかもしれませんが、理由までは確かめていません。</p>
<p>4人では、1番目と4番目の差が{n1(SEAT[4, 6]['w'][0] - SEAT[4, 6]['w'][3])}ポイントありました。有利なのは前の2人で、3番目と4番目は変わりません。このサイトのゲームでは、だれから始めるかを毎回くじで決めています。</p>
<p>地図の大きさでは、最後に残る空きマスの数が変わります。平均で、5×5は{n1(SEAT[2, 5]['hole'])}マス、6×6は{n1(SEAT[2, 6]['hole'])}マス、7×7は{n1(SEAT[2, 7]['hole'])}マスでした。きれいな地図を作りたいなら、小さいほうが向いています。</p>

{h('tsukuri')}
<p>タイルの4つの辺に、家・森・道のどれかを描くと、回して同じになるものをまとめて24種類になります。このうち「家と森が十字に交わる」1種類は、絵にすると、つながりかたが分からなくなります。それを除いた23種類を、2枚ずつ使うことにしました。</p>
<p>地図を6×6にしたのは、空きが少なく、町がほどよく育つ大きさだったからです。7×7では、うまらない穴が目立ちました。</p>

{h('data')}
<div class="info-box"><p class="info-box-title">確かめたこと</p><ul>
<li><b>本物のゲーム。</b>計算用のプログラムの対局を、このサイトのゲームの計算でなぞりました。{int(CN):,}局、{int(CM):,}手で、置ける場所の数、入る点、終わりの点がすべて一致しました。</li>
<li><b>「あと1枚なし」は0%。</b>点が取れるのは、あと1枚の形があるときだけのはずです。{int(none):,}回の場面で、例外は0でした。</li>
<li><b>誤差。</b>95%の範囲で、勝率の誤差は大きくても±{n1(max([L3['e'], L32['e'], LK['e'], GR['e']] + [d['e'] for _, d in W]))}ポイントです。</li></ul></div>
<p>CPUは、1つ先の番までしか考えていません。もっと先まで読む人どうしなら、数字は変わる可能性があります。いちばん良い置きかたが解けたわけではありません。</p>
<h3>計算に使ったもの</h3>
<ul><li><code>hub/analysis/machinami/machi.h</code> — ルールとCPU</li><li><code>hub/analysis/machinami/main.c</code> — 対局と集計</li><li><code>hub/analysis/machinami/crosscheck.cjs</code> — ゲーム本体との照合</li></ul>
<a href="/games/machinami" class="cta">まちなみタイルであそぶ<span class="cta-sub">無料・登録不要。CPUと最大4人、オンライン対戦は2人</span></a>
'''
toc = '<div class="toc"><p class="toc-title">この記事の内容</p><ol>' + ''.join(f'<li><a href="#{i}">{t}</a></li>' for i, t in H2) + '</ol></div>'
TITLE = 'まちなみタイルを計算した｜育てるか、渡さないか'
DESC = '家・森・道をつなぐオリジナルゲーム「まちなみタイル」を、CPUどうしの対局で調べました。取れる点を取ること、次の人に渡さないこと、「あと1枚」が取られる割合、順番の有利を計算しています。'
src = open(BLOG + 'sevens-complete-analysis.html', encoding='utf-8').read()
def sub(p, r, s): n, k = re.subn(p, lambda m: r, s, count=1, flags=re.S); assert k == 1, p; return n
new = src.replace('sevens-complete-analysis.html', 'machinami-complete-analysis.html').replace('https://boardgamecat.com/games/sevens', 'https://boardgamecat.com/games/machinami').replace('"name": "7並べ"', '"name": "まちなみタイル"').replace('2026-12-23', '2026-12-24').replace('2026.12.23', '2026.12.24')
new = sub(r'<title>.*?</title>', f'<title>{TITLE} - ボドゲ広場</title>', new)
for k in ('name="description"', 'property="og:description"'): new = sub(rf'<meta {k} content=".*?"', f'<meta {k} content="{DESC}"', new)
new = sub(r'<meta property="og:title" content=".*?"', f'<meta property="og:title" content="{TITLE} - ボドゲ広場"', new)
new = sub(r'"headline": ".*?"', f'"headline": "{TITLE}"', new); new = sub(r'"description": ".*?"', f'"description": "{DESC}"', new)
new = re.sub(r'<!-- breadcrumb-jsonld -->.*?<!-- /breadcrumb-jsonld -->', '', new, flags=re.S)
new = sub(r'<span class="current-bc">.*?</span>', '<span class="current-bc">まちなみタイルを計算した</span>', new)
new = sub(r'<h1>.*?</h1>', '<h1>まちなみタイルを計算した<br>育てるか、渡さないか</h1>', new)
new = sub(r'<div class="lead">.*?(?=\s*<div class="author-box">)', f'<div class="lead">{LEAD}</div>\n{toc}\n{body}', new)
new = sub(r'<div class="related-list">.*?</div>', '''<div class="related-list">
        <a class="related-link" href="/blog/blokus-complete-analysis.html">ブロックス・デュオを計算で調べた</a>
        <a class="related-link" href="/blog/sugoroku-complete-analysis.html">すごろくは、先に振る人が有利か</a>
        <a class="related-link" href="/blog/four-player-online-boardgame.html">4人で遊べる無料オンラインゲーム</a>
      </div>''', new)
core = lambda t: re.search(r'<div class="lead">.*?<div class="author-box">', t, re.S)[0]
if '--check' in sys.argv:
    ok = core(open(OUT, encoding='utf-8').read()) == core(new); print('make-article: 記事の本文と出力が' + ('一致' if ok else '合わない')); sys.exit(not ok)
open(OUT, 'w', encoding='utf-8').write(new); print('書いた', len(core(new)))
