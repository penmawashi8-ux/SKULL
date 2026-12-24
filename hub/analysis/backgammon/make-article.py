# out.txt から記事を作る。数字は全部ここで読み込む。--check で、いまの記事と合っているかを見る
import re, sys, os, math
D = os.path.dirname(os.path.abspath(__file__)) + '/'; BLOG = D + '../../public/blog/'; OUT = BLOG + 'backgammon-complete-analysis.html'
SE, RC, PL, OP = [0] * 7, [0] * 122, {}, {}
for l in open(D + 'out.txt'):
    if l[:4] == 'self': SE = [x + int(y) for x, y in zip(SE, l.split()[1:])]
    elif l[:4] == 'race': RC = [x + int(y) for x, y in zip(RC, l.split()[1:])]
    elif l[:4] == 'plan': k, *v = l.split(); PL[k[5]] = list(map(int, v))
    elif l[:4] == 'open':
        h, *c = l.split('|'); k, n = h.split(); L = []
        for x in c:
            m1, m2, e, er = x.split(); (a, b), (p, q) = (tuple(map(int, m.split('/'))) for m in (m1, m2)); L.append((f'{a}/{q}' if b == p and a != p else f'{p}/{b}' if q == a else ' '.join(sorted((m1, m2), key=lambda z: -int(z.split('/')[0]))), float(e), float(er)))
        OP[k[5:]] = (int(n), sorted(L, key=lambda t: -t[1]))
G, W, GA, BK, PLY, HT, PT = SE; race = lambda lo, hi: 100 * sum(RC[2 * (i + 30) + 1] for i in range(lo, hi + 1)) / sum(RC[2 * (i + 30)] for i in range(lo, hi + 1))
plan = lambda k: (PL[k][0], 100 * PL[k][1] / PL[k][0], -PL[k][2] / PL[k][0])
CK = re.findall(r'[\d.]+', open(D + 'out_crosscheck.txt').readline()); assert CK[2] == '0' and float(CK[3]) < .01
# 1つだけの駒が、d 目はなれた相手に当てられる出目（36通りのうち）。あいだに、じゃまは無いものとする
def hits(d): return sum(1 for a in range(1, 7) for b in range(1, 7) if d in ({a, b, a + b} if a != b else {a, 2 * a, 3 * a, 4 * a}))
HI = {d: hits(d) for d in range(1, 13)}; assert HI[6] == 17 and HI[7] == 6
assert max(plan(k)[1] for k in 'srb') < 40 and plan('r')[1] == min(plan(k)[1] for k in 'srb')
assert len(OP) == 15 and 50.5 < 100 * W / G < 53
n1 = lambda x: '%.1f' % float(x); pc = lambda x: n1(x) + '%'
num = lambda x: f'<td class="card-num">{x}</td>'
def table(h, rows): return '<div class="table-wrap"><table class="card-table"><thead><tr>' + ''.join(f'<th>{x}</th>' for x in h) + '</tr></thead><tbody>' + ''.join('<tr>' + f'<td>{r[0]}</td>' + ''.join(num(x) for x in r[1:]) + '</tr>' for r in rows) + '</tbody></table></div>'
def bars(title, rows, hot):
    o = '<path d="M%.1f 0v%d" stroke="#4a3524" stroke-width="1.5" stroke-dasharray="3 3"/>' % (110 + 85, len(rows) * 32)
    for i, (l, v) in enumerate(rows):
        y = i * 32; w = 170 * v / 100
        o += f'<text x="0" y="{y+18}">{l}</text><path d="M110 {y+5}h{max(w-4,1):.1f}q4 0 4 4v10q0 4 -4 4H110z" fill="{"#7d2430" if l in hot else "#d3a29f"}"/><text x="{110+w+8:.1f}" y="{y+18}" font-weight="700" stroke="#fffaf0" stroke-width="4" paint-order="stroke">{v:.1f}%</text>'
    return f'<div class="info-box obfig"><p class="info-box-title">{title}</p><svg viewBox="0 0 340 {len(rows)*32}" role="img" aria-label="{title}" style="width:100%;height:auto;display:block">{o}</svg></div>'

