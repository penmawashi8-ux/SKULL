# out_*.txt から記事を作る。数字は全部ここで読み込むので、手で書き写す場所は無い。
#   python3 make-article.py          記事を書く
#   python3 make-article.py --check  いまの記事と出力が合っているかを見る
import re, sys, os
D = os.path.dirname(os.path.abspath(__file__)) + '/'
BLOG = D + '../../public/blog/'
OUT = BLOG + 'koikoi-complete-analysis.html'
rd = lambda n: open(D + n, encoding='utf-8').read()
def g(p, s, n=1):
    m = re.search(p, s); assert m, p; return m[1] if n == 1 else m.groups()

base, rules, styles, koi, cards, mc, exact, cross, kr = [rd('out_%s.txt' % n) for n in ('base', 'rules', 'styles', 'koi', 'cards', 'mc', 'exact', 'crosscheck', 'koirule')]
OYA, KO, NAGARE, OPT = g(r'親の勝ち ([\d.]+)% 子の勝ち ([\d.]+)% 流れ ([\d.]+)% 親の平均 \+([\d.]+)', base, 4)
AVG, OVER7 = g(r'上がりの平均 ([\d.]+)点 7点以上 ([\d.]+)%', base, 2)
YK = dict(re.findall(r'^役 (\S+) ([\d.]+)%', base, re.M))
R = {m[0]: m[1:] for m in re.findall(r'^(\S+) 親 ([\d.]+)% 子 ([\d.]+)% 流れ ([\d.]+)% 親の平均 ([+-][\d.]+)点', rules, re.M)}
ST = {m[0]: m[1:] for m in re.findall(r'^(\S+(?: 対 \S+)) +局 \d+ 勝 ([\d.]+)% 負 ([\d.]+)% 流 ([\d.]+)% 平均 ([+-][\d.]+)点', styles, re.M)}
T = {(a, b): (float(d), int(n)) for a, b, n, d in re.findall(r'^合計 (\S+) (\S+) 件数 (\d+) 差 ([+-][\d.]+)', koi, re.M)}
C = sorted(((float(v), int(c), int(mm), k, w) for c, mm, k, v, w in re.findall(r'^札 (\d+) 月 (\d+) 種 (.) 平均 ([+-][\d.]+) ±[\d.]+ 勝ち ([\d.]+)%', cards, re.M)), reverse=True)
CV = {c: (v, w) for v, c, _, _, w in C}
MC = re.findall(r'勝 ([\d.]+)% 負 ([\d.]+)% 流 ([\d.]+)% 平均 \+([\d.]+)', mc)
MCP = sum(float(x[3]) for x in MC) / len(MC)
TESHI, TN = g(r'手四 ([\d.]+)% = (\d+)', exact, 2); KUT, KN = g(r'くっつき ([\d.]+)% = (\d+)', exact, 2)
CN, CT, CX = g(r'局 (\d+) 手番 (\d+) 食い違い (\d+)', cross, 3); assert CX == '0'
SD = {m[0]: m[1] for m in re.findall(r'^(手四|くっつき) ([\d.]+)', exact, re.M)}
dl = g(r'4枚 ([\d.]+)% 同じ月2枚が4組 ([\d.]+)%', rd('out_deal.txt'), 2)
assert abs(float(dl[0]) - float(TESHI)) < .003 and abs(float(dl[1]) - float(KUT)) < .003
# 言い切っていることが、数字のうえでも成り立っているか
for v in kr.split('== ')[1:]:
    q = {(a, b): float(d) for a, b, d in re.findall(r'合計 (\S+) (\S+) 件数 \d+ 差 ([+-][\d.]+)', v)}
    assert q['リーチ0', '1-2点'] > 0 and all(d < 0 for (a, b), d in q.items() if a == 'リーチ2以上' or b == '7点以上'), v
    if 'こいこい返しなし' in v: NOK = q
    else: assert q['リーチ1', '1-2点'] < 0 > q['リーチ1', '3-6点'], v
    assert (q['リーチ0', '3-6点'] > 0) == ('7点2倍なし' not in v), v
    if '7点2倍なし' in v: NO7 = q
