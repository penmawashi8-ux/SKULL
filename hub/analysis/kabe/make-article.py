# out_*.txt から記事を作る。数字は全部ここで読み込む。--check で、いまの記事と合っているかを見る
import re, sys, os, math
D = os.path.dirname(os.path.abspath(__file__)) + '/'; BLOG = D + '../../public/blog/'; OUT = BLOG + 'kabe-complete-analysis.html'
SV, RT, NP, CF = {}, {}, {}, {}
for l in open(D + 'out_solve.txt'):
    k, *v = l.split(); t, n, a, b = k.split(':'); key = (int(n), int(a), int(b)); v = list(map(int, v))
    if t == 'solve': SV[key], CF[int(n)], NP[key] = v[0], v[1], v[2]
    else: RT[key] = dict(zip(v[::2], v[1::2]))
PL = {}
for l in open(D + 'out_plan.txt'):
    k, *v = l.split(); v = list(map(int, v)); PL[k[5:]] = [x + y for x, y in zip(PL[k[5:]], v)] if k[5:] in PL else v
def plan(c, n=7): g, w, *_ = PL[f'{n}:-/{c}']; p = 100 * w / g; return dict(n=g, p=p, e=max(196 * math.sqrt(max(p, 1) / 100 * (1 - min(p, 99) / 100) / g), .1))
def first(n): g, w, f, d, pl, wl = PL[f'{n}:-/-']; return dict(n=g, p=100 * f / g, e=98 / math.sqrt(g), pl=pl / g, wl=wl / g)
CK = {}
for l in open(D + 'out_check.txt'): k, *v = l.split(); CK[k] = list(map(int, v))
assert CK['moves:5:3'][2] == 0 and CK['value:3:2'][3] == 0 and CK['value:4:2'][3] == 0
WORD = lambda v: {1: '先手の勝ち', -1: '後手の勝ち', 0: '引き分け'}[v]
assert all((SV[5, a, b] == 1) == (a > b) for a in range(5) for b in range(5))
assert all(SV[5, w, w] == -1 for w in range(5)) and SV[5, 5, 5] == 1 and all(SV[4, w, w] == 1 for w in range(5)) and CF[5] == 2532560
R5 = RT[5, 5, 5]; WIN5 = [m for m, v in R5.items() if v == 1]; assert WIN5 == [17]
n1 = lambda x: '%.1f' % float(x); pc = lambda x: n1(x) + '%'
num = lambda x: f'<td class="card-num">{x}</td>'
def table(h, rows): return '<div class="table-wrap"><table class="card-table"><thead><tr>' + ''.join(f'<th>{x}</th>' for x in h) + '</tr></thead><tbody>' + ''.join('<tr>' + f'<td>{r[0]}</td>' + ''.join(num(x) for x in r[1:]) + '</tr>' for r in rows) + '</tbody></table></div>'
def bars(title, rows, hot):
    o = '<path d="M%.1f 0v%d" stroke="#4a3524" stroke-width="1.5" stroke-dasharray="3 3"/>' % (110 + 85, len(rows) * 32)
    for i, (l, v) in enumerate(rows):
        y = i * 32; w = 170 * v / 100
        o += f'<text x="0" y="{y+18}">{l}</text><path d="M110 {y+5}h{max(w-4,1):.1f}q4 0 4 4v10q0 4 -4 4H110z" fill="{"#7a4b2a" if l in hot else "#cdb196"}"/><text x="{110+w+8:.1f}" y="{y+18}" font-weight="700" stroke="#fffaf0" stroke-width="4" paint-order="stroke">{v:.1f}%</text>'
    return f'<div class="info-box obfig"><p class="info-box-title">{title}</p><svg viewBox="0 0 340 {len(rows)*32}" role="img" aria-label="{title}" style="width:100%;height:auto;display:block">{o}</svg></div>'

def fig(walls, dots, cap, pawns=(22, 2)):
    o = ''.join(f'<rect x="{c % 5 * 26}" y="{c // 5 * 26}" width="22" height="22" rx="3" fill="{"#f7d9cf" if c < 5 else "#d3e2f2" if c > 19 else "#fffaf0"}" stroke="#4a3524"/>' for c in range(25))
    for m in walls:
        s, v = (m - 100) >> 1, (m & 1) + 1; x, y = s % 4 * 26, s // 4 * 26
        o += f'<rect x="{x + (0 if v == 1 else 21)}" y="{y + (21 if v == 1 else 0)}" width="{48 if v == 1 else 6}" height="{6 if v == 1 else 48}" rx="1.6" fill="#f0a93a" stroke="#4a3524"/>'
    for c in dots: o += f'<circle cx="{c % 5 * 26 + 11}" cy="{c // 5 * 26 + 11}" r="7.4" fill="none" stroke="#c8452f" stroke-width="2" stroke-dasharray="3 2.4"/>'
    for c, k in zip(pawns, ('#c8452f', '#2b6cb0')): o += f'<path transform="translate({c % 5 * 26 + 11} {c // 5 * 26 + 11})" d="M-6.4 7Q-5.6 .6 -2.6 -.6A4.3 4.3 0 1 1 2.6 -.6Q5.6 .6 6.4 7Z" fill="{k}" stroke="#4a3524" stroke-width="1.3"/>'
    return f'<div class="info-box obfig"><p class="info-box-title">{cap}</p><svg viewBox="-2 -2 130 130" role="img" aria-label="{cap}" style="width:100%;max-width:260px;height:auto;display:block;margin:0 auto">{o}</svg></div>'
