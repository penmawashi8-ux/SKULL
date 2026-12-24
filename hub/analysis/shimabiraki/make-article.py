# out.txt から記事を作る。数字は全部ここで読み込む。--check で、いまの記事と合っているかを見る
import re, sys, os, math, collections
D = os.path.dirname(os.path.abspath(__file__)) + '/'; BLOG = D + '../../public/blog/'; OUT = BLOG + 'shimabiraki-complete-analysis.html'
R = {}
for l in open(D + 'out.txt'):
    k, *v = l.split(); v = [float(x) for x in v]; R[k] = [a + b for a, b in zip(R[k], v)] if k in R else v
def duel(a, b): n, x, y, r = R[f'duel:20:{a}/{b}']; return dict(n=int(n), p=100 * x / n, e=98 / math.sqrt(n), r=r / n)
LV = duel('2:', '1:'); L0 = duel('1:', '0:'); G, M, SW, V = duel('2:', '2:g'), duel('2:', '2:m'), duel('2:', '2:s'), duel('2:', '2:v'); MA, BA, MB = duel('2:m', '2:a'), duel('2:b', '2:a'), duel('2:m', '2:b')
SEAT = {np: [100 * x / R[f'seat:20:{np}'][0] for x in R[f'seat:20:{np}'][1:-1]] for np in (2, 3, 4)}; RD = {np: R[f'seat:20:{np}'][-1] / R[f'seat:20:{np}'][0] for np in (2, 3, 4)}; GN = {np: int(R[f'seat:20:{np}'][0]) for np in (2, 3, 4)}
ST = {k: R[f'start:20:2:{k}'] for k in ('02', '01', '12')}; STP = {k: 100 * v[1] / v[0] for k, v in ST.items()}
n, turns, gift, hut, vil, sw, dn, near, starve = R['misc:20:2']; GIFT = 100 * gift / turns; STARVE = 100 * starve / near
GO = ['森を4つ', '山を4つ', '畑を4つ', '港を2つ', '湖のほとりを3つ', '村を3つ', '海ぞいを5つ', '6つの数字をぜんぶ']; GR = sorted(((g, 100 * R[f'goal:20:2:{i}'][2] / R[f'goal:20:2:{i}'][1]) for i, g in enumerate(GO)), key=lambda x: -x[1])
CK = [tuple(map(int, re.findall(r'\d+', l))) for l in open(D + 'out_check.txt')]; assert all(c[2] == 0 for c in CK); CG, CS = sum(c[0] for c in CK), sum(c[1] for c in CK)
assert STP['02'] > 55 and STP['01'] < 45 and STP['12'] < 45 and SW['p'] > 65 and MA['p'] - MA['e'] > 60 and BA['p'] - BA['e'] > 60 and MB['p'] + MB['e'] < 50 and abs(SEAT[2][0] - 50) < 3 and SEAT[4][0] == min(SEAT[4]) and SEAT[3][2] == max(SEAT[3])
n1 = lambda x: '%.1f' % float(x); pc = lambda x: n1(x) + '%'
num = lambda x: f'<td class="card-num">{x}</td>'
def table(h, rows): return '<div class="table-wrap"><table class="card-table"><thead><tr>' + ''.join(f'<th>{x}</th>' for x in h) + '</tr></thead><tbody>' + ''.join('<tr>' + f'<td>{r[0]}</td>' + ''.join(num(x) for x in r[1:]) + '</tr>' for r in rows) + '</tbody></table></div>'
def bars(title, rows, hot):
    o = '<path d="M%.1f 0v%d" stroke="#4a3524" stroke-width="1.5" stroke-dasharray="3 3"/>' % (110 + 85, len(rows) * 32)
    for i, (l, v) in enumerate(rows):
        y = i * 32; w = 170 * v / 100
        o += f'<text x="0" y="{y+18}">{l}</text><path d="M110 {y+5}h{max(w-4,1):.1f}q4 0 4 4v10q0 4 -4 4H110z" fill="{"#1f6680" if l in hot else "#9cc3cd"}"/><text x="{110+w+8:.1f}" y="{y+18}" font-weight="700" stroke="#fffaf0" stroke-width="4" paint-order="stroke">{v:.1f}%</text>'
    return f'<div class="info-box obfig"><p class="info-box-title">{title}</p><svg viewBox="0 0 340 {len(rows)*32}" role="img" aria-label="{title}" style="width:100%;height:auto;display:block">{o}</svg></div>'