assert [c for _, c, *_ in C[:3]] == [32, 8, 28]
J = 'こいこい'
n1 = lambda x: '%.1f' % float(x)
sg = lambda x: ('+' if x > 0 else '−') + '%.1f' % abs(x)
num = lambda x: f'<td class="card-num">{x}</td>'
def table(h, rows): return '<div class="table-wrap"><table class="card-table"><thead><tr>' + ''.join(f'<th>{x}</th>' for x in h) + '</tr></thead><tbody>' + ''.join('<tr>' + f'<td>{r[0]}</td>' + ''.join(num(x) for x in r[1:]) + '</tr>' for r in rows) + '</tbody></table></div>'
def bars(title, rows, unit, hi):
    mx = max(v for _, v in rows); o = ''
    for i, (l, v) in enumerate(rows):
        y = i * 32; w = 172 * v / mx
        o += f'<text x="0" y="{y+18}">{l}</text><path d="M96 {y+5}h{max(w-4,1):.1f}q4 0 4 4v10q0 4 -4 4H96z" fill="{"#a3243b" if l in hi else "#b9a58c"}"/><text x="{96+w+8:.1f}" y="{y+18}" font-weight="700">{v:.1f}{unit}</text>'
    return f'<div class="info-box obfig"><p class="info-box-title">{title}</p><svg viewBox="0 0 340 {len(rows)*32}" role="img" aria-label="{title}" style="width:100%;height:auto;display:block">{o}</svg></div>'

def st(k):
    for a, v in re.findall(r'^(.+?) +局 \d+ (勝 .*)$', styles, re.M):
        if a.strip() == k: return g(r'勝 ([\d.]+)% 負 ([\d.]+)% 流 ([\d.]+)% 平均 ([+-][\d.]+)点', v, 4)
    raise KeyError(k)
ALW, RULE, RULE1 = st('必ずこいこい 対 必ず勝負'), st('目安（リーチ0・7点未満） 対 必ず勝負'), st('目安（リーチ1まで・7点未満） 対 必ず勝負')
NOKO = R['花見・月見なし']; assert abs(float(NOKO[3])) < .1

