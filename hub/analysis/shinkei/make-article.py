#!/usr/bin/env python3
"""記事の本文を out_*.txt と solve.py から組み立てる。数字は手で書かない。--check で食いちがいだけ見る。"""
import os, re, sys, io, contextlib
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.dont_write_bytecode = True
from solve import *
with contextlib.redirect_stdout(io.StringIO()): from seven import states
BLOG = HERE + '/../../public/blog/'; OUT = BLOG + 'shinkei-complete-analysis.html'
rd = lambda n: open(f'{HERE}/out_{n}.txt', encoding='utf-8').read()
M, SV, SM, BR, CC, PA = [rd(n) for n in ('main', 'seven', 'sim', 'brute', 'crosscheck', 'paper')]
p1 = lambda x: f'{float(x):.1f}'; c = lambda n: f'{int(n):,}'
def best(kind, n):
    m = re.search(rf'^{kind} {n} 組 先手 (\S+) 引分 (\S+) 後手 (\S+) 差 (\S+)', M, re.M); return m.groups()
def nop(kind): return re.search(rf'^{kind} 先手 (\S+) 引分 (\S+) 後手 (\S+)', M.split('パスをしない')[1], re.M).groups()
def vs(src, kind, a, b): return re.search(rf'^{kind} {a} 対 {b} 勝 (\S+) 分 (\S+) 負 (\S+)', src, re.M).groups()
def sim(kind, who, b): return re.search(rf'^{kind} {who} 対 {b} \d+局 勝 (\S+) 分 (\S+) 負 (\S+)', SM, re.M).groups()
NEWc, OLDc = '2枚目も新しい札', '2枚目は知っている札'
pn, po = vs(SV, '普通', '偶奇', NEWc), vs(SV, '普通', '偶奇', OLDc); no = vs(M, '普通', NEWc, OLDc)
qs = ['0.35', '0.65', '0.7', '0.75', '0.8', '0.85', '0.9', '0.95', '1']
ser = {m: [(lambda r: float(r[0]) - float(r[2]))(sim('普通', f'同じ記憶 記憶{q} {m}', '新しい札')) for q in qs] for m in ('知っている札', '偶奇')}
assert ser['偶奇'][4] < 0 < ser['偶奇'][5] and all(x < 0 for x in ser['知っている札'][:7]) and ser['知っている札'][8] > 0
half = sim('普通', '同じ記憶 記憶0.65 知っている札', '新しい札')
w7 = vs(M, '泥棒', NEWc, NEWc + '・7を待つ'); w7m = sim('泥棒', '7を待つ 記憶0.65', 'すぐ取る')
T = re.findall(r'^(\S+) (7以外|7) (\S+) 局面 (\d+) 取らないほうが得 (\d+)', SV, re.M)
cnt = lambda k, z: (sum(int(x[3]) for x in T if x[0] == k and x[1] == z), sum(int(x[4]) for x in T if x[0] == k and x[1] == z))
assert cnt('泥棒', '7')[1] == 0 and cnt('普通', '7以外')[1] == 0
n7, nn, nt = cnt('泥棒', '7')[0], cnt('普通', '7以外')[0], cnt('泥棒', '7以外')
bN, bB = re.search(r'検算 (\d+) 通り ちがい (\d+)', BR).groups(); assert bB == '0'
pv = re.search(r'取らなくてもよい  Table 1 の (\d+) 個 ちがい 0', PA)[1]; pm = re.search(r'Table 2 の (\d+) 個 ちがい 0', PA)[1]
xs = re.findall(r'^CPU(\S+) .*画面 (\d+)局 勝(\S+) 負\S+  写し 勝(\S+)', CC, re.M); assert len(xs) == 3 and 'JSエラー 0' in CC; xs.sort()
# 1枚目に知っている札をめくるのが、ほかのどの手より得な局面は無いか（普通、組が見えていないとき）
g = Game('win', False); f1 = 0
for st in states(False):
    if st[2]: continue
    f1 += 1; o = g.options(st); o2 = [v for k, v in o.items() if k.startswith('先に')]
    assert not o2 or g.passes(st) or max(o2) <= o['新しい札から'], st