LEAD = f'オリジナルゲーム「しまびらき」では、サイコロを2つ振って、片方をみんなに配り、もう片方を自分だけ2倍で受け取ります。どちらを配ればよいのでしょう。CPUどうしの対局で調べると、<strong>考えて選ぶ人は、くじで選ぶ人に7割ほど勝ちました</strong>。はじめの小屋の置き場所や、交換の大切さも数えています。'
H2 = [('kotae', '先に答え'), ('senko', '似たゲームで分かっていたこと'), ('dice', 'サイコロは、どちらを配るか'), ('hajime', 'はじめの小屋は、木と麦に置く'), ('shikumi', '交換・村・めあての大切さ'), ('meate', '取ると勝ちに近づくめあて'), ('junban', '先に始める人は有利か'), ('data', '計算の方法と検算')]
h = lambda i: f'<h2 id="{i}">{dict(H2)[i]}</h2>'
assert 65 < BA['p'] < 75 and 63 < MA['p'] < 72
body = f'''
{h('kotae')}
<div class="info-box"><p class="info-box-title">この記事で分かること</p><ul>
<li><strong>相手に配らないほうを選ぶ。</strong>相手の実りがいちばん少なくなるように選ぶ人は、くじで選ぶ人に{pc(BA['p'])}勝ちました。</li>
<li><strong>はじめの2つは、木と麦に1つずつ。</strong>この始めかたの勝率は{pc(STP['02'])}。石を入れると4割ほどに下がります。</li>
<li><strong>余った資源は、どんどん交換する。</strong>交換をしない人には{pc(SW['p'])}勝てました。</li>
<li><strong>2人なら、先でも後でもほぼ五分です。</strong></li></ul></div>

{h('senko')}
<p>しまびらきは、このサイトで作ったゲームです。同じルールの研究はありません。サイコロで資源を集めて建てるゲームでは、「カタン」の研究が進んでいます。</p>
<ul><li><a href="https://link.springer.com/doi/10.1007/978-3-642-12993-3_3">2009年の論文</a>は、試し打ちをくり返して手を選ぶ方法で、カタンを遊ぶプログラムを作りました。</li>
<li>その後の<a href="https://www.lamsade.dauphine.fr/~cazenave/papers/DeepCatan.pdf">研究</a>では、ニューラルネットを使う方法も試されています。</li></ul>
<p>しまびらきには、道も、資源をうばう駒も、人どうしの交換もありません。かわりに、<strong>2つの目のどちらを配るか</strong>を毎回決めます。ここから先は、このゲームのために新しく計算したことです。</p>

{h('dice')}
<p>目の選びかたを3通り用意しました。ほかの手は、どれもサイトのCPU「つよい」と同じです。2人対戦で、20点を目指します。</p>
<ul><li><b>くじ</b> … どちらを配るかを、でたらめに決める</li><li><b>自分を多く</b> … 自分の実りがいちばん多くなるほうを選ぶ</li><li><b>相手を少なく</b> … 相手の実りがいちばん少なくなるほうを選ぶ</li></ul>
{table(['対戦', '対局数', '勝率', '誤差'], [['自分を多く 対 くじ', f"{MA['n']:,}", pc(MA['p']), '±' + n1(MA['e'])], ['相手を少なく 対 くじ', f"{BA['n']:,}", pc(BA['p']), '±' + n1(BA['e'])], ['相手を少なく 対 自分を多く', f"{MB['n']:,}", pc(100 - MB['p']), '±' + n1(MB['e'])]])}
<p>どちらも、くじよりずっと強くなりました。直接くらべると、<strong>相手を少なくするほうが、わずかに上</strong>です。</p>
<p>理由は、自分の損が小さいことです。自分は、配った目からも1倍の実りをもらえます。選びかたで変わるのは、どちらを2倍にするかだけ。一方、相手は配られた目からしか実りがありません。配らなければ0です。</p>
<p>CPU「つよい」は、両方を足し引きして決めています。相手の実りに差がつく場面では、{STARVE:.0f}%で、相手に少ないほうを選んでいました。</p>

{h('hajime')}
<p>はじめに置く2つの小屋を、資源の組み合わせごとに分けて、勝率を数えました。「つよい」どうしの{GN[2]:,}局です。</p>
{bars('はじめの2つと勝率（点線が五分）', [('木と麦', STP['02']), ('木と石', STP['01']), ('石と麦', STP['12'])], ('木と麦',))}
<p>はっきり差がつきました。小屋を建てるには木と麦が要ります。始めに両方がそろっていれば、すぐに次の小屋へ進めて、その小屋がまた実りを生みます。石は、村を建てはじめる中盤になってから足せば間に合います。</p>
<p class="knote">同じ資源を2つ選ぶことは、ほとんどありませんでした。数が少ないので、図には入れていません。</p>

{h('shikumi')}
<p>1つだけ「しないこと」を決めたCPUを、ふつうの「つよい」と戦わせました。負けが多いほど、それが大切だということです。</p>
{table(['しないこと', '対局数', '「つよい」の勝率'], [['交換をしない', f"{SW['n']:,}", pc(SW['p'])], ['村を建てない', f"{V['n']:,}", pc(V['p'])], ['めあてを気にしない', f"{G['n']:,}", pc(G['p'])]])}
<p>いちばん大切なのは交換でした。「つよい」は、1局に1人あたり{sw / n / 2:.0f}回ほど交換しています。同じ資源が3つたまったら、足りないものに変えて、すぐに建てるのが良い手です。</p>
<p>サイコロを振って何も実らなかった番は、全体の{GIFT:.0f}%。そのときは好きな資源を1つもらえるので、まるまる損にはなりません。</p>

{h('meate')}
<p>めあては、毎回3つ出ます。それを取った人が、そのまま勝った割合を並べました。</p>
{table(['めあて', '取った人の勝率'], [[g, pc(p)] for g, p in GR])}
<p>上のほうは、小屋をたくさん建てないと届かないめあてです。取れたから勝ったというより、<strong>広がれた人が、めあても勝ちも取っている</strong>と読むのが正しそうです。いちばん下の「{GR[-1][0]}」は、早い者勝ちで取っても、あまり勝ちにつながっていません。</p>

{h('junban')}
{table(['人数', '対局数', '1番目', '2番目', '3番目', '4番目'], [[f'{np}人', f'{GN[np]:,}'] + [pc(x) for x in SEAT[np]] + ['—'] * (4 - np) for np in (2, 3, 4)])}
<p>2人では、ほぼ五分です。3人では最後の人が、4人では1番目以外の人が、少し勝ちやすくなりました。</p>
<p>はじめに作ったルールでは、目標の点に届いた瞬間に終わっていました。それを試すと、先に始める人が目立って有利でした。そこで、<strong>だれかが届いたら、その周の最後の人まで打って終わる</strong>ように変えています。同点のときに、あとの番の人が勝つのも、同じ理由です。</p>
<p>20点までの長さは、2人で平均{n1(RD[2])}周、4人で{n1(RD[4])}周でした。</p>

{h('data')}
<div class="info-box"><p class="info-box-title">確かめたこと</p><ul>
<li><b>ルール。</b>決まりだけを見て、別のプログラムをもう1つ書きました。{CG}局、{CS:,}手をたどり直して、できる手の数、手持ち、点、めあて、勝った人がすべて一致しました。</li>
<li><b>席のかたより。</b>勝率を比べる対局では、始める人を1局ごとに入れかえています。</li>
<li><b>誤差。</b>表の「±」は、95%の範囲です。</li></ul></div>
<p>CPUは、自分の1回の番の中だけを読んでいます。何周も先まで計画できる人なら、答えが変わるかもしれません。CPUの強さは、「つよい」が「ふつう」に{pc(LV['p'])}、「ふつう」が「よわい」に{pc(L0['p'])}勝ちます。</p>
<h3>計算に使ったもの</h3>
<ul><li><code>hub/public/play/shimabiraki/engine.js</code> — ルールとCPU（ゲーム本体と同じもの）</li><li><code>hub/analysis/shimabiraki/sim.cjs</code> — 対局と集計</li><li><code>hub/analysis/shimabiraki/check.py</code> — 別に書いたルールとの照合</li></ul>
<a href="/games/shimabiraki" class="cta">しまびらきであそぶ<span class="cta-sub">無料・登録不要。CPUと最大4人、オンライン対戦は2人</span></a>
'''
toc = '<div class="toc"><p class="toc-title">この記事の内容</p><ol>' + ''.join(f'<li><a href="#{i}">{t}</a></li>' for i, t in H2) + '</ol></div>'
TITLE = 'しまびらきを計算した｜サイコロの目は、どちらを配るか'
DESC = '島に小屋を建てるオリジナルゲーム「しまびらき」を、CPUどうしの対局で調べました。サイコロの配りかた、はじめの小屋の置き場所、交換と村の大切さ、先に始める人の有利を計算しています。'
src = open(BLOG + 'sevens-complete-analysis.html', encoding='utf-8').read()
def sub(p, r, s): n, k = re.subn(p, lambda m: r, s, count=1, flags=re.S); assert k == 1, p; return n
new = src.replace('sevens-complete-analysis.html', 'shimabiraki-complete-analysis.html').replace('https://boardgamecat.com/games/sevens', 'https://boardgamecat.com/games/shimabiraki').replace('"name": "7並べ"', '"name": "しまびらき"').replace('2026-12-23', '2026-12-24').replace('2026.12.23', '2026.12.24')
new = sub(r'<title>.*?</title>', f'<title>{TITLE} - ボドゲ広場</title>', new)
for k in ('name="description"', 'property="og:description"'): new = sub(rf'<meta {k} content=".*?"', f'<meta {k} content="{DESC}"', new)
new = sub(r'<meta property="og:title" content=".*?"', f'<meta property="og:title" content="{TITLE} - ボドゲ広場"', new)
new = sub(r'"headline": ".*?"', f'"headline": "{TITLE}"', new); new = sub(r'"description": ".*?"', f'"description": "{DESC}"', new)
new = re.sub(r'<!-- breadcrumb-jsonld -->.*?<!-- /breadcrumb-jsonld -->', '', new, flags=re.S)
new = sub(r'<span class="current-bc">.*?</span>', '<span class="current-bc">しまびらきを計算した</span>', new)
new = sub(r'<h1>.*?</h1>', '<h1>しまびらきを計算した<br>サイコロの目は、どちらを配るか</h1>', new)
new = sub(r'<div class="lead">.*?(?=\s*<div class="author-box">)', f'<div class="lead">{LEAD}</div>\n{toc}\n{body}', new)
new = sub(r'<div class="related-list">.*?</div>', '''<div class="related-list">
        <a class="related-link" href="/blog/machinami-complete-analysis.html">まちなみタイルを計算した</a>
        <a class="related-link" href="/blog/yacht-complete-analysis.html">ヤッツィーを計算で調べた</a>
        <a class="related-link" href="/blog/four-player-online-boardgame.html">4人で遊べる無料オンラインゲーム</a>
      </div>''', new)
core = lambda t: re.search(r'<div class="lead">.*?<div class="author-box">', t, re.S)[0]
if '--check' in sys.argv:
    ok = core(open(OUT, encoding='utf-8').read()) == core(new); print('make-article: 記事の本文と出力が' + ('一致' if ok else '合わない')); sys.exit(not ok)
open(OUT, 'w', encoding='utf-8').write(new); print('書いた', len(core(new)))