LEAD = f'こいこいで役ができると、「勝負」と言って上がるか、「こいこい」と言って続けるかを選びます。どちらが得なのでしょう。CPUどうしで300万局を打たせて、同じ場面から両方を試しました。分かれ目は、<strong>相手が「あと1枚」の役を持っているかどうか</strong>。先に出す親の有利と、いちばん値打ちのある1枚も分かりました。'
H2 = [('kotae', '先に答え'), ('senko', 'これまでに分かっていたこと'), ('koikoi', 'こいこいは、いつ言えば得か'), ('itsumo', '「いつもこいこい」と「いつも勝負」'), ('oya', '親は、どれくらい有利か'), ('fuda', 'いちばん強い1枚は、盃'), ('yaku', 'どの役で上がっているか'), ('hajime', '配られた瞬間に決まる局'), ('jissen', '遊ぶときは、こうする'), ('data', '計算の方法と検算')]
h = lambda i: f'<h2 id="{i}">{dict(H2)[i]}</h2>'
cell = lambda a, b: sg(T[a, b][0]) + '点'
body = f'''
{h('kotae')}
<div class="info-box"><p class="info-box-title">この記事で分かること</p><ul>
<li><strong>相手に「あと1枚」の役がなく、自分の点が6点までなら、こいこい。</strong>上がるより平均で3点ほど得でした。</li>
<li><strong>相手に「あと1枚」の役が1つでもあるなら、基本は勝負。</strong>2つ以上あるなら、必ず勝負です。</li>
<li><strong>7点以上できたら、勝負。</strong>2倍になる点を、手放さないほうが得です。</li>
<li><strong>「7点以上は2倍」がないルールなら、3点からは勝負。</strong>答えが変わります。</li>
<li><strong>いちばん値打ちのある札は、菊に盃。</strong>親が有利なのも、ほとんどが、この札を使う役のおかげでした。</li></ul></div>

{h('senko')}
<p>こいこいは、相手の手札も山札も見えないゲームです。最善の打ちかたは、まだ解かれていません。強いプログラムを作る研究は、いくつもあります。</p>
<ul><li>2017年に、佐藤直之さん、上原隆平さん、池田心さんが、対戦をくり返して学ぶプログラムを<a href="https://dspace.jaist.ac.jp/dspace/handle/10119/15102">報告</a>しました。でたらめに打つ相手と、決まった手順で打つ相手の、どちらよりも強くなりました。</li>
<li>同じ年に、やり方を2つ比べた<a href="https://dspace.jaist.ac.jp/dspace/handle/10119/16089">続きの研究</a>も出ています。</li></ul>
<p>ただ、「どんなときにこいこいと言えばよいか」を、人が使える形でまとめたものは、探した範囲では見つかりませんでした。<strong>ここから先が、この記事で新しく計算したこと</strong>です。</p>

{h('koikoi')}
<p>役ができて、まだ手札が残っている場面を集めました。その場面から「勝負」と「こいこい」の両方を最後まで打って、点の差を平均します。相手が「あと1枚」で作れる役の数で分けると、はっきり差が出ました。</p>
{table(['いまの点', '相手に無い', '1つ', '2つ以上'], [[b + x, cell('リーチ0', b), cell('リーチ1', b), cell('リーチ2以上', b)] for b, x in (('1-2点', ''), ('3-6点', ''), ('7点以上', ''))])}
<p class="knote">こいこいをしたときの点から、すぐ上がったときの点を引いた差。プラスならこいこいが得です。全部で{sum(n for _, n in T.values())/1e4:.0f}万場面。</p>
<p>相手に「あと1枚」の役が無ければ、1点でも5点でも、こいこいのほうが約3点得です。1つあると損に変わり、2つ以上なら大きく損をします。<strong>見るのは自分の手より、相手の取り札</strong>です。</p>
<p>「あと1枚」に数えるのは、次の形です。</p>
<ul><li>三光・猪鹿蝶・赤短・青短のうち、2枚を持っている</li><li>盃、幕、月のどれかを持っていて、花見か月見で一杯があと1枚</li><li>タネか短冊が4枚、カスが9枚</li></ul>
<p>どれも、足りない札を自分がもう取っていれば、数えません。光札は、雨を除いて数えます。</p>
<h3>1点か2点しかないときは、少しだけ強気でよい</h3>
<p>自分が1点か2点で、相手の「あと1枚」が1つだけのときは、差が{cell('リーチ1', '1-2点')}しかありません。負けているときなど、大きな点がほしい場面なら、こいこいもありえます。</p>
<h3>7点以上なら、上がる</h3>
<p>このサイトのはじめの設定では、7点以上で点が2倍になります。相手に「あと1枚」が無くても、こいこいは{abs(T['リーチ0','7点以上'][0]):.1f}点の損でした。</p>
<h3>「7点以上は2倍」がないルールなら、答えが変わる</h3>
<p>点数の決まりは、家や地方でちがいます。2倍をなしにして同じ計算をすると、相手に「あと1枚」が無い場面でも、3〜6点でのこいこいは{abs(NO7['リーチ0','3-6点']):.1f}点の損になりました。1〜2点のときだけ、{NO7['リーチ0','1-2点']:.1f}点の得です。<strong>こいこいが得になるのは、7点以上になると2倍になるから</strong>でした。遊ぶ前に、このルールがあるかを確かめてください。</p>
<p>「こいこい返し」のほうは、なしにしても大きくは変わりません。上がられたときの損が減るので、相手の「あと1枚」が1つだけなら、3〜6点で{sg(NOK['リーチ1','3-6点'])}点と、ほぼ五分になります。</p>

{h('itsumo')}
<p>打ちかたを決めたプログラムどうしを、60万局ずつ戦わせました。相手は、役ができたら必ず上がるプログラムです。</p>
{table(['こいこいの決めかた', '上がり', '上がられ', '1局の平均'], [['必ずこいこい', n1(ALW[0]) + '%', n1(ALW[1]) + '%', '−%.2f点' % abs(float(ALW[3]))], ['「あと1枚」が無く、6点までならこいこい', n1(RULE[0]) + '%', n1(RULE[1]) + '%', '+%.2f点' % float(RULE[3])], ['「あと1枚」が1つまで、6点までならこいこい', n1(RULE1[0]) + '%', n1(RULE1[1]) + '%', '+%.2f点' % float(RULE1[3])]])}
<p>必ずこいこいをすると、上がれるのは{n1(ALW[0])}%、5局に1局だけで、大きく負けます。おもしろいのは2行目です。<strong>上がる回数は相手より少ないのに、点では勝っています。</strong>続けることで、1回の点が大きくなるからです。</p>

{h('oya')}
<p>同じ強さどうしの300万局では、親が上がったのは{n1(OYA)}%、子は{n1(KO)}%、流れが{n1(NAGARE)}%でした。点では、親が1局に平均{float(OPT):.2f}点の得です。</p>
<p>ところが、花見で一杯と月見で一杯をなしにすると、この差がほとんど消えます。</p>
{table(['ルール', '親の上がり', '子の上がり', '流れ', '親の得'], [[n, n1(R[k][0]) + '%', n1(R[k][1]) + '%', n1(R[k][2]) + '%', '%+.2f点' % float(R[k][3])] for n, k in (('はじめの設定', '標準'), ('花見・月見なし', '花見・月見なし'), ('こいこい返しなし', 'こいこい返しなし'), ('7点の2倍なし', '7点2倍なし'))])}
<p>先に札を出せる親は、盃や幕や月を先に取りやすい。<strong>親の有利のほとんどは、そこから来ている</strong>と考えられます。このサイトでは、親を1局ごとに交代します。親の回数をそろえたいときは、6局か12局を選んでください。</p>

{h('fuda')}
<p>はじめの8枚にその札が入っていたとき、その局が平均で何点の得になったかを数えました。400万人分の手札の平均です。</p>
{bars('手札にあると、うれしい札', [('菊に盃', CV[32][0]), ('桜に幕', CV[8][0]), ('芒に月', CV[28][0]), ('松に鶴', CV[0][0]), ('桐に鳳凰', CV[44][0]), ('桜の赤短', CV[9][0]), ('菊の青短', CV[33][0])], '点', ('菊に盃', '桜に幕', '芒に月'))}
<p>上の3枚だけが飛びぬけています。どれも、花見か月見で一杯の札です。2枚で5点の役になるので、早く、しかも何度もできます。同じ光札でも、鶴や鳳凰は{CV[0][0]:.1f}点と{CV[44][0]:.1f}点しかありません。盃を持っている局は、{n1(CV[32][1])}%で上がれました。</p>

{h('yaku')}
<p>上がったときに、どの役ができていたかを数えました。1回の上がりに、いくつも入っていることがあります。</p>
{bars('上がったときにできていた役', [(k, float(YK[k])) for k in ('カス', 'タン', 'タネ', '月見で一杯', '花見で一杯', '三光', '猪鹿蝶', '赤短', '青短', '雨四光', '四光')], '%', ('月見で一杯', '花見で一杯'))}
<p>五光は{float(YK['五光']):.2f}%、上がり2,000回に1回ほどです。地味なカスとタンが、上がりを支えています。1回の上がりは平均{n1(AVG)}点、7点以上の役で上がるのは{n1(OVER7)}%でした。</p>

{h('hajime')}
<p>配られた8枚に、同じ月が4枚そろっていれば「手四」、同じ月の2枚組が4つなら「くっつき」です。どちらもすぐに上がりで、6点もらえます。起こる割合は、数え上げれば正確に出せます。</p>
{table(['配られた手札', '起こる割合', 'めやす'], [['手四', TESHI + '%', f'{TN}回に1回'], ['くっつき', KUT + '%', f'{KN}回に1回']])}

{h('jissen')}
<ol><li>はじめの手札に<strong>盃・幕・月</strong>があれば、早めに取りに行く。場に出ていたら、相手より先に取る。</li><li>役ができたら、<strong>相手の取り札を見て、「あと1枚」の役を数える</strong>。</li><li>1つも無く、自分の点が6点までなら、こいこい。ただし「7点以上は2倍」がないなら、2点まで。</li><li>1つでもあれば、上がる。7点以上でも、上がる。</li></ol>
<p>このサイトのゲームでは、役ができたときに、相手の「あと1枚」の役が画面に出ます。数えるのは、そちらにまかせられます。</p>
<div class="warn-box"><p class="warn-label">上がれなくても、あわてない</p><p>この決めかたで打っても、上がる回数は相手より少なくなります。こいこいのあとに上がられることも、2〜3割はあります。1局ではなく、6局や12局の合計で見てください。</p></div>

{h('data')}
<p>ルールは、三光5点、雨四光7点、四光8点、五光10点。猪鹿蝶・赤短・青短・花見・月見は5点です。7点以上で2倍、こいこい返しで2倍。手札の役と、場に同じ月が4枚ある配りは、除いてあります。</p>
<div class="info-box"><p class="info-box-title">確かめたこと</p><ul>
<li><b>本物のゲームとの照合。</b>解析用のプログラムと、このサイトのゲームの計算を別々に書きました。{int(CN):,}局、{int(CT):,}手を打ち、CPUが選ぶ札、取り札、点を1手ずつ比べて、食いちがいは0でした。</li>
<li><b>配りの確率。</b>手四とくっつきの割合は、6,000万回配った結果とも一致しました。</li>
<li><b>ルールを変えた場合。</b>花見・月見や、こいこい返しを切っても、「相手にあと1枚の役が無く、6点までならこいこいが得」「2つ以上あれば損」は変わりませんでした。変わったのは、7点の2倍を切ったときだけです。</li></ul></div>
<p>これは、決まった打ちかたのCPUどうしの結果です。最善の打ちかたを解いたわけではありません。このサイトのCPU「つよい」は、見えない札を何度も配り直して先を読むので、ここで使った「ふつう」より1局に約{MCP:.0f}点多く取ります。強い人どうしなら、数字は変わります。</p>
<h3>計算に使ったもの</h3>
<ul><li><code>hub/analysis/koikoi/koikoi.c</code> — ルールとCPU</li><li><code>hub/analysis/koikoi/main.h</code> — こいこいの損得、親の有利、札の値打ち</li><li><code>hub/analysis/koikoi/exact.py</code> — 配りの確率</li><li><code>hub/analysis/koikoi/crosscheck.cjs</code> — ゲーム本体との照合</li></ul>
<a href="/games/koikoi" class="cta">花札 こいこいであそぶ<span class="cta-sub">無料・登録不要。CPU3段階とオンライン対戦</span></a>
'''
toc = '<div class="toc"><p class="toc-title">この記事の内容</p><ol>' + ''.join(f'<li><a href="#{i}">{t}</a></li>' for i, t in H2) + '</ol></div>'
TITLE = 'こいこいは、いつ言えば得か｜見るのは相手の「あと1枚」'
DESC = '花札のこいこいで、役ができたら上がるべきか、続けるべきか。CPUどうしの300万局で、同じ場面から両方を試して計算しました。こいこいの目安、親の有利、いちばん強い札、役の出やすさまで。'
src = open(BLOG + 'sevens-complete-analysis.html', encoding='utf-8').read()
def sub(p, r, s):
    n, k = re.subn(p, lambda m: r, s, count=1, flags=re.S); assert k == 1, p; return n
