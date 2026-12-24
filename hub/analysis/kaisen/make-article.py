# out.txt などから記事を作る。数字は全部ここで読み込む。--check で、いまの記事と合っているかを見る
import re, sys, os, math
D = os.path.dirname(os.path.abspath(__file__)) + '/'; BLOG = D + '../../public/blog/'; OUT = BLOG + 'kaisen-complete-analysis.html'
R = {}
for f in ('out.txt', 'out_sonar.txt'):
    for l in open(D + f):
        k, *v = l.split(); R[k] = [float(x) for x in v]
sh = lambda n, ap, a, b: dict(zip(('n', 'm', 'e', 'lo', 'md', 'hi'), R[f'shots:{n}:{ap}:{a}:{b}']))
F1 = {k: 100 * R[k][1] / R[k][0] for k in ('first:8:0:0:0', 'first:8:0:3:0', 'first:8:0:3:1')}; D32, D21 = (100 * R[k][1] / R[k][0] for k in ('duel:8:0:3:2', 'duel:8:0:2:1')); G32, G21 = (int(R[k][0]) for k in ('duel:8:0:3:2', 'duel:8:0:2:1'))
SO = {k: (int(R[f'sonar:{k}'][0]), 100 * R[f'sonar:{k}'][1] / R[f'sonar:{k}'][0], 98 / math.sqrt(R[f'sonar:{k}'][0])) for k in ('0:0', '5:0', '10:0', '15:0', '5:1')}
MAP = [100 * x / R['map:8:0'][0] for x in R['map:8:0'][1:]]; CO, CE = sum(MAP[i] for i in (0, 7, 56, 63)) / 4, sum(MAP[i] for i in (27, 28, 35, 36)) / 4
NB, NM, NG = map(int, re.findall(r'\d+', open(D + 'out_crosscheck.txt').readline())); assert NG == 0
EX = {8: 65 * 12 / 13, 10: 101 * 17 / 18}; assert all(abs(sh(n, 0, 0, 0)['m'] - EX[n]) < .03 for n in EX)      # くじだけの答えは、式でも出せる
assert SO['10:0'][1] > SO['0:0'][1] + 2 and SO['0:0'][1] - SO['0:0'][2] > 50 and abs(sh(8, 0, 4, 0)['m'] - sh(8, 0, 3, 0)['m']) < .2 and sh(8, 0, 3, 1)['m'] - sh(8, 0, 3, 0)['m'] > 3
n1 = lambda x: '%.1f' % float(x); pc = lambda x: n1(x) + '%'
num = lambda x: f'<td class="card-num">{x}</td>'
def table(h, rows): return '<div class="table-wrap"><table class="card-table"><thead><tr>' + ''.join(f'<th>{x}</th>' for x in h) + '</tr></thead><tbody>' + ''.join('<tr>' + f'<td>{r[0]}</td>' + ''.join(num(x) for x in r[1:]) + '</tr>' for r in rows) + '</tbody></table></div>'
def bars(title, rows, hot):
    o = '<path d="M%.1f 0v%d" stroke="#4a3524" stroke-width="1.5" stroke-dasharray="3 3"/>' % (110 + 85, len(rows) * 32)
    for i, (l, v) in enumerate(rows):
        y = i * 32; w = 170 * v / 100
        o += f'<text x="0" y="{y+18}">{l}</text><path d="M110 {y+5}h{max(w-4,1):.1f}q4 0 4 4v10q0 4 -4 4H110z" fill="{"#1d4e79" if l in hot else "#a3bdd6"}"/><text x="{110+w+8:.1f}" y="{y+18}" font-weight="700" stroke="#fffaf0" stroke-width="4" paint-order="stroke">{v:.1f}%</text>'
    return f'<div class="info-box obfig"><p class="info-box-title">{title}</p><svg viewBox="0 0 340 {len(rows)*32}" role="img" aria-label="{title}" style="width:100%;height:auto;display:block">{o}</svg></div>'

def heatfig():
    o = ''
    for i, v in enumerate(MAP):
        x, y = i % 8 * 40, i // 8 * 40; t = (v - CO) / (CE - CO); c = [round(a + (b - a) * t) for a, b in zip((232, 241, 247), (29, 78, 121))]
        o += f'<rect x="{x+1}" y="{y+1}" width="38" height="38" rx="4" fill="rgb({c[0]},{c[1]},{c[2]})"/><text x="{x+20}" y="{y+25}" text-anchor="middle" font-weight="700" style="fill:{"#fff" if t > .45 else "#4a3524"}">{v:.0f}</text>'
    return f'<div class="info-box obfig"><p class="info-box-title">船がいる確率（8×8・4せき、単位は%）</p><svg viewBox="0 0 320 320" role="img" aria-label="マスごとの、船がいる確率。まん中ほど高い" style="width:100%;max-width:360px;height:auto;display:block;margin:0 auto">{o}</svg></div>'
