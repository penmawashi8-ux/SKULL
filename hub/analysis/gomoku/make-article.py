#!/usr/bin/env python3
"""記事の本文を out_*.txt から組み立てる。数字は手で書かない。--check で食いちがいだけ見る。"""
import os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); BLOG = HERE + '/../../public/blog/'; OUT = BLOG + 'gomoku-complete-analysis.html'
rd = lambda n: open(f'{HERE}/out_{n}.txt', encoding='utf-8').read(); S = 11
MT, TH, SE, CK, CC, UN = [rd(n) for n in ('match', 'three', 'second', 'check', 'crosscheck', 'unit')]
# --- 白の2手目20通り
sec = {(int(r), int(c)): w for r, c, w in re.findall(r'^11x11 5,5 (\d+),(\d+)  (黒の勝ち|未定) ', SE, re.M)}; assert len(sec) == 20
won = [k for k, w in sec.items() if w == '黒の勝ち']; chk = {(int(m) // S, int(m) % S): (int(b), int(d)) for m, b, d in re.findall(r'^\S*p_(\d+) 確認: 黒の勝ち 表 \d+ 使った \d+ 黒番 (\d+) .*深さ (\d+)手', CK, re.M)}
assert set(chk) == set(won) and len(won) == 5 and '確認できない' not in CK
def orb(r, c): return {(a, b) for x, y in ((r, c), (c, r)) for a in (x, S - 1 - x) for b in (y, S - 1 - y)}
WON = set().union(*(orb(*k) for k in won)); ALL = set().union(*(orb(*k) for k in sec)); assert len(ALL) == 120
pos = sum(b for b, _ in chk.values())
# --- 対戦
mt = {(s, a, b): (n, float(w), float(d), float(l), float(u0), float(u1)) for s, a, b, n, w, d, l, u0, u1 in re.findall(r'^星(\d) 先手 (.+?) / 後手 (.+?) ｜(\d+)局 先手勝 (\S+) 分 (\S+) 後手勝 (\S+) 平均 \S+手 星を使った数 先手 (\S+) 後手 (\S+)', MT, re.M)}
RD, NS, SV, ATT = '四の連続を読む', '四の連続を読む（星を気にしない）', '四の連続を読み、星は負けそうなときに使う', '守らずに攻めるだけ'
A = lambda x: f'{RD}・守り{x}'; assert all(v[0] == '20000' for v in mt.values())
m = lambda s, a, b: mt[s, a, b][1:4]; pc = lambda t: [f'{x:.1f}%' for x in t]
# --- 活三の止めかた
th = [dict((k, (int(n), float(a), float(e))) for k, n, a, e in re.findall(r'^(.+?) ｜(\d+) 局面 平均 (\S+) 標準誤差 (\S+)', t, re.M)) for t in re.split(r'^局面 .*\n', TH, flags=re.M)[1:]]; assert len(th) == 2
OWN, FOE, ROOM = '差: 自分の石が多いほう−少ないほう', '差: 相手の石が多いほう−少ないほう', '差: 端まで遠いほう−近いほう'
sig = lambda k, sg: all(t[k][1] * sg > 3 * t[k][2] for t in th)
assert sig(OWN, -1) and sig(FOE, 1) and sig(ROOM, -1) and th[0]['止めずに攻める'][1] == 0
xs = re.findall(r'^CPU(\d) 星(\d) 相手(\S+)  画面 (\d+)局 .*の (\S+) 倍', CC, re.M); assert len(xs) == 6 and 'JSエラー 0' in CC and all(abs(float(x[4])) < 3 for x in xs)
un = re.search(r'五・四・活四の表: (\d+) マス ちがい (\d+)', UN); assert un[2] == '0'
# 文章で言い切ることを、ここで確かめる
g = lambda s, x: m(s, A(x) if x != '1.05' else RD, 'つよい'); W = [g('3', x)[0] for x in ('1.05', '0.9', '0.7', '0.5', '0.3')]; assert W == sorted(W) and W[-1] > 2 * W[0]
assert g('3', '0')[2] > 50 and g('3', '0.3')[0] > g('3', '0')[0]
for n in ('ふつう', 'つよい', RD, A('0.3')): assert m('0', n, n)[0] > m('0', n, n)[2] and m('3', n, n)[2] > m('0', n, n)[2] and m('3', n, n)[0] > m('3', n, n)[2]
assert m('3', 'つよい', 'つよい')[1] > 80 and m('3', SV, RD)[2] > 3 * m('3', SV, RD)[0] and m('3', RD, SV)[0] > 10 * m('3', RD, SV)[2]
assert m('3', NS, RD)[2] > m('3', NS, RD)[0] and m('3', RD, NS)[0] > m('3', RD, NS)[2]
def table(h, rows): return '<div class="table-wrap"><table class="card-table"><thead><tr>' + ''.join(f'<th>{x}</th>' for x in h) + '</tr></thead><tbody>' + ''.join('<tr>' + ''.join(f'<td{" class=\"card-num\"" if i else ""}>{x}</td>' for i, x in enumerate(r)) + '</tr>' for r in rows) + '</tbody></table></div>'
def board():
    o = '<svg viewBox="0 0 340 340" role="img" aria-label="白の2手目ごとの結果" style="width:100%;max-width:320px;height:auto;display:block;margin:0 auto">'
    for r in range(S):
        for c in range(S):
            o += f'<rect x="{5 + c * 30}" y="{5 + r * 30}" width="30" height="30" fill="{"#8fb8d6" if (r, c) in WON else "#f0dfbd"}" stroke="#4a3524" stroke-width="1"/>'
            if (r, c) == (5, 5): o += f'<circle cx="{20 + c * 30}" cy="{20 + r * 30}" r="11" fill="#3a2a1c"/>'
            elif (r, c) in WON: o += f'<text x="{20 + c * 30}" y="{25 + r * 30}" text-anchor="middle" font-size="14" font-weight="700">○</text>'
    return o + '</svg>'
def chart():
    rows = [('守りも攻めも同じくらい見る', g('3', '1.05')[0]), ('少し攻めに寄せる', g('3', '0.7')[0]), ('大きく攻めに寄せる', g('3', '0.3')[0])]; mx = max(v for _, v in rows)
    o = f'<svg viewBox="0 0 340 {len(rows) * 46 + 6}" role="img" aria-label="つよいに勝った割合" style="width:100%;height:auto;display:block">'
    for i, (l, v) in enumerate(rows):
        w = v / mx * 270; o += f'<text x="0" y="{i * 46 + 15}">{l}</text><path d="M0 {i * 46 + 22}h{w - 4:.1f}q4 0 4 4v8q0 4 -4 4H0z" fill="{"#0b7ab8" if i == 2 else "#b9a58c"}"/><text x="{w + 8:.1f}" y="{i * 46 + 35}" font-weight="700">{v:.1f}%</text>'
    return o + '</svg>'
H2 = []
def h2(i, t): H2.append((i, t)); return f'<h2 id="{i}">{t}</h2>'
sg = lambda k, i=0: f'{abs(th[i][k][1]):.1f}点'; c = lambda n: f'{n:,}'
a3, a0 = m('0', A('0.3'), A('0.3')), m('3', A('0.3'), A('0.3'))
LEAD = f'「五目並べは先手必勝」とよく言われます。これは本当ですが、証明されているのは<strong>15×15の盤</strong>の話です。このサイトの11×11ではどうなのか、過去の研究を調べ、自分たちでも計算しました。結果は<strong>「まだ分からない」</strong>。ただ、白の2手目しだいでは黒の必勝と確かめられました。あわせて、三の止めかたと、CPU「つよい」への勝ちかたも計算しています。'
body = f'''
{h2('kotae', '先に答え')}
<div class="info-box"><p class="info-box-title">この記事で分かること</p><ul>
<li><strong>15×15は先手必勝。11×11は未解決。</strong>白の2手目20通りのうち、黒の必勝と確かめられたのは{len(won)}通りです。</li>
<li><strong>三を止める側は、自分の石の近さで選ばない。</strong>むしろ損でした。</li>
<li><strong>「つよい」には、攻めに寄せたほうが勝てる。</strong>ただし、三と四は必ず止めます。</li>
<li><strong>クラッシュマスは、先手の有利を小さくする。</strong>取れるときに早めに取るのが得でした。</li></ul></div>

{h2('senko', 'これまでに分かっていたこと')}
<ul><li><strong>15×15は先手必勝。</strong>オランダの Victor Allis さんたちが1990年代前半に<a href="https://www.renju.se/rif/proof/Go-Moku.pdf">証明</a>しました。6つ以上並べても勝ちになる、このサイトと同じ勝ちかたのルールでも確かめられています。<a href="https://project.dke.maastrichtuniversity.nl/games/files/phd/SearchingForSolutions.pdf">1994年の博士論文</a>によると、このルールの計算には、のべ11.9日かかりました。</li>
<li><strong>8×8以下は引き分け。</strong>2018年に、8×8で5つ並べるゲームは引き分けと<a href="https://en.wikipedia.org/wiki/M,n,k-game">報告</a>されています（英語版Wikipediaのまとめによる）。</li>
<li><strong>後手必勝は、どの広さでもありえない。</strong>ふつうの五目並べ（クラッシュマスなし）なら、もし後手に必勝法があるなら、先手は1手目を好きな所に置き、あとは後手のまねをすれば勝ててしまうからです。よぶんな1石は、じゃまになりません。</li></ul>
<p>つまり11×11の答えは、<strong>「先手必勝」か「引き分け」のどちらか</strong>です。どちらなのかを示した研究は、探したかぎり見つかりませんでした。</p>

{h2('kaiseki', '11×11を計算してみた')}
<p>黒が1手目を真ん中に置いたとします。白の2手目は、回したり裏返したりして重なるものをまとめると20通りです。それぞれについて、<strong>白がどう受けても黒が勝てる手順</strong>をプログラムに探させました。クラッシュマスはなしです。</p>
<div class="info-box obfig"><p class="info-box-title">白がここに打ったら、黒の必勝（○のマス）</p>{board()}</div>
<p>20分ずつ計算して、答えが出たのは{len(won)}通り。盤のマスでは、120マスのうち{len(WON)}マスにあたります。隅をはじめ、これらのマスに打った白は、黒が正しく打つかぎり勝てません。</p>
<p>残りの{20 - len(won)}通りは、時間内に答えが出ませんでした。<strong>「引き分けになる」という意味ではありません。</strong>とくに真ん中の石のすぐ近くは手ごわく、一部の局面はやりかたを変えてさらに1時間調べましたが、解けませんでした。11×11が先手必勝かどうかは、分からないままです。</p>

{h2('san', '三は、どちら側を止めるか')}
<p>両端が空いた三（・●●●・）は、どちらかの端を止めなければいけません。では、どちらを？ よくある目安が正しいのかを調べました。</p>
<p>対戦の途中から、相手の三を止める場面を{c(th[0]['よいほうの端'][0])}個集めました。両方の端を止めてみて、つづきをプログラムどうしで最後まで打たせます。勝ちを100点、引き分けを50点として平均しました。</p>
{table(['止めかた', '平均点'], [['よいほうの端を止める', f"{th[0]['よいほうの端'][1]:.0f}点"], ['わるいほうの端を止める', f"{th[0]['わるいほうの端'][1]:.0f}点"], ['止めずに、自分の形をのばす', f"{th[0]['止めずに攻める'][1]:.0f}点"]])}
<p class="knote">自分が四を作れる場面はのぞいています。四があれば、先に打って相手に受けさせることができます。</p>
<p>止めなければ、全敗でした。相手がCPU「つよい」の打ちかただと、見のがされることもありますが、それでも{th[1]['止めずに攻める'][1]:.0f}点です。<strong>「両端が空いた三は必ず止める」は、本当に絶対の決まり</strong>です。そして、どちらを止めるかでも約{th[0]['よい端とわるい端の差'][1]:.0f}点の差がつきます。</p>
<h3>見分ける目安は、どれも弱い</h3>
{table(['目安', '従うと'], [['まわりに相手の石が多いほうを止める', sg(FOE) + 'の得'], ['盤の端に近いほうを止める', sg(ROOM) + 'の得'], ['まわりに自分の石が多いほうを止める', sg(OWN) + 'の<strong>損</strong>']])}
<p>「自分の石が近いほうを止めれば一石二鳥」は、計算では逆でした。「盤の端に近いほうは放っておいてよい」も、わずかに逆です。つづきを打つプログラムをCPU「つよい」の打ちかたに変えても、向きはすべて同じでした。このサイトの攻略記事にも同じ目安をのせていたので、直しました。</p>
<p>とはいえ、効きめは数点です。はっきり差が出たのは、<strong>片方の端を止めると、相手が四を打ちつづけて勝ててしまう場面</strong>でした。全体の{th[0]['割合: 片方だけ四の連続で負け'][1]:.1f}%とまれですが、そこで止める側をまちがえると{th[0]['片方だけ負けるとき、負けるほうを止めた'][1]:.0f}点、もう片方なら{th[0]['片方だけ負けるとき、もう片方を止めた'][1]:.0f}点です。止める前に、相手の四がつづかないかを両方の端で確かめましょう。それ以外の場面でよく効く目安は、まだ見つかっていません。</p>

{h2('cpu', '「つよい」には、攻めに寄せて勝つ')}
<p>CPU「つよい」は、自分の形と相手の形に点数をつけ、合計がいちばん高いマスに打ちます。守りをやや重く見ていて、先の手は読みません（先を読むのは「最強」です。ここでは調べていません）。同じ点のつけかたで、<strong>四を打ちつづけて勝てる形をさがす</strong>プログラムを作り、守りの重さを変えて戦わせました。</p>
<div class="info-box obfig"><p class="info-box-title">「つよい」に勝った割合（先手、クラッシュマスあり）</p>{chart()}</div>
{table(['打ちかた', '勝ち', '分け', '負け'], [[l] + pc(g('3', x)) for l, x in (('守りも攻めも同じくらい見る', '1.05'), ('大きく攻めに寄せる', '0.3'), ('守りの点を0にする', '0'))])}
<p class="knote">2万局ずつ。このサイトと同じく、人の側がいつも先手です。守りの点を0にしても、相手が四の連続で勝てる形だけは防ぎます。</p>
<p>守りに力を入れると、ほとんどが引き分けになります。攻めに寄せると勝ちが2倍以上に増えました。負けも{g('3', '1.05')[2]:.1f}%から{g('3', '0.3')[2]:.1f}%に増えますが、差し引きでは得です。ただし<strong>守りの点を0にすると、{g('3', '0')[2]:.0f}%負けます</strong>。大きく攻めに寄せたプログラムも、相手の三と四には反応して止めています。</p>
<p>人が四の連続をいつも正しく読むのは、かんたんではありません。勝率はめやすと考えてください。</p>

{h2('crush', 'クラッシュマスは、後手を助ける')}
<p>「クラッシュマス」は、星に置くと相手の石を1つ取りのぞける、このサイトのルールです。同じ打ちかたどうしで、星のあり・なしを比べました。</p>
{table(['打ちかた', '星', '先手勝ち', '分け', '後手勝ち'], [[l if s == '0' else '', 'なし' if s == '0' else 'あり'] + pc(m(s, n, n)) for l, n in (('CPU「ふつう」', 'ふつう'), ('CPU「つよい」', 'つよい'), ('攻めに寄せて、四の連続を読む', A('0.3'))) for s in '03'])}
<p>どの組み合わせでも、後手の勝ちが増えました。攻めに寄せた打ちかたでは、先手と後手の差が{a3[0] - a3[2]:.1f}ポイントから{a0[0] - a0[2]:.1f}ポイントまで縮まります。それでも、先手が少し有利なことは変わりません。</p>
<h3>星は、とっておかずに早く使う</h3>
<p>四の連続を読む者どうしで、星の使いかただけを変えました。</p>
{table(['星の使いかた', '早く取る人の勝ち', '分け', '早く取る人の負け'], [['相手は、負けそうになるまで使わない'] + pc([(m('3', RD, SV)[0] + m('3', SV, RD)[2]) / 2, (m('3', RD, SV)[1] + m('3', SV, RD)[1]) / 2, (m('3', RD, SV)[2] + m('3', SV, RD)[0]) / 2]), ['相手は、星を気にしない'] + pc([(m('3', RD, NS)[0] + m('3', NS, RD)[2]) / 2, (m('3', RD, NS)[1] + m('3', NS, RD)[1]) / 2, (m('3', RD, NS)[2] + m('3', NS, RD)[0]) / 2])])}
<p class="knote">先手と後手を入れかえて2万局ずつ、合わせて4万局の平均です。</p>
<p>ピンチの切り札として残すと、その前に相手に取られてしまいます。ただし、相手の石がまだない1手目に置いても、取る石がなく、星がむだになります。</p>

{h2('jissen', '遊ぶときは、こうする')}
<ol><li>自分が5つ並べられるなら、並べる。相手の四は、すぐ止める。</li><li>四を打ちつづけて勝てる形がないかを探す。あれば、最後まで読んでから打つ。</li><li>相手の両端が空いた三は、必ず止める。止める前に、相手の四がつづいて負けないかを両方の端で確かめる。</li><li>クラッシュマスは、早めに取る。</li><li>どれもなければ、<strong>守りより自分の形をのばす手</strong>を選ぶ。</li></ol>

{h2('data', '計算の方法と検算')}
<div class="info-box"><p class="info-box-title">確かめたこと</p><ul>
<li><b>黒の必勝。</b>見つけた{len(won)}通りの手順を書き出し、別に作ったプログラムで、白のすべての受けに黒が勝てることを1つずつ確かめました。調べた黒番の局面は、のべ{pos / 1e4:,.0f}万です。</li>
<li><b>五・四・活四の見分け。</b>速い方法と素朴な方法を{int(un[1]) / 1e4:.0f}万通りで比べ、すべて一致しました。</li>
<li><b>本物の画面との照合。</b>CPUの打ちかたは写したものなので、実際のゲーム画面でも{xs[0][3]}局ずつ、6通りの組み合わせで打たせました。勝率の食いちがいは、どれも偶然のゆれで説明できる大きさでした。</li></ul></div>
<p>必勝を探すとき、黒の手は有望なものだけに絞り、白の手は絞っていません。そのため「黒が勝てる」という答えは正しく、答えが出なかった所は「分からない」になります。</p>
<p>三の止めかたとCPU戦の数字は、プログラムどうしの対戦によるものです。上手な人どうしでは、割合が変わるかもしれません。</p>
<h3>計算に使ったもの</h3>
<ul><li><code>hub/analysis/gomoku/solve.cpp</code>・<code>prove.py</code> — 必勝手順をさがす</li><li><code>hub/analysis/gomoku/check.cpp</code> — 手順の検算</li><li><code>hub/analysis/gomoku/three.cpp</code> — 三の止めかた</li><li><code>hub/analysis/gomoku/match.cpp</code> — 対戦</li><li><code>hub/analysis/gomoku/crosscheck.cjs</code> — ゲーム画面との照合</li></ul>
<a href="/games/gomoku" class="cta">五目並べであそぶ<span class="cta-sub">無料・登録不要。クラッシュマスはオフにもできます</span></a>
'''
toc = '<div class="toc"><p class="toc-title">この記事の内容</p><ol>' + ''.join(f'<li><a href="#{i}">{t}</a></li>' for i, t in H2) + '</ol></div>'
TITLE = '五目並べは本当に先手必勝なのか｜11×11の盤で計算した'
DESC = '五目並べの先手必勝が証明されているのは15×15の盤です。11×11ではどうなのかを計算し、三はどちら側を止めるべきか、CPUに勝つには攻めと守りのどちらを重くするかも、対戦で確かめました。相手の石を消せる「クラッシュマス」の効きめつき。'
src = open(BLOG + 'reversi-complete-analysis.html', encoding='utf-8').read()
def sub(p, r, s):
    n, k = re.subn(p, lambda m: r, s, count=1, flags=re.S); assert k == 1, p; return n
new = src.replace('reversi-complete-analysis.html', 'gomoku-complete-analysis.html').replace('https://boardgamecat.com/games/reversi', 'https://boardgamecat.com/games/gomoku').replace('"name": "リバーシ"', '"name": "五目並べ"').replace('#46651f', '#7d4d17')
new = sub(r'<title>.*?</title>', f'<title>{TITLE} - ボドゲ広場</title>', new)
for k in ('name="description"', 'property="og:description"'): new = sub(rf'<meta {k} content=".*?"', f'<meta {k} content="{DESC}"', new)
new = sub(r'<meta property="og:title" content=".*?"', f'<meta property="og:title" content="{TITLE} - ボドゲ広場"', new)
new = sub(r'"headline": ".*?"', f'"headline": "{TITLE}"', new); new = sub(r'"description": ".*?"', f'"description": "{DESC}"', new)
new = re.sub(r'<!-- breadcrumb-jsonld -->.*?<!-- /breadcrumb-jsonld -->', '', new, flags=re.S)
new = sub(r'<span class="current-bc">.*?</span>', '<span class="current-bc">五目並べは先手必勝か</span>', new)
new = sub(r'<h1>.*?</h1>', '<h1>五目並べは本当に<br>先手必勝なのか</h1>', new)
new = sub(r'<div class="lead">.*?(?=\s*<div class="author-box">)', f'<div class="lead">{LEAD}</div>\n{toc}\n{body}', new)
new = sub(r'<div class="related-list">.*?</div>', '''<div class="related-list">
        <a class="related-link" href="/blog/gomoku-strategy.html">五目並べの必勝ガイド</a>
        <a class="related-link" href="/blog/connect4-complete-analysis.html">四目並べの解析</a>
        <a class="related-link" href="/blog/reversi-complete-analysis.html">リバーシは「少なく取る」だけでは勝てない</a>
      </div>''', new)
core = lambda t: re.search(r'<div class="lead">.*?<div class="author-box">', t, re.S)[0]
if '--check' in sys.argv:
    ok = core(open(OUT, encoding='utf-8').read()) == core(new); print('make-article: 記事の本文と出力が' + ('一致' if ok else '合わない')); sys.exit(not ok)
open(OUT, 'w', encoding='utf-8').write(new); print('書いた', len(core(new)))