# 早見表（枚数の差を最大にする手。論文の表と同じもの）
gg = Game('gain', False); G = {}
for n in range(2, 11):
    for k in range(0, n + 1):
        a, b, ps = gg.moves((n - k, k, 0, -1, 0, 0)); v = gg.V((n - k, k, 0, -1, 0, 0))
        G[n, k] = '全部取れる' if k == n else 'パス' if ps else '新' if b == v else '知'
def grid():
    col = {'新': '#dcebf3', '知': '#f7e0d6', 'パス': '#e6dfd2', '全部取れる': '#fffaf0'}
    h = '<div class="table-wrap"><table class="card-table kgrid"><thead><tr><th>残り</th>' + ''.join(f'<th>{k}枚</th>' for k in range(10)) + '</tr></thead><tbody>'
    for n in range(10, 1, -1):
        h += f'<tr><td>{n}組</td>' + ''.join(f'<td style="background:{col[G[n, k]]}">{"" if G[n, k] == "全部取れる" else "休" if G[n, k] == "パス" else G[n, k]}</td>' if k <= n else '<td></td>' for k in range(10)) + '</tr>'
    return h + '</tbody></table></div>'
def table(h, rows): return '<div class="table-wrap"><table class="card-table"><thead><tr>' + ''.join(f'<th>{x}</th>' for x in h) + '</tr></thead><tbody>' + ''.join('<tr>' + ''.join(f'<td{" class=\"card-num\"" if i else ""}>{x}</td>' for i, x in enumerate(r)) + '</tr>' for r in rows) + '</tbody></table></div>'
def chart():
    X = lambda q: 46 + (float(q) - .35) / .65 * 290; Y = lambda v: 20 + (20 - v) / 70 * 220
    o = '<svg viewBox="0 0 356 300" role="img" aria-label="記憶力と勝ちやすさの折れ線" style="width:100%;height:auto;display:block">'
    for v in (20, 0, -20, -40): o += f'<line x1="46" x2="342" y1="{Y(v):.1f}" y2="{Y(v):.1f}" stroke="#4a3524" stroke-opacity="{.55 if v == 0 else .13}"/><text x="40" y="{Y(v)+4:.1f}" text-anchor="end">{"+" if v > 0 else "−" if v < 0 else ""}{abs(v)}</text>'
    for q, l in (('0.35', '35%'), ('0.65', '65%'), ('0.8', '80%'), ('0.9', '90%'), ('1', '100%')): o += f'<text x="{X(q):.1f}" y="262" text-anchor="middle">{l}</text>'
    o += '<text x="194" y="286" text-anchor="middle">めくられた札を覚える確率</text>'
    for m, col in (('偶奇', '#0b7ab8'), ('知っている札', '#c2522b')):
        o += f'<polyline fill="none" stroke="{col}" stroke-width="2.5" stroke-linejoin="round" points="' + ' '.join(f'{X(q):.1f},{Y(v):.1f}' for q, v in zip(qs, ser[m])) + '"/>'
        for q, v in zip(qs, ser[m]): o += f'<circle cx="{X(q):.1f}" cy="{Y(v):.1f}" r="3.5" fill="{col}" stroke="#fffaf0" stroke-width="1.5"><title>{float(q)*100:.0f}%：{v:+.1f}</title></circle>'
    o += f'<text x="{X(.52):.1f}" y="{Y(-9):.1f}" text-anchor="middle" font-weight="700">偶数・奇数で決める</text><text x="{X(.76):.1f}" y="{Y(-33):.1f}" font-weight="700">いつも知っている札</text>'
    return o + '</svg>'