def line():
    lo, hi = -20, 28; X = lambda v: 34 + (v - lo) * 290 / (hi - lo); Y = lambda p: 150 - p * 1.4; o = ''
    for p in (0, 25, 50, 75, 100): o += f'<path d="M34 {Y(p):.1f}H324" stroke="#4a3524" stroke-opacity="{.5 if p == 50 else .18}" {"stroke-dasharray='3 3'" if p == 50 else ""}/><text x="28" y="{Y(p) + 4:.1f}" text-anchor="end">{p}</text>'
    for v in (-20, -10, 0, 10, 20): o += f'<text x="{X(v):.1f}" y="168" text-anchor="middle">{v:+d}</text>'.replace('+0', '0')
    P = [(v, race(v - 1, v + 1)) for v in range(lo, hi + 1, 2)]; o += '<path d="M' + 'L'.join(f'{X(v):.1f} {Y(p):.1f}' for v, p in P) + '" fill="none" stroke="#7d2430" stroke-width="3" stroke-linejoin="round"/>'
    return f'<div class="info-box obfig"><p class="info-box-title">すれちがったあとの差と、振る人の勝率（%）</p><svg viewBox="0 0 334 174" role="img" aria-label="目の差が大きいほど、振る人の勝率が上がる" style="width:100%;height:auto;display:block">{o}</svg></div>'