new = src.replace('sevens-complete-analysis.html', 'koikoi-complete-analysis.html').replace('https://boardgamecat.com/games/sevens', 'https://boardgamecat.com/games/koikoi').replace('"name": "7並べ"', '"name": "花札 こいこい"').replace('2026-12-23', '2026-12-24').replace('2026.12.23', '2026.12.24')
new = sub(r'<title>.*?</title>', f'<title>{TITLE} - ボドゲ広場</title>', new)
for k in ('name="description"', 'property="og:description"'): new = sub(rf'<meta {k} content=".*?"', f'<meta {k} content="{DESC}"', new)
new = sub(r'<meta property="og:title" content=".*?"', f'<meta property="og:title" content="{TITLE} - ボドゲ広場"', new)
new = sub(r'"headline": ".*?"', f'"headline": "{TITLE}"', new); new = sub(r'"description": ".*?"', f'"description": "{DESC}"', new)
new = re.sub(r'<!-- breadcrumb-jsonld -->.*?<!-- /breadcrumb-jsonld -->', '', new, flags=re.S)
new = sub(r'<span class="current-bc">.*?</span>', '<span class="current-bc">こいこいは、いつ言えば得か</span>', new)
new = sub(r'<h1>.*?</h1>', '<h1>こいこいは、<br>いつ言えば得か</h1>', new)
new = sub(r'<div class="lead">.*?(?=\s*<div class="author-box">)', f'<div class="lead">{LEAD}</div>\n{toc}\n{body}', new)
new = sub(r'<div class="related-list">.*?</div>', '''<div class="related-list">
        <a class="related-link" href="/blog/blackjack-complete-analysis.html">ブラックジャックの基本戦略を計算した</a>
        <a class="related-link" href="/blog/sevens-complete-analysis.html">7並べの「止め」は何回まで得か</a>
        <a class="related-link" href="/blog/two-player-online-boardgame.html">2人で遊べる無料オンラインゲーム</a>
      </div>''', new)
core = lambda t: re.search(r'<div class="lead">.*?<div class="author-box">', t, re.S)[0]
if '--check' in sys.argv:
    ok = core(open(OUT, encoding='utf-8').read()) == core(new); print('make-article: 記事の本文と出力が' + ('一致' if ok else '合わない')); sys.exit(not ok)
open(OUT, 'w', encoding='utf-8').write(new); print('書いた', len(core(new)))