H2 = []
def h2(i, t): H2.append((i, t)); return f'<h2 id="{i}">{t}</h2>'
ZW = '<a href="https://wrap.warwick.ac.uk/60875/">Zwick と Paterson の論文</a>'
n10, t10, q10, qt = best('普通', 10), best('泥棒', 10), nop('普通'), nop('泥棒')
LEAD = f'神経衰弱は記憶力のゲームです。では、2人とも全部覚えていたら、運だけの勝負になるのでしょうか。なりません。<strong>1枚目が外れたあと、2枚目に何をめくるか</strong>で差がつきます。この問題は1991年の論文で解かれています。その結果を計算で再現したうえで、このサイトの「泥棒セブン」と、<strong>忘れることのある人どうし</strong>の場合まで調べました。'
body = f'''
{h2('kotae', '先に答え')}
<div class="info-box"><p class="info-box-title">このサイトの10組・2人の場合</p><ul>
<li><strong>ふつうの人</strong>（見た札を忘れることがある）は、1枚目が外れたら、<strong>2枚目も新しい札</strong>。</li>
<li><strong>ほとんど忘れない人どうし</strong>なら、場面によって、わざと知っている札をめくるほうが得になる。</li>
<li><strong>泥棒セブンの7は、組が見えたらすぐ取る。</strong>終盤まで残す得は、1局面もなかった。</li>
<li>先手と後手の差は、ほとんどない。</li></ul></div>

{h2('senko', 'これまでに分かっていたこと')}
<p>神経衰弱の最善手には、30年以上前からの研究があります。計算を始める前に調べたものを、先に紹介します。</p>
<ul><li><strong>1991年、{ZW}。</strong>2人とも全部覚えているとき、取る枚数の差がいちばん大きくなる打ちかたを証明しました。学術誌には1993年に載っています。</li>
<li><strong>2001〜2003年、野田明男さんの3本の論文。</strong>「2枚目も未知の札」と「2枚目は既知の札」の2つを比べ、残りの組数と知っている札の枚数の差が奇数か偶数かで使い分けるのがよい、と示しました（<a href="https://hama-med.repo.nii.ac.jp/record/213/files/kiyo17_01.pdf">3本目の論文</a>）。</li>
<li><strong>2008年、篠田正人さん。</strong>枚数の差ではなく「勝つ確率」を最大にする場合にも、パスをまぜる打ちかたが有効だと示しました（<a href="https://cir.nii.ac.jp/crid/1050855522090807168">要旨</a>）。</li>
<li><strong>2022年、荒川正幹さん。</strong>2人の場合の勝率を、36万あまりの場面について計算しています（<a href="https://cir.nii.ac.jp/crid/1050573407753517824">要旨</a>）。</li></ul>
<p>あとの2本は、要旨だけを読みました。つまり「2人とも全部覚えている、ふつうの神経衰弱」の答えは、この記事の発見ではありません。<strong>この記事で新しく計算したのは、オリジナルルールの泥棒セブンを入れた場合と、このサイトのCPUと同じ忘れかたをする場合</strong>です。</p>

{h2('riyuu', 'なぜ、わざと知っている札をめくるのか')}
<p>1枚目に新しい札をめくったら「5」でした。もう1枚の5は、まだ見えていません。2枚目の選びかたは2つあります。</p>
<ul><li><strong>新しい札</strong>：5を引き当てるかもしれません。ただし、札をもう1枚相手に見せます。それが見えている札の相方なら、相手に1組わたります。</li>
<li><strong>知っている札</strong>：この番では取れません。そのかわり、相手に新しいことを何も教えません。</li></ul>
<p>めくった札は相手も見ています。新しい札は、当たれば自分の得、外れれば<strong>相手への贈り物</strong>です。だから、知っている札をめくって何も教えずに番を終える、という手が生まれます。</p>

{h2('kisuu', '全部覚えているなら、偶数か奇数かで決まる')}
<p>論文の答えは、おどろくほど簡単です。番のはじめに、次の2つを足します。</p>
<div class="tip-box"><p class="tip-label">数えかた</p><p><strong>残りの組数 ＋ 場所を1枚だけ知っている札の枚数</strong><br>偶数なら、2枚目は<strong>知っている札</strong>。奇数なら、2枚目も<strong>新しい札</strong>。</p></div>
<p>1枚目は、いつも新しい札です。組がもう見えていれば、先に全部取ります。下の表は10組から2組までを計算したもので、横は場所を1枚だけ知っている札の枚数です。</p>
{grid()}
<p class="knote">「新」は2枚目も新しい札、「知」は2枚目に知っている札、「休」は2枚とも知っている札をめくって何も教えない手。空らんは、見えている札だけで残りを全部取れる場面か、起こらない場面です。知っている札が0枚のときは、新しい札を2枚めくるしかありません。</p>
<p>表のほとんどが、市松もようになりました。例外は、残り6組で1枚知っているときです。右上の「休」は、<strong>先に動いたほうが損をする場面</strong>で、おたがいにめくりたくありません。</p>
<p>10組で、偶数・奇数だけで2枚目を決める人（「休」は使わない）を、いつも同じ選びかたの人と戦わせると、こうなります。先手と後手は半分ずつです。</p>
{table(['対戦', '勝ち', '引き分け', '負け'], [['偶数・奇数 対 いつも新しい札'] + [p1(x) + '%' for x in pn], ['偶数・奇数 対 いつも知っている札'] + [p1(x) + '%' for x in po], ['いつも新しい札 対 いつも知っている札'] + [p1(x) + '%' for x in no]])}

{h2('wasure', 'ただし、忘れる人には当てはまらない')}
<p>ここまでは「2人とも全部覚えている」話です。人は忘れます。そこで、このサイトのCPUと同じ忘れかたで調べました。<strong>札がめくられるたびに、決まった確率で覚える。いちど覚えたら忘れない</strong>、というものです。CPUの「ふつう」は、この確率が65%です。</p>
<p>図は、いつも新しい札をめくる人を相手にしたときの「勝ち％ − 負け％」です。2人の記憶力は同じにし、組み合わせごとに10万局ずつ打たせました。0より上なら、いつも新しい札より強い打ちかたです。</p>
<div class="info-box obfig">{chart()}</div>
{table(['覚える確率', '偶数・奇数で決める', 'いつも知っている札'], [[f'{float(q)*100:.0f}%'] + [f'{ser[m][i]:+.1f}'.replace('-', '−') for m in ('偶奇', '知っている札')] for i, q in enumerate(qs)])}
<p>偶数・奇数の決まりが得になるのは、<strong>覚える確率が80%と85%のあいだより上</strong>でした。65%の人どうしだと、いつも知っている札をめくる人は{p1(half[0])}%しか勝てず、{p1(half[2])}%負けます。</p>
<p>理由は単純です。わざと知っている札をめくるのは「相手に教えない」ための手です。ところが相手がどうせ忘れるなら、教えても損は小さい。いっぽう、自分が新しい札を見る機会は確実に1回減ります。</p>
<div class="warn-box"><p class="warn-label">人の記憶とのちがい</p><p>本物の人は、時間がたつと忘れたり、場所をまちがえたりします。この計算には入れていません。境目の80〜85%という数字は、この忘れかたの場合の目安です。</p></div>

{h2('dorobo', '泥棒セブンの7は、残してはいけない')}
<p>「泥棒セブン」は、7の組を取ると、相手が取った組を1つ奪えるルールです。相手がまだ1組も取っていないと奪えません。それなら、7の場所が分かっても、相手が取るまで待つほうが得に見えます。</p>
<p>起こりうる組み合わせのうち、7が2枚とも見えている<strong>{c(n7)}局面を全部調べました。待つほうが得な局面は、0</strong>です。</p>
<p>待っているあいだに、相手が7を取れるからです。見えている札は、相手にも見えています。いつも新しい札をめくる人どうしで比べても、待つ人は{p1(w7[2])}%しか勝てず、すぐ取る人は{p1(w7[0])}%勝ちます。覚える確率が65%の人どうしでも、{p1(w7m[0])}%対{p1(w7m[2])}%で、すぐ取るほうが上でした。</p>
<p>逆に、<strong>7以外の組を取らずにおくほうが得な局面</strong>は、{c(nt[0])}局面のうち{nt[1]}局面だけ見つかりました。どれも残り3〜4組で、7がまだ1枚も見えていない終盤です。先に取っても、7で奪い返されるおそれが残るためです。ごくまれなので、ふだんは気にしなくて大丈夫です。</p>
<p>泥棒セブンなしの場合は、{c(nn)}局面のどれでも、見えている組をすぐ取って損をすることはありませんでした。</p>

{h2('sente', '先手と後手、どちらが有利か')}
<p>10組で、2人とも最善を尽くした場合です。</p>
{table(['ルール', '先手の勝ち', '引き分け', '後手の勝ち'], [['ふつう'] + [p1(x) + '%' for x in n10[:3]], ['泥棒セブン'] + [p1(x) + '%' for x in t10[:3]], ['ふつう（休む手なし）'] + [p1(x) + '%' for x in q10], ['泥棒セブン（休む手なし）'] + [p1(x) + '%' for x in qt]])}
<p>上の2行で引き分けが多いのは、2人とも「休」を続ける場面が出てくるからです。論文にならい、そこで終わりにして、そのときの組数で勝ち負けを決めました。<strong>実際のゲームに、この決まりはありません。</strong>だれかがめくらないと終わらないので、下の2行のほうが実際に近い数字です。</p>
<p>どちらで見ても、先手と後手の差は1ポイントもありません。じゃんけんで負けても、気にしなくて大丈夫です。</p>

{h2('jissen', '遊ぶときは、こうする')}
<ul><li><strong>見えている組は、すぐ全部取る。</strong>ためておく必要はありません。</li>
<li><strong>1枚目は、いつも新しい札。</strong>知っている札を先にめくるほうが得な場面は、10組のふつうの神経衰弱では1つもありませんでした（2枚とも知っている札をめくる「休」はのぞきます）。</li>
<li><strong>外れたら、2枚目も新しい札。</strong>覚える確率が80%以下の人どうしなら、比べた3つの中でこれがいちばん強い選びかたでした。</li>
<li><strong>相手がエリートCPUのように忘れない人で、自分も全部覚えているときだけ</strong>、偶数・奇数を数えてみてください。</li>
<li><strong>7は、見えたら取る。</strong></li></ul>

{h2('data', '計算の方法と検算')}
<p>局面を「見えていない数字」「1枚だけ見えている数字」「2枚とも見えている数字」の数と、7の見えかた、2人の組数で表し、終わりから順に値を求めました。確率は分数のまま計算しているので、忘れない場合の数字に誤差はありません。論文は「見えている組はすぐ取る」と決めて計算していますが、ここでは取らずにおく手も許しました。</p>
<div class="info-box"><p class="info-box-title">確かめたこと</p><ul>
<li><b>論文との照合。</b>論文の表1にある値{pv}個と、表2にある最善手{pm}個を計算し直し、すべて一致しました。</li>
<li><b>総当たり。</b>札のならびを全部持つ別のプログラムで、2組と3組の{bN}通りを解き直し、すべて一致しました。10組そのものは、ならびが多すぎて総当たりでは確かめていません。</li>
<li><b>本物の画面との照合。</b>忘れる場合の計算はCPUの打ちかたを写したものなので、実際のゲーム画面で3段階のCPUと{xs[0][1]}局ずつ打たせて比べました。勝率は{'、'.join(f'{p1(x[2])}%と{p1(x[3])}%' for x in xs)}（前が画面、後ろが写し）です。</li></ul></div>
<p>忘れる場合は10万局の実験なので、勝率には0.3ポイントほどのゆれがあります。3人以上で遊ぶ場合と、同じ数字が4枚あるトランプ1組で遊ぶ場合は、計算していません。</p>
<h3>計算に使ったもの</h3>
<ul><li><code>hub/analysis/shinkei/solve.py</code> — 忘れない場合を解くプログラム</li><li><code>hub/analysis/shinkei/check-paper.py</code> — 論文の表との照合</li><li><code>hub/analysis/shinkei/brute.py</code> — 総当たりの検算</li><li><code>hub/analysis/shinkei/sim.cjs</code> — 忘れる場合の対戦</li></ul>
<a href="/games/shinkei" class="cta">神経衰弱であそぶ<span class="cta-sub">無料・登録不要。CPUの記憶力は3段階</span></a>
'''
toc = '<div class="toc"><p class="toc-title">この記事の内容</p><ol>' + ''.join(f'<li><a href="#{i}">{t}</a></li>' for i, t in H2) + '</ol></div>'
TITLE = '神経衰弱の2枚目は何をめくるべきか｜論文の最善手と「泥棒セブン」を計算した'
DESC = f'神経衰弱で1枚目が外れたとき、2枚目は新しい札か、知っている札か。1991年の論文の最善手を計算で再現し、忘れる人どうしの場合とオリジナルルール「泥棒セブン」まで調べました。ふつうの人は2枚目も新しい札が正解。7の組は{c(n7)}局面のすべてで、すぐ取るのが最善でした。'
src = open(BLOG + 'obake-complete-analysis.html', encoding='utf-8').read()
def sub(p, r, s):
    n, k = re.subn(p, lambda m: r, s, count=1, flags=re.S); assert k == 1, p; return n