FI, GAM, BKG = 100 * W / G, 100 * (GA + BK) / G, 100 * BK / G; PS, PR, PB = plan('s'), plan('r'), plan('b')
KEY = sorted(OP, key=lambda k: -OP[k][1][0][1]); best, worst = KEY[0], KEY[-1]; dd = lambda k: f'{k[0]}と{k[1]}'
def row(k): L = OP[k][1]; near = [x for x in L[1:] if L[0][1] - x[1] < L[0][2] + x[2]]; return [dd(k), f'<b>{L[0][0]}</b>' + ''.join(f'<br><span style="font-weight:400">{x[0]}</span>' for x in near), f'{L[0][1]:+.2f}']
SURE = [k for k in KEY if OP[k][1][0][1] - OP[k][1][1][1] >= OP[k][1][0][2] + OP[k][1][1][2]]
LEAD = f'バックギャモンは、サイコロで進む競走です。それでも、最初の動かしかた1つで有利にも不利にもなります。自分どうしの対局で強くなったCPUを使って、最初の出目15通りの動かしかたを計算しました。<strong>先に振った人の勝率は{pc(FI)}</strong>。1つだけの駒がたたかれる確率と、競走で何マス先なら勝てるかも、表にしています。'
H2 = [('kotae', '先に答え'), ('senko', '研究で分かっていること'), ('hajime', '先に振る人は、少しだけ有利'), ('ataru', '1つだけの駒が、たたかれる確率'), ('itte', '最初の出目15通りの動かしかた'), ('sakusen', '走るだけ、逃げるだけでは勝てない'), ('race', '競走は、何マス先なら勝てるか'), ('data', '計算の方法と検算')]
h = lambda i: f'<h2 id="{i}">{dict(H2)[i]}</h2>'
body = f'''
{h('kotae')}
<div class="info-box"><p class="info-box-title">この記事で分かること</p><ul>
<li><strong>1つだけの駒は、相手から7マス以上はなす。</strong>6マスはなれた駒が当たるのは36通りのうち17通り。7マスなら6通りに減ります。</li>
<li><strong>最初の出目でいちばんうれしいのは{dd(best)}。</strong>{OP[best][1][0][0]}と動かして、大事な場所をふさぎます。</li>
<li><strong>走るだけの作戦は弱い。</strong>ふつうに打つ相手に、{pc(PR[1])}しか勝てませんでした。</li>
<li><strong>すれちがったあと、振る番で10マス先にいれば、{race(9, 11):.0f}%勝てます。</strong></li></ul></div>

{h('senko')}
<p>バックギャモンは、コンピューターの研究で大きく変わったゲームです。</p>
<ul><li>1990年代の<a href="https://en.wikipedia.org/wiki/TD-Gammon">TDギャモン</a>は、自分どうしの対局だけで強くなりました。人が正しいと思っていた手のいくつかを、くつがえしています。</li>
<li>いまの<a href="https://en.wikipedia.org/wiki/Backgammon_opening_theory">最初の手の定石</a>は、同じ形から何千回も打ってみる「ロールアウト」という計算で決められています。</li>
<li><a href="https://bkgm.com/openings/rollouts.html">ロールアウトの集計</a>では、大きく勝つ「ギャモン」が27.6%、さらに大きい「バックギャモン」が1.2%の割合で起きるとされています。</li></ul>
<p>この記事では、同じやりかたを小さな規模で試しました。使ったのは、このサイトのCPUと同じ計算です。点を倍にする「ダブリングキューブ」は入れていません。</p>

{h('hajime')}
{table(['しらべたこと', '結果'], [['先に振った人の勝率', pc(FI)], ['ギャモン以上（2点か3点）', pc(GAM)], ['うち、バックギャモン（3点）', pc(BKG)], ['1局の手数（2人合わせて）', f'{PLY / G:.0f}手'], ['1局で駒をたたく回数（2人合わせて）', f'{HT / G:.1f}回']])}
<p>{G:,}局の結果です。先に振る得は、100局打って1勝か2勝ぶんです。勝ち負けのほとんどは、そのあとの出目と動かしかたで決まります。</p>

{h('ataru')}
<p>2つのサイコロの出かたは36通り。そのうち何通りで、ちょうど1つだけの駒に届くかを数えました。1つの目で届く場合も、2つを足して届く場合も、ゾロ目で届く場合も入れています。あいだに、じゃまな場所は無いものとします。</p>
{table(['はなれた数', '当たる出目', '確率'], [[f'{d}マス', f'{HI[d]}通り', pc(100 * HI[d] / 36)] for d in range(1, 13)])}
<p>6マスまでは、近いほど安全です。<strong>7マスになると、急に当たりにくくなります。</strong>サイコロ1つでは届かなくなるからです。どうしても1つだけ残すなら、すぐ目の前か、7マス以上うしろに。ゲームで「あぶない形を教える」を入れると、いまの盤での数が出ます。</p>

{h('itte')}
<p>場所の番号は、「あと何目で盤の外に出るか」です。いちばん遠い2つの駒が24、出る手前が1。「24/18」は、24の駒を18へ動かすことを表します。下の行に並べた手は、差が計算の誤差のうちだったものです。</p>
{table(['出目', '動かしかた', '点の見込み'], [row(k) for k in KEY])}
<p>点の見込みは、その手のあと最後まで打ったときの、1局あたりの平均の点です。プラスなら自分が有利。いちばん良い{dd(best)}と、いちばん悪い{dd(worst)}では、{OP[best][1][0][1] - OP[worst][1][0][1]:.2f}点の差があります。</p>
<p>考えかたは3つにまとまります。</p>
<ol><li><b>重ねられる目は、重ねる。</b>{dd('31') if '31' in OP else '3と1'}なら5の場所、{dd('42')}なら4の場所、{dd('61')}なら7の場所に、2つそろえられます。</li><li><b>6と5は、うしろの駒を逃がす。</b>24から13まで、一気に味方の所へ届きます。</li><li><b>どちらもできない目は、うしろを少し出すか、13から次の種をおろす。</b>この2つは差が小さく、好みで選んでもかまいません。</li></ol>

{h('sakusen')}
<p>同じCPUに、くせを1つだけつけて、ふつうに打つCPUと対局させました。「走るだけ」は、うしろの駒を急いで逃がします。「たたかない」は、相手の駒に当てません。「安全第一」は、たたかれる形をとにかくさけます。</p>
{table(['くせ', '対局数', '勝率', '1局の点'], [[l, f'{x[0]:,}', pc(x[1]), f'{-x[2]:+.2f}'] for l, x in (('走るだけ', PR), ('たたかない', PB), ('安全第一', PS))])}
<p>どのくせも、大きく負けこしました。いちばん弱いのは「走るだけ」です。うしろの駒を急いで逃がすと、1つだけの駒がならんで、つぎつぎにたたかれます。相手をたたかないのも損です。たたくと、相手の進んだ目が消えるうえに、入り直しで番も使わせられます。</p>
<p>こわがって1つだけの駒を全部さけると、よい場所を取りに行けません。序盤は、たたかれても失うものが少ないので、少しくらいの危険は引き受けるほうが得です。</p>

{h('race')}
<p>2人の駒がすれちがうと、もうたたき合いは起きません。あとは、残りの目の合計が小さいほうが有利な、ただの競走です。自分の残りが50から89目のときに、振る番の人が勝つ割合を調べました。</p>
{line()}
{table(['相手との差（振る番の人から見て）', '勝率'], [[l, pc(race(a, b))] for l, a, b in (('10目おくれ', -11, -9), ('5目おくれ', -6, -4), ('同じ', -1, 1), ('5目先', 4, 6), ('10目先', 9, 11), ('15目先', 14, 16), ('20目先', 19, 21))])}
<p>サイコロ1回の平均は、ゾロ目を入れて約8目です。振る番だというだけで、その半分ほど先にいるのと同じ値打ちがあります。だから、同じ残りなら振る番の人が有利です。</p>

{h('data')}
<div class="info-box"><p class="info-box-title">確かめたこと</p><ul>
<li><b>動かしかたの一致。</b>計算用のプログラムと、ゲーム本体で、{int(CK[0]):,}局面の動かしかた{int(CK[1]):,}通りを比べました。食いちがいは{CK[2]}です。</li>
<li><b>CPUの覚えかた。</b>人の手本は使わず、CPUどうしの約90万局だけで覚えました。ギャモンの割合は、上のロールアウトの集計に近い数になっています。別の種から同じだけ覚えさせたCPUと戦わせても、ほぼ五分でした。</li>
<li><b>15通りの手。</b>それぞれ上位3つの手を、{min(v[0] for v in OP.values()):,}局以上ずつ、最後まで打って比べました。誤差は±{max(x[2] for v in OP.values() for x in v[1]):.3f}点以内です。</li></ul></div>
<p>専門のソフトほど深くは読んでいません。差の小さい手の順番は、入れかわることがあります。</p>
<h3>計算に使ったもの</h3>
<ul><li><code>hub/analysis/backgammon/train.c</code> — 自分どうしの対局で覚えるプログラム</li><li><code>hub/analysis/backgammon/main.c</code> — 最初の手・作戦・競走の計算</li><li><code>hub/analysis/backgammon/crosscheck.cjs</code> — ゲーム本体との照合</li></ul>
<a href="/games/backgammon" class="cta">バックギャモンであそぶ<span class="cta-sub">無料・登録不要。CPU4段階とオンライン対戦</span></a>
'''
toc = '<div class="toc"><p class="toc-title">この記事の内容</p><ol>' + ''.join(f'<li><a href="#{i}">{t}</a></li>' for i, t in H2) + '</ol></div>'
TITLE = 'バックギャモンの最初の一手と、当たる確率を計算した'
DESC = 'バックギャモンの最初の出目15通りの動かしかたを、最後まで打って比べました。1つだけの駒がたたかれる確率の表、先に振る人の有利、走るだけの作戦の弱さ、競走で何マス先なら勝てるかも計算しています。'
src = open(BLOG + 'sevens-complete-analysis.html', encoding='utf-8').read()
def sub(p, r, s): n, k = re.subn(p, lambda m: r, s, count=1, flags=re.S); assert k == 1, p; return n
new = src.replace('sevens-complete-analysis.html', 'backgammon-complete-analysis.html').replace('https://boardgamecat.com/games/sevens', 'https://boardgamecat.com/games/backgammon').replace('"name": "7並べ"', '"name": "バックギャモン"').replace('2026-12-23', '2026-12-24').replace('2026.12.23', '2026.12.24')
new = sub(r'<title>.*?</title>', f'<title>{TITLE} - ボドゲ広場</title>', new)
for k in ('name="description"', 'property="og:description"'): new = sub(rf'<meta {k} content=".*?"', f'<meta {k} content="{DESC}"', new)
new = sub(r'<meta property="og:title" content=".*?"', f'<meta property="og:title" content="{TITLE} - ボドゲ広場"', new)
new = sub(r'"headline": ".*?"', f'"headline": "{TITLE}"', new); new = sub(r'"description": ".*?"', f'"description": "{DESC}"', new)
new = re.sub(r'<!-- breadcrumb-jsonld -->.*?<!-- /breadcrumb-jsonld -->', '', new, flags=re.S)
new = sub(r'<span class="current-bc">.*?</span>', '<span class="current-bc">バックギャモンの最初の一手</span>', new)
new = sub(r'<h1>.*?</h1>', '<h1>バックギャモンの最初の一手と、<br>当たる確率を計算した</h1>', new)
new = sub(r'<div class="lead">.*?(?=\s*<div class="author-box">)', f'<div class="lead">{LEAD}</div>\n{toc}\n{body}', new)
new = sub(r'<div class="related-list">.*?</div>', '''<div class="related-list">
        <a class="related-link" href="/blog/yacht-complete-analysis.html">ヤッツィーを計算で調べた</a>
        <a class="related-link" href="/blog/mancala-complete-analysis.html">マンカラの必勝法を計算した</a>
        <a class="related-link" href="/blog/sugoroku-complete-analysis.html">すごろくを計算した</a>
      </div>''', new)
core = lambda t: re.search(r'<div class="lead">.*?<div class="author-box">', t, re.S)[0]
if '--check' in sys.argv:
    ok = core(open(OUT, encoding='utf-8').read()) == core(new); print('make-article: 記事の本文と出力が' + ('一致' if ok else '合わない')); sys.exit(not ok)
open(OUT, 'w', encoding='utf-8').write(new); print('書いた', len(core(new)))