mk = lambda v: {1: '先手', -1: '後手', 0: '引分'}[v]
N_, FF, HH, KK = plan('n'), plan('f'), plan('h'), plan('k'); F7, F9 = first(7), first(9); F9f, F9h, F9k = plan('f', 9), plan('h', 9), plan('k', 9)
N9 = plan('n', 9); assert min(N_['p'], FF['p'], N9['p'], F9f['p']) > 95 and HH['p'] > 75 and KK['p'] > 57 and F7['p'] + F7['e'] < 45 and abs(F9['p'] - 50) < F9['e'] and F9h['p'] < 65
LEAD = '1歩進むか、かべを1枚置くか。「かべで通せんぼ」は、運のない2人用ゲームです。いちばん小さい5×5の盤を、パソコンで最後まで計算しました。<strong>かべが1人4枚までなら後手の勝ち、5枚になると先手の勝ち</strong>です。大きい盤では、かべの使いかたを変えて対局させ、どれが強いかを数えています。'
H2 = [('kotae', '先に答え'), ('senko', 'これまでに分かっていたこと'), ('five', '5×5は、かべ4枚まで後手の勝ち'), ('hande', 'かべのハンデは、1枚で大きい'), ('hiroi', '盤の大きさで、勝つ側が変わる'), ('tsukai', 'かべは、いつ使うのがよいか'), ('hoho', '1枚の値打ちの数えかた'), ('data', '計算の方法と検算')]
h = lambda i: f'<h2 id="{i}">{dict(H2)[i]}</h2>'
tot = max(NP.values())
body = f'''
{h('kotae')}
<div class="info-box"><p class="info-box-title">この記事で分かること</p><ul>
<li><strong>5×5で、かべが1人3枚なら、後手が必ず勝てます。</strong>先手がどんな1手目を選んでも、結果は同じです。</li>
<li><strong>5枚に増やすと、先手の勝ちに入れかわります。</strong></li>
<li><strong>かべを先に使い切る人は、とても弱い。</strong>7×7の対局では、ふつうに使う人が{pc(FF['p'])}勝ちました。</li>
<li><strong>かべは、1枚で相手を2歩以上遅らせられるときに。</strong></li></ul></div>

{h('senko')}
<p>同じしくみのゲームは「コリドール」の名前で知られ、コンピューターで強い手を探す研究が続いています。</p>
<ul><li>グラント・スラットン氏は<a href="https://grantslatton.com/solving-quoridor">2026年の記事</a>で、5×5を完全に解きました。1人4枚までは後手の勝ち、それより多いと先手の勝ちです。5×5のかべの形は、全部で2,532,560通りあります。</li>
<li>ふつうに遊ばれる9×9は、まだ解かれていません。形の数が多すぎるためです。</li></ul>
<p>そこで、同じ5×5を自分たちのプログラムで解き直して、答えが合うかを確かめました。そのうえで、ハンデをつけた場合と、かべの使いかたを調べています。</p>

{h('five')}
<p>2人が最善をつくしたとき、どちらが勝つかです。</p>
{table(['1人のかべ', '勝つのは', '調べた局面（ありえない形もふくむ）'], [[f'{w}枚', WORD(SV[5, w, w]), f'{NP[5, w, w]:,}'] for w in range(6)])}
<p>かべが0枚なら、ただの競走です。まっすぐ進むと、とちゅうで向かいあい、後手が跳びこして1歩得をします。だから後手が勝ちます。4枚までは、先手がかべを使ってもこの差をひっくり返せません。</p>
<p>5枚になると、形勢が逆になります。先手の1手目は{len(R5)}通り。そのうち、勝ちにつながるのは{len(WIN5)}通りでした。</p>
<p>その1手は、<strong>まっすぐ1歩進む</strong>ことです。よこへ動いても、かべから入っても、後手に勝ちがわたります。</p>
{fig([], [17], '5枚ずつのとき、ただ1つ勝てる1手目')}
<p>スラットン氏の答えとは、枚数ごとの勝ち負けも、かべの形の数（{CF[5]:,}通り）も、ぴったり一致しました。</p>

{h('hande')}
<p>2人のかべの枚数を変えると、どうなるでしょう。5×5で、たてが先手の枚数、よこが後手の枚数です。</p>
{table(['先手＼後手'] + [f'{b}枚' for b in range(5)], [[f'{a}枚'] + [mk(SV[5, a, b]) for b in range(5)] for a in range(5)])}
<p>きれいな形になりました。0枚から4枚までの範囲では、<strong>枚数が多いほうが必ず勝ち、同じ枚数なら後手が勝ちます。</strong>1枚の差は、順番の差よりも大きいのです。</p>
<p>友達と力の差があるときは、弱いほうのかべを1枚ふやすだけで、理屈のうえでは勝ちの側に立てます。もちろん、正しく打てればの話です。</p>

{h('hiroi')}
{table(['盤', '1人のかべ', '勝つのは'], [[f'{n}×{n}', f'{w}枚', WORD(SV[n, w, w])] for n, w in ((3, 0), (3, 1), (3, 2), (4, 0), (4, 1), (4, 2), (4, 3), (4, 4))])}
<p>4×4は、いつも先手の勝ちです。4列の盤にはまん中の列が無いので、2つのコマは、となりどうしの列から向かいあいます。まっすぐ進んでもぶつからず、跳びこしの得が生まれません。先に動く人が、そのまま1歩早く着きます。3×3と、かべの少ない5×5は、まん中の列でぶつかるので後手が得をします。ゲームで選べる盤は、どれもまん中の列がある奇数の盤です。</p>
<p>大きな盤は最後まで計算できません。そこで、CPU「つよい」に近い読みで、先手と後手の勝率を数えました。7×7は先手が{pc(F7['p'])}（{F7['n']}局、誤差±{n1(F7['e'])}）、9×9は{pc(F9['p'])}（{F9['n']}局、誤差±{n1(F9['e'])}）です。7×7では後手がはっきり勝ちこしました。9×9では差が見えません。</p>

{h('tsukai')}
<p>かべの使いかたにくせをつけたCPUを、ふつうに考えるCPUと対局させました。盤は7×7（かべ6枚）と9×9（かべ10枚）、読む時間は同じです。</p>
{table(['くせ', '7×7', '9×9'], [[l, f"{pc(x['p'])}（{x['n']:,}局）", f"{pc(y['p'])}（{y['n']:,}局）"] for l, x, y in (('かべを1枚も置かない', N_, N9), ('先に全部置いてから進む', FF, F9f), ('相手が半分進むまで置かない', HH, F9h), ('最後の2枚を、相手がゴール前に来るまで残す', KK, F9k))])}
<p>数字は、<b>くせのない側</b>の勝率です。置かないのも、先に置き切るのも、ほとんど勝てません。先に置き切ると、自分が進む番がなくなるうえに、あとは相手にふさがれ放題になります。</p>
<p>「相手が半分進むまで待つ」は、7×7では大きな損でした。6歩しかない盤では、待っているうちに間に合わなくなります。9×9では差が小さく、{pc(F9h['p'])}でした。<strong>盤が広いほど、かべは急がなくてよい</strong>ということです。</p>
<p>「最後の2枚を残す」も、決まりにしてしまうと少し損です。残すこと自体は悪くありませんが、いま置くべき1枚を逃すことがあります。</p>
<p>ふつうどうしの対局では、7×7は1局{F7['pl']:.0f}手ほどで、2人合わせて{F7['wl']:.0f}枚ほどのかべが置かれました。</p>

{h('hoho')}
<p>強いCPUも、目安にしているのは簡単な引き算です。</p>
<ol><li>相手がゴールまであと何歩かを数えます。</li><li>自分があと何歩かを数えます。</li><li>かべを置いたあとの、2つの数字の変わりかたを見ます。</li></ol>
<p>かべを1枚置くと、自分は1回休みます。相手の歩数が1つのびただけなら、五分です。2つ以上のびて、自分の歩数が変わらないなら、得をしています。ゲームの画面では、かべを仮に出すとこの数字が見えるので、同じ引き算ができます。</p>
<p>もう1つ大事なのが、残りの枚数です。相手のかべが0枚なら、もうじゃまはされません。歩数で勝っていれば、そのまま走りきれます。</p>

{h('data')}
<div class="info-box"><p class="info-box-title">確かめたこと</p><ul>
<li><b>できる手の一致。</b>5×5のとちゅうの局面{CK['moves:5:3'][0]:,}個で、解くプログラムとゲーム本体の「できる手」{CK['moves:5:3'][1]:,}個を比べました。食いちがいは{CK['moves:5:3'][2]}です。</li>
<li><b>別の解きかた。</b>3×3と4×4（かべ2枚ずつ）は、ゲーム本体のルールだけを使い、ちがう方法でも解きました。4×4では{CK['value:4:2'][0]:,}局面をたどり、抜き出した{CK['value:4:2'][2]:,}個の答えが全部一致しました。</li>
<li><b>CPUの正解率。</b>5×5で、勝てる手と勝てない手がまざった局面を出し、勝てる手を選べた割合です。「ふつう」{pc(100 * CK['cpu:5:3:1'][1] / CK['cpu:5:3:1'][0])}、「つよい」{pc(100 * CK['cpu:5:3:2'][1] / CK['cpu:5:3:2'][0])}、「最強」は時間がかかるので{CK['cpu:5:3:3'][0]}局面だけためして、{CK['cpu:5:3:3'][1]}局面で正解しました。</li></ul></div>
<p>解くときは、かべが多い形から順に答えを出し、1枚少ない形へ戻っていきます。いちばん大きい計算（5枚ずつ）では、{tot:,}局面を調べました。大きな盤の数字は、CPUの読みの範囲での結果です。完全な答えではありません。</p>
<h3>計算に使ったもの</h3>
<ul><li><code>hub/analysis/kabe/solve.c</code> — 小さい盤を最後まで解くプログラム</li><li><code>hub/analysis/kabe/plan.cjs</code> — かべの使いかたの比較</li><li><code>hub/analysis/kabe/check.cjs</code> — ゲーム本体との照合と、CPUの正解率</li></ul>
<a href="/games/kabe" class="cta">かべで通せんぼであそぶ<span class="cta-sub">無料・登録不要。CPU4段階とオンライン対戦</span></a>
'''
toc = '<div class="toc"><p class="toc-title">この記事の内容</p><ol>' + ''.join(f'<li><a href="#{i}">{t}</a></li>' for i, t in H2) + '</ol></div>'
TITLE = 'かべで通せんぼを計算した｜5×5は後手の勝ち'
DESC = 'かべを置いて相手を遠回りさせるボードゲームを、5×5の盤で最後まで計算しました。かべの枚数で先手と後手のどちらが勝つか、ハンデの重さ、かべを使うころ合いを数字で説明します。'
src = open(BLOG + 'sevens-complete-analysis.html', encoding='utf-8').read()
def sub(p, r, s): n, k = re.subn(p, lambda m: r, s, count=1, flags=re.S); assert k == 1, p; return n
new = src.replace('sevens-complete-analysis.html', 'kabe-complete-analysis.html').replace('https://boardgamecat.com/games/sevens', 'https://boardgamecat.com/games/kabe').replace('"name": "7並べ"', '"name": "かべで通せんぼ"').replace('2026-12-23', '2026-12-24').replace('2026.12.23', '2026.12.24')
new = sub(r'<title>.*?</title>', f'<title>{TITLE} - ボドゲ広場</title>', new)
for k in ('name="description"', 'property="og:description"'): new = sub(rf'<meta {k} content=".*?"', f'<meta {k} content="{DESC}"', new)
new = sub(r'<meta property="og:title" content=".*?"', f'<meta property="og:title" content="{TITLE} - ボドゲ広場"', new)
new = sub(r'"headline": ".*?"', f'"headline": "{TITLE}"', new); new = sub(r'"description": ".*?"', f'"description": "{DESC}"', new)
new = re.sub(r'<!-- breadcrumb-jsonld -->.*?<!-- /breadcrumb-jsonld -->', '', new, flags=re.S)
new = sub(r'<span class="current-bc">.*?</span>', '<span class="current-bc">かべで通せんぼを計算した</span>', new)
new = sub(r'<h1>.*?</h1>', '<h1>かべで通せんぼを計算した<br>5×5は後手の勝ち</h1>', new)
new = sub(r'<div class="lead">.*?(?=\s*<div class="author-box">)', f'<div class="lead">{LEAD}</div>\n{toc}\n{body}', new)
new = sub(r'<div class="related-list">.*?</div>', '''<div class="related-list">
        <a class="related-link" href="/blog/hex-complete-analysis.html">ヘックスの必勝法を計算した</a>
        <a class="related-link" href="/blog/minishogi-complete-analysis.html">ミニ将棋は先手と後手、どちらが有利か</a>
        <a class="related-link" href="/blog/blokus-complete-analysis.html">かどつなぎを計算した</a>
      </div>''', new)
core = lambda t: re.search(r'<div class="lead">.*?<div class="author-box">', t, re.S)[0]
if '--check' in sys.argv:
    ok = core(open(OUT, encoding='utf-8').read()) == core(new); print('make-article: 記事の本文と出力が' + ('一致' if ok else '合わない')); sys.exit(not ok)
open(OUT, 'w', encoding='utf-8').write(new); print('書いた', len(core(new)))