new = src.replace('obake-complete-analysis.html', 'shinkei-complete-analysis.html').replace('https://boardgamecat.com/games/obake', 'https://boardgamecat.com/games/shinkei').replace('"name": "おばけ合戦"', '"name": "神経衰弱"').replace('#2f5d73', '#2b6568').replace('2026-12-22', '2026-12-23').replace('2026.12.22', '2026.12.23')
new = sub(r'<title>.*?</title>', f'<title>{TITLE} - ボドゲ広場</title>', new)
for k in ('name="description"', 'property="og:description"'): new = sub(rf'<meta {k} content=".*?"', f'<meta {k} content="{DESC}"', new)
new = sub(r'<meta property="og:title" content=".*?"', f'<meta property="og:title" content="{TITLE} - ボドゲ広場"', new)
new = sub(r'"headline": ".*?"', f'"headline": "{TITLE}"', new); new = sub(r'"description": ".*?"', f'"description": "{DESC}"', new)
new = sub(r'<!-- breadcrumb-jsonld -->.*?<!-- /breadcrumb-jsonld -->', '', new)
new = sub(r'    \.obfig text \{', '    .kgrid td, .kgrid th { padding: 7px 2px; text-align: center; font-size: 12px; }\n    .card-table.kgrid { min-width: 0; }\n    .knote { font-size: 13px; }\n    .obfig text {', new)
new = sub(r'<span class="current-bc">.*?</span>', '<span class="current-bc">神経衰弱の2枚目</span>', new)
new = sub(r'<h1>.*?</h1>', '<h1>神経衰弱の2枚目は<br>何をめくるべきか</h1>', new)
new = sub(r'<div class="lead">.*?(?=\s*<div class="author-box">)', f'<div class="lead">{LEAD}</div>\n{toc}\n{body}', new)
new = sub(r'<div class="related-list">.*?</div>', '''<div class="related-list">
        <a class="related-link" href="/blog/shinkei-suijaku-tips.html">神経衰弱で勝つ記憶術</a>
        <a class="related-link" href="/blog/obake-complete-analysis.html">ガイスターの終盤を正体が隠れたまま解いた</a>
        <a class="related-link" href="/blog/babanuki-seat-simulation.html">ババ抜きは席順で負ける確率が変わる</a>
      </div>''', new)
new = sub(r'数字はすべて公開しているプログラムの出力で、よそから持ってきたものはありません。', '計算結果の数字は、すべて公開しているプログラムの出力です。先行研究は、本文に出どころを書いています。', new)
core = lambda t: re.search(r'<div class="lead">.*?<div class="author-box">', t, re.S)[0]
if '--check' in sys.argv:
    ok = core(open(OUT, encoding='utf-8').read()) == core(new); print('make-article: 記事の本文と出力が' + ('一致' if ok else '合わない')); sys.exit(not ok)
open(OUT, 'w', encoding='utf-8').write(new); print('書いた', len(core(new)))