A8, A10 = [sh(8, 0, a, 0) for a in range(5)], [sh(10, 0, a, 0) for a in range(5)]; E8, M8, X8 = sh(8, 0, 3, 1), sh(8, 0, 3, 2), sh(8, 0, 3, 3); E10 = sh(10, 0, 3, 1); AP = sh(8, 1, 3, 0)
NAME = ['ぜんぶくじ', '当たったら、となりを撃つ', '1つおき＋のばす', '置ける数をかぞえる']
LEAD = f'海にかくれた船を、少ない発数で全部見つけるには、どう撃てばよいのでしょう。4つの撃ちかたを、合わせて数百万回ためしました。8×8の海では、くじだけなら平均{n1(A8[0]["m"])}発。<strong>「船が置ける場所の数」をかぞえて撃つと、{n1(A8[3]["m"])}発で終わります。</strong>船のかくしかたと、ソナーを使うころ合いも調べました。'
H2 = [('kotae', '先に答え'), ('senko', 'これまでの研究で分かっていたこと'), ('uchi', '4つの撃ちかたをくらべる'), ('doko', '最初は、まん中を撃つ'), ('kazoe', '「かぞえる」を手でまねする'), ('kakushi', '船は、どこにかくすか'), ('sonar', 'ソナーは、10発ほど撃ってから'), ('saki', '先に撃つ人は有利か'), ('data', '計算の方法と検算')]
h = lambda i: f'<h2 id="{i}">{dict(H2)[i]}</h2>'
body = f'''
{h('kotae')}
<div class="info-box"><p class="info-box-title">この記事で分かること</p><ul>
<li><strong>はじめは、まん中の近くを1つおきに撃つ。</strong>船がいる確率は、角の{pc(CO)}に対して、まん中は{pc(CE)}です。</li>
<li><strong>当たったら、となりを撃つ。2つ並んだら、その先へのばす。</strong>これだけで、発数はくじの6割弱まで減ります。</li>
<li><strong>船をかくすなら、ふちが見つかりにくい。</strong>まん中を先に撃つ相手には、平均{n1(E8['m'] - A8[3]['m'])}発ぶん長く逃げられました。</li>
<li><strong>ソナーは、10発ほど撃ってから使うのが得です。</strong></li></ul></div>

{h('senko')}
<p>紙とえんぴつで遊ばれてきた海戦ゲームは、数学の題材としても人気があります。</p>
<ul><li>アメリカの学会誌の<a href="https://pubsonline.informs.org/do/10.1287/LYTX.2015.01.14/full/">2015年の記事</a>は、最初の当たりを見つける撃ちかたを調べ、2マスとばしの模様がよさそうだとしています。ただし、2マスの船を見のがすことがあります。</li>
<li><a href="https://arxiv.org/abs/2004.07354">2020年の論文</a>は、船の形が分かっているとき、最悪でも何回のはずれでしずめられるかを、数学として調べたものです。</li></ul>
<p>どちらも、船が何せきもある対戦そのものを解いたわけではありません。そこで、このサイトのルール（8×8に4せき、10×10に5せき）で計算しました。</p>

{h('uchi')}
<ul><li><b>ぜんぶくじ</b> … 撃っていないマスから、でたらめに選ぶ</li><li><b>当たったら、となりを撃つ</b> … 当たるまではくじ</li><li><b>1つおき＋のばす</b> … 市松もようの片方の色だけを撃ち、当たりが2つ並んだら、その先を撃つ</li><li><b>置ける数をかぞえる</b> … 残っている船の置きかたを全部ならべ、いちばん多く重なるマスを撃つ</li></ul>
<h3>8×8（船は12マス）</h3>
{table(['撃ちかた', '平均', '早い1割', 'まん中', '遅い1割'], [[NAME[i], n1(A8[i]['m']) + '発'] + [f"{A8[i][k]:.0f}発" for k in ('lo', 'md', 'hi')] for i in range(4)])}
<h3>10×10（船は17マス）</h3>
{table(['撃ちかた', '平均', '早い1割', 'まん中', '遅い1割'], [[NAME[i], n1(A10[i]['m']) + '発'] + [f"{A10[i][k]:.0f}発" for k in ('lo', 'md', 'hi')] for i in range(4)])}
<p>いちばん大きく減るのは、<strong>当たったあとに、となりを撃つ</strong>ところです。2マスの船でも、市松もようのどちらかの色には必ずかかるので、1つおきに撃っても見のがしはありません。</p>
<p>もっと細かい方法もためしました。いままでの当たりとはずれに合う船のならびを、くじで300通り作り、重なりを数えるやりかたです。結果は{n1(A8[4]['m'])}発で、「置ける数をかぞえる」と変わりません。1せきずつ数える簡単な方法で、十分ということです。</p>
<p>交代で1発ずつ撃つ対戦でも確かめました。「かぞえる」は「1つおき」に{pc(D32)}（{G32:,}局）、「1つおき」は「となりを撃つ」に{pc(D21)}（{G21:,}局）勝ちます。発数の差のわりに、勝率の差は小さめです。運の大きいゲームだと分かります。</p>

{h('doko')}
<p>船をくじでならべたとき、それぞれのマスに船がいる確率です。</p>
{heatfig()}
<p>角に置ける向きは、たてとよこの1通りずつしかありません。まん中のマスには、左右にも上下にもずらした置きかたがあります。だから、まん中ほど船がいやすくなります。</p>

{h('kazoe')}
<p>人が全部を数えるのは大変ですが、考えかたはまねできます。</p>
<ol><li>残っている船のうち、いちばん長いものを考えます。</li><li>はずれのあいだに、その船が入るすき間があるかを見ます。</li><li>入らないすき間は、あとまわし。広く空いたところの、まん中を撃ちます。</li></ol>
<p>たとえば4マスの船が残っているなら、よこにもたてにも3マスしか空いていない場所に、その船はいません。はずれは「いない場所」を教えてくれる、大事な手がかりです。</p>

{h('kakushi')}
<p>「かぞえる」相手に、かくしかたを変えて、何発もちこたえるかを比べました。</p>
{table(['かくしかた（8×8）', '見つかるまで'], [['くじ', n1(A8[3]['m']) + '発'], ['全部の船を、ふちにそわせる', n1(E8['m']) + '発'], ['船を、まん中に集める', n1(M8['m']) + '発'], ['船どうしを、くっつけない', n1(X8['m']) + '発']])}
<p>ふちにそわせると長もちします。10×10でも、{n1(A10[3]['m'])}発が{n1(E10['m'])}発にのびました。ただし、これは<strong>相手が、あなたのくせを知らないとき</strong>の話です。毎回ふちに置けば、相手もふちから撃ってきます。ふちに多めに置きつつ、1せきは内がわに混ぜるくらいがよさそうです。どう混ぜるのが最善かは、計算していません。</p>
<p>設定の「船どうしを離す」を入れると、見つける側が楽になり、平均{n1(AP['m'])}発で終わります。しずめた船のまわりを、撃たなくてすむからです。</p>

{h('sonar')}
<p>ソナーは、このサイトで足したルールです。1回だけ、撃つかわりに、3×3の中に船のマスがいくつあるかを聞けます。使わない相手と、1発ずつの交代で対戦させました。どちらも撃ちかたは同じです。</p>
{table(['使うころ合い', '対局数', '使った側の勝率', '誤差'], [[l, f'{SO[k][0]:,}', pc(SO[k][1]), '±' + n1(SO[k][2])] for l, k in (('1発目のかわりに', '0:0'), ('5発撃ったあと', '5:0'), ('10発撃ったあと', '10:0'), ('15発撃ったあと', '15:0'))])}
<p>いつ使っても、1番ぶんの損より、得のほうが上でした。いちばん最初に使うより、<strong>はずれがたまって、候補がしぼれてきたころ</strong>のほうが役に立ちます。10発と15発の差は、誤差のうちです。</p>
<p class="knote">当たりが途中の船があるときは、ソナーよりも、続きを撃つほうを先にしています。</p>

{h('saki')}
{table(['撃ちかたとルール', '先に撃つ人の勝率'], [['2人ともくじ・1発ずつ', pc(F1['first:8:0:0:0'])], ['2人ともかぞえる・1発ずつ', pc(F1['first:8:0:3:0'])], ['2人ともかぞえる・当たったらもう1発', pc(F1['first:8:0:3:1'])]])}
<p>先に撃つ人が少し有利です。1発ぶん早いだけなので、大きな差にはなりません。「当たったらもう1発」のルールを入れても、ほとんど同じでした。</p>

{h('data')}
<div class="info-box"><p class="info-box-title">確かめたこと</p><ul>
<li><b>式との一致。</b>「ぜんぶくじ」の平均は、式でも出せます。8×8なら65×12÷13で{n1(EX[8])}発、10×10なら101×17÷18で{n1(EX[10])}発。ためした平均も、{n1(A8[0]['m'])}発と{n1(A10[0]['m'])}発でした。</li>
<li><b>数えかたの一致。</b>計算用のプログラムと、ゲーム本体のCPUで、途中の盤{NB:,}枚の全部のマスについて、かぞえた値をくらべました。{NM:,}マスで、食いちがいは0です。</li>
<li><b>ためした回数。</b>8×8の「かぞえる」は{A8[3]['n']:,.0f}回、10×10は{A10[3]['n']:,.0f}回です。</li></ul></div>
<p>「かぞえる」が、いちばん良い撃ちかただと証明できたわけではありません。CPU「つよい」は、この方法で撃ちます。</p>
<h3>計算に使ったもの</h3>
<ul><li><code>hub/analysis/kaisen/ks.h</code>・<code>main.c</code> — 撃ちかたとかくしかたの比較</li><li><code>hub/analysis/kaisen/sonar.cjs</code> — ソナーの対戦（ゲーム本体のルールを使用）</li><li><code>hub/analysis/kaisen/crosscheck.cjs</code> — ゲーム本体との照合</li></ul>
<a href="/games/kaisen" class="cta">海戦ゲームであそぶ<span class="cta-sub">無料・登録不要。CPU3段階とオンライン対戦</span></a>
'''
toc = '<div class="toc"><p class="toc-title">この記事の内容</p><ol>' + ''.join(f'<li><a href="#{i}">{t}</a></li>' for i, t in H2) + '</ol></div>'
TITLE = '海戦ゲームの必勝法｜何発で全部見つかるかを計算した'
DESC = '海戦ゲームの撃ちかた4種類を、計算でくらべました。船がいやすいマスの地図、当たったあとの撃ちかた、船のかくしかた、ソナーを使うころ合い、先に撃つ人の有利を、数字で説明します。'
src = open(BLOG + 'sevens-complete-analysis.html', encoding='utf-8').read()
def sub(p, r, s): n, k = re.subn(p, lambda m: r, s, count=1, flags=re.S); assert k == 1, p; return n
new = src.replace('sevens-complete-analysis.html', 'kaisen-complete-analysis.html').replace('https://boardgamecat.com/games/sevens', 'https://boardgamecat.com/games/kaisen').replace('"name": "7並べ"', '"name": "海戦ゲーム"').replace('2026-12-23', '2026-12-24').replace('2026.12.23', '2026.12.24')
new = sub(r'<title>.*?</title>', f'<title>{TITLE} - ボドゲ広場</title>', new)
for k in ('name="description"', 'property="og:description"'): new = sub(rf'<meta {k} content=".*?"', f'<meta {k} content="{DESC}"', new)
new = sub(r'<meta property="og:title" content=".*?"', f'<meta property="og:title" content="{TITLE} - ボドゲ広場"', new)
new = sub(r'"headline": ".*?"', f'"headline": "{TITLE}"', new); new = sub(r'"description": ".*?"', f'"description": "{DESC}"', new)
new = re.sub(r'<!-- breadcrumb-jsonld -->.*?<!-- /breadcrumb-jsonld -->', '', new, flags=re.S)
new = sub(r'<span class="current-bc">.*?</span>', '<span class="current-bc">海戦ゲームの必勝法</span>', new)
new = sub(r'<h1>.*?</h1>', '<h1>海戦ゲームの必勝法<br>何発で全部見つかるかを計算した</h1>', new)
new = sub(r'<div class="lead">.*?(?=\s*<div class="author-box">)', f'<div class="lead">{LEAD}</div>\n{toc}\n{body}', new)
new = sub(r'<div class="related-list">.*?</div>', '''<div class="related-list">
        <a class="related-link" href="/blog/minesweeper-complete-analysis.html">マインスイーパを計算で調べた</a>
        <a class="related-link" href="/blog/shimabiraki-complete-analysis.html">しまびらきを計算した</a>
        <a class="related-link" href="/blog/obake-complete-analysis.html">おばけ合戦を計算した</a>
      </div>''', new)
core = lambda t: re.search(r'<div class="lead">.*?<div class="author-box">', t, re.S)[0]
if '--check' in sys.argv:
    ok = core(open(OUT, encoding='utf-8').read()) == core(new); print('make-article: 記事の本文と出力が' + ('一致' if ok else '合わない')); sys.exit(not ok)
open(OUT, 'w', encoding='utf-8').write(new); print('書いた', len(core(new)))
