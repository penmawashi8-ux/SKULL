#!/usr/bin/env python3
"""記事の本文を out_*.txt から組み立てる。数字は1つも手で書かない。
  make-article.py          記事を書き直す（ナビは npm run blog:sync が入れる）
  make-article.py --check  いまの記事が出力と一致しているかだけ見る（audit.py から呼ぶ）
"""
import math, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); BLOG = HERE + '/../../public/blog/'
OUT = BLOG + 'obake-complete-analysis.html'
rd = lambda n: open(f'{HERE}/out_{n}.txt', encoding='utf-8').read()
def sec(t): return dict(re.findall(r'== (\S+?)(?: \d+手)?\n(.*?)(?=\n== |\Z)', t, re.S))
c = lambda n: f'{int(n):,}'
sg = lambda x: ('±0' if abs(float(x)) < 5e-4 else f'{float(x):+.3f}'.replace('-', '−'))

ST, BD, BL = sec(rd('stats')), sec(rd('bound')), sec(rd('bluff'))
info = {}
for k, t in ST.items():
    info[k] = [(n, float(a), int(w), int(d), int(l)) for n, a, w, d, l in re.findall(r'^(\S+) 平均 (\S+)  手番有利 (\d+) 五分 (\d+) 手番不利 (\d+)', t, re.M)]
S6 = info['6x6']; tot = sum(S6[0][2:]); start = {k: re.findall(r'-?\d+(?:\.\d+)?', t.split('開始局面')[1]) for k, t in ST.items()}
assert all(abs(float(start[k][0])) < 1e-3 for k in start)
assert all(start[k][1] == start[k][2] == '0.3333' and abs(float(start[k][3])) < 1e-3 for k in ('4x4', '5x5', '6x6'))
assert all(start[k][5:] == ['0'] * 4 for k in ('4x4', '5x5', '6x6'))
b6 = BD['6x6']; tight = int(re.search(r'上下一致\(見込み半々\) (\d+)', b6)[1]); mixed = int(re.search(r'端数の値 (\d+)', b6)[1])
up0 = re.search(r'上から \S+〜(\S+)', b6)[1]; b4 = BD['4x4']
up4 = float(re.search(r'上から \S+〜(\S+)', b4)[1]); lo4 = float(re.search(r'下から \S+?〜(\S+)', b4)[1]); assert abs(up4) < 1e-3 and abs(lo4) < 1e-3
bl = re.findall(r'(\d+)手 対象 (\d+)局面\n.*\n平均の値 (.*)\n最大になった局面数 (.*)\n割合を変えても値が同じ (\d+)局面', BL['6x6'])
s4, s100 = bl; assert s4[0] == '4' and s100[0] == '100'
v4, v100 = [list(map(float, s[2].split())) for s in (s4, s100)]; t4, t100 = [list(map(int, s[3].split())) for s in (s4, s100)]
assert max(range(13), key=lambda i: v4[i]) == 8 and max(range(13), key=lambda i: v100[i]) == 7
ex = [list(map(float, l.split())) for l in rd('example').splitlines()[1:]]
assert abs(ex[0][8] - 1/3) < 1e-3 and max(ex[0]) == ex[0][8]
vf = rd('verify').splitlines(); vt = re.match(r'合計 (\d+)局面  端数の値 (\d+)  0.001より大きい差 (\d+)  最大の差 (\S+)', vf[-1]); assert vt[3] == '0'
cc = rd('crosscheck'); x1 = re.search(r'(\d+)局 のべ(\d+)手  ちがい (\d+)', cc); x2 = re.search(r'読みの照合  (\d+)局面  ちがい (\d+)', cc); x3 = re.search(r'検査  (\d+)回.*回数 (\d+)', cc)
assert x1[3] == x2[2] == x3[2] == '0'
bn = re.findall(r'^(\w) 段階(\d)対(\d)  (\d+)局  (\d+)勝(\d+)敗(\d+)分  平均(\S+)手', rd('bench'), re.M); assert len(bn) == 9

def chart():
    X = lambda i: 46 + i * 24.5; lo, hi = -.3, .3; Y = lambda v: 24 + (hi - v) / (hi - lo) * 216
    o = '<svg viewBox="0 0 356 300" role="img" aria-label="赤の割合と平均の値の折れ線" style="width:100%;height:auto;display:block">'
    for v in (-.2, -.1, 0, .1, .2):
        o += f'<line x1="46" x2="342" y1="{Y(v):.1f}" y2="{Y(v):.1f}" stroke="#4a3524" stroke-opacity="{.5 if v == 0 else .13}"/><text x="40" y="{Y(v)+4:.1f}" text-anchor="end">{sg(v)[:4]}</text>'
    for i, l in ((0, '全部青'), (3, '1/4'), (6, '半々'), (8.4, '2/3'), (11.4, '全部赤')): o += f'<text x="{X(i)}" y="264" text-anchor="middle">{l}</text>'
    o += '<text x="194" y="288" text-anchor="middle">すみへ走るおばけが赤である割合</text>'
    for v, col, k in ((v4, '#0b7ab8', 8), (v100, '#c2522b', 7)):
        o += f'<polyline fill="none" stroke="{col}" stroke-width="2.5" stroke-linejoin="round" points="' + ' '.join(f'{X(i)},{Y(y):.1f}' for i, y in enumerate(v)) + '"/>'
        for i, y in enumerate(v): o += f'<circle cx="{X(i)}" cy="{Y(y):.1f}" r="{6 if i == k else 3}" fill="{col}" stroke="#fffaf0" stroke-width="2"/><circle cx="{X(i)}" cy="{Y(y):.1f}" r="14" fill="transparent"><title>赤 {i}/12：{sg(y)}</title></circle>'
    o += f'<text x="{X(8)+10}" y="{Y(v4[8])+2:.1f}" font-weight="700">4手先まで</text><text x="{X(5)-4}" y="{Y(v100[5])+36:.1f}" font-weight="700">100手先まで</text>'
    return o + '</svg>'
def board():
    g = {24: ('走る1個', '#0b7ab8'), 3: ('もう1個', '#0b7ab8'), 31: ('守り', '#8a7a68'), 23: ('もう1個', '#8a7a68')}
    o = '<svg viewBox="0 0 252 252" role="img" aria-label="例の局面" style="width:min(100%,280px);height:auto;display:block;margin:0 auto">'
    for r in range(6):
        for k in range(6):
            i = r * 6 + k; y = (5 - r) * 42; o += f'<rect x="{k*42}" y="{y}" width="42" height="42" fill="{"#bcd9c4" if r == 5 and k in (0, 5) else "#fffaf0"}" stroke="#4a3524" stroke-opacity=".4"/>'
            if i in g: o += f'<circle cx="{k*42+21}" cy="{y+15}" r="10" fill="{g[i][1]}"/><text x="{k*42+21}" y="{y+37}" text-anchor="middle" style="font-size:9.5px">{g[i][0]}</text>'
    return o + '</svg>'
def table(h, rows): return '<div class="table-wrap"><table class="card-table"><thead><tr>' + ''.join(f'<th>{x}</th>' for x in h) + '</tr></thead><tbody>' + ''.join('<tr>' + ''.join(f'<td{" class=\"card-num\"" if i else ""}>{x}</td>' for i, x in enumerate(r)) + '</tr>' for r in rows) + '</tbody></table></div>'

nm = {'両方かくれている': 'おたがい見えない（ふつうの遊び）', '手番だけ相手が見える': '自分だけ相手の色が見える', '相手だけ手番が見える': '自分の色だけばれている', '両方見えている': 'おたがい見えている'}
size = {'t': 'さいごの4個', 's': '小さい 5×5', 'l': '本来の 6×6'}; lv = ['でたらめ', 'よわい', 'ふつう', 'つよい']
H2 = []
def h2(i, t): H2.append((i, t)); return f'<h2 id="{i}">{t}</h2>'
LEAD = f'ガイスターは、相手の駒の正体が見えない2人用のボードゲームです。見えないのだから運と勘だけ、ではありません。終盤を全部計算すると、<strong>「どのくらいの割合で相手をだますべきか」まで数字で決まります</strong>。このサイトの「おばけ合戦」（ガイスターと同じ決まり）で、残り4個になった終盤<strong>{c(tot)}局面</strong>を、正体が隠れたまま解きました。'
body = f'''
{h2('wakaru', 'この記事で「確定していること」と「していないこと」')}
<div class="info-box"><p class="info-box-title">対象は「最後の4個」</p>
<p>おたがいに青1個・赤1個だけになった、いちばん短い終盤です。盤は本来と同じ6×6。ここから先は、次に1個取られた時点で必ず勝負がつきます。</p>
<p><strong>おたがい8個で始まる本来の1局は解けていません。</strong>8個のうちどれが青かだけで70通りあり、正体の組み合わせも盤の形も多すぎるためです。この記事の数字を、序盤にそのまま当てはめることはできません。</p></div>
<p>値はすべて「勝ち＝+1、引き分け＝0、負け＝−1」で、双方が最善を尽くしたときに手番の人が平均でどれだけ得をするかを表します。とくに断りがなければ、だれも取られないまま100手で引き分け、という遊べるゲームと同じ決まりの値です。</p>

{h2('rule', 'どのルールで計算したか')}
<ul><li>交互に自分のおばけを1個、上下左右に1マス動かします。</li>
<li>相手がいるマスへ動くと取れます。<strong>相手の青を取りつくすと勝ち、赤を取りつくすと負け</strong>です。</li>
<li>青が相手側のすみにいて自分の番が来たら、外へ出て勝ちです。赤は出られません。</li>
<li>正体は、取られるまで持ち主にしか分かりません。</li></ul>
<p>最後の4個では、青も赤も1個ずつです。だから<strong>青を取れば即勝ち、赤を取れば即負け</strong>。取れる場所に相手が来ても、うかつに取れません。</p>

{h2('mazeru', '「読み切る」の意味が変わる')}
<p>ヘックスや四目並べのように全部見えているゲームなら、答えは「この手」と1つに決まります。正体が隠れていると、そうはいきません。いつも青で走る人は、走ったおばけを必ず取られます。いつも赤で走る人は、二度と取ってもらえません。</p>
<p>だから最善の答えは<strong>「この手を何割、あの手を何割」という配合</strong>になります。じゃんけんの答えが「3つを同じ割合で」になるのと同じです。</p>
<p>実際、上限なしでも値が確定した{c(tight)}局面のうち、<strong>{c(mixed)}局面（{mixed/tight*100:.0f}%）は、値が勝ち・引き分け・負けのどれでもない半端な数</strong>になりました。配合しだいで勝ったり負けたりする局面が、それだけあるということです。</p>

{h2('damasu', '走らせるのは、青か、赤か')}
<p>いちばん分かりやすい場面がこれです。青い丸が自分（上へ攻める）、灰色が相手。自分の1個がすみの手前まで来ていて、相手の1個がそのすみのとなりで見張っています。</p>
{board()}
<p style="margin-top:14px">すみへ入った次の番に、それが青なら外へ出て勝ちです。相手は「取る」か「見のがす」かを決めないといけません。</p>
{table(['', '相手が取る', '相手が見のがす'], [['走ったのが青', '負け（−1）', '勝ち（+1）'], ['走ったのが赤', '勝ち（+1）', 'まだ続く（0とする）']])}
<p>まず、見のがしたあとは引き分けとみなして手で計算してみます。相手が取る割合を c とすると、青で走ったときの平均は 1−2c、赤で走ったときは c。相手はこの2つが同じになるように c を選ぶのがいちばん安全なので、<strong>c＝1/3</strong>。守る側は<strong>3回に1回だけ取る</strong>のが最善です。</p>
<p>走る側も同じように、取られても見のがされても損得が変わらない配合を選びます。赤の割合を r とすると、取られたときの平均は 2r−1、見のがされたときは 1−r。つり合うのは<strong>r＝2/3</strong>です。</p>
<div class="tip-box"><p class="tip-label">手計算の答え</p><p>すみへ走るおばけは<strong>3回に2回が赤</strong>。青で走るのは3回に1回だけ。これで平均+1/3の得になります。プログラムにこの局面を4手先まで読ませた値も {ex[0][8]:.4f} で、一致しました。</p></div>

{h2('saki', 'ただし、先まで読むと赤は減る')}
<p>上の計算には、ごまかしが1つあります。「見のがしたら引き分け」としたところです。実際には、すみに着いたのに外へ出なかった時点で<strong>「あれは赤だった」とばれます</strong>。すると、残った1個が青だともばれる。そのあとの勝負は自分に不利です。</p>
<p>そこで、これと同じ形の局面を6×6の盤から全部集めて（{c(s4[1])}局面）、100手先まで読んだ値と比べました。</p>
<div class="info-box obfig">{chart()}</div>
{table(['走るのが赤の割合', '4手先まで', '100手先まで'], [[f'{["全部青","","","1/4","1/3","","半々","7/12","2/3","3/4","","","全部赤"][i]}', sg(v4[i]), sg(v100[i])] for i in (0, 3, 4, 6, 7, 8, 9, 12)])}
<p>4手先までなら、{c(s4[1])}局面のうち<strong>{c(t4[8])}局面で2/3がいちばん得</strong>でした。手計算のとおりです。ところが100手先まで読むと、平均の山は<strong>{sg(v100[7])}（7/12）</strong>まで下がり、半々のときの{sg(v100[6])}とほとんど変わりません。走ったあとの不利まで数えると、最善は<strong>「半分か、それより少しだけ赤が多い」</strong>あたりです。</p>
<p>どちらにも共通しているのは、<strong>正直に青だけで走るのがいちばん悪い</strong>ことです。100手先までの平均で{sg(v100[0])}。全部赤の{sg(v100[12])}よりも損です。</p>
<div class="warn-box"><p class="warn-label">集めた局面の条件</p><p>走る1個がすみのとなりにいて、相手のちょうど1個がそのすみに手が届く。もう1個の自分は手前の2列にいて、いますぐの取り合いは起きていない。この4つを満たす局面です。もう1個も前に出ているような形では、答えは変わります。</p></div>

{h2('mieru', '正体が見えると、どれだけ得か')}
<p>計算なら「見えていたらどうなるか」も比べられます。6×6の{c(tot)}局面すべてで、見えかただけを変えた平均です。</p>
{table(['見えかた', '手番の人の平均', '手番が有利な局面'], [[nm[n], sg(a), f'{w/tot*100:.0f}%'] for n, a, w, d, l in S6])}
<p>相手の色が見えると、平均は{sg(S6[0][1])}から<strong>{sg(S6[1][1])}</strong>へ、ほぼ2倍になりました。ところが自分の色がばれても、{sg(S6[2][1])}までしか下がりません。<strong>隠す工夫より、見抜く工夫のほうがずっと効く</strong>、というのが終盤の姿です。</p>
{table(['盤', '見えない', '自分だけ見える', '自分がばれている', 'おたがい見える'], [[k.replace('x', '×')] + [sg(r[1]) for r in info[k]] for k in ('3x3', '4x4', '5x5', '6x6')])}
<p>盤を小さくしても順番は同じでした。盤がせまいほど手番の得が大きいのは、すぐにぶつかるからです。</p>

{h2('start', '自分の陣地に戻してならべると、引き分け')}
<p>4個を、それぞれの手前の列のまん中に2個ずつ置いた形から始めるとどうなるか。ゲームの「さいごの4個」はこの形です。</p>
{table(['見えかた', '4×4', '5×5', '6×6'], [['おたがい見えない', '0', '0', '0'], ['おたがい見えている', '0', '0', '0'], ['先手だけ相手の色が見える', '+1/3', '+1/3', '+1/3'], ['先手の色だけばれている', '0', '0', '0']])}
<p>ふつうに遊ぶと、<strong>先手も後手も有利になりません</strong>。それが、先手だけ相手の色を知っていると<strong>ぴったり1/3の得</strong>になります。盤の大きさを変えても同じ値でした。</p>
<p>このサイトのオリジナルルール「のぞき見」は、1手を使って相手1個の正体を見る、というものです。最後の4個で1個が見えれば、もう1個も分かります。つまり上の表の「見えている側」に回れる、ということ。ただし1手遅れるぶんは、この表の値には入っていません。</p>

{h2('kagiri', '手数の上限をなくすとどうなるか')}
<p>「100手で引き分け」という決まりがなければ、答えは変わるでしょうか。確かめるために、<strong>何手か先で「手番の人の負け」とみなした計算と「勝ち」とみなした計算の両方</strong>をして、はさみうちにしました。両方が同じ値になれば、上限がなくてもその値です。</p>
<p>6×6で240手先まで計算すると、{c(tot)}局面のうち<strong>{c(tight)}局面（{tight/tot*100:.0f}%）で上下が一致</strong>しました。残りは、240手先まで読んでも上下の値が離れたままの局面です。</p>
<p>開始の形は、4×4では上限なしでも引き分けと確定しました。6×6は、<strong>先手が損をしないことまでは確定</strong>、得をするとしても平均+{math.ceil(float(up0)*1000)/1000:.3f}以下、というところまでです。ぴったり0とは言い切れていません。</p>

{h2('cpu', 'このサイトのCPUはどのくらい強いか')}
<p>CPUには、プレイヤーと同じく<strong>相手の正体を渡していません</strong>。動きかたの癖（取られそうなときに逃げたか、すみに着いたのに出なかったか）だけから推測します。「つよい」は最後の4個になると、この記事と同じ計算を5手先まで行い、割合に従って手を混ぜます。先手と後手を1局ごとに入れかえて対戦させました。</p>
{table(['大きさ', '対戦', '勝ち', '負け', '引き分け', '平均手数'], [[size[z], f'{lv[int(a)]} 対 {lv[int(b)]}', w, l, d, f'{float(p):.0f}手'] for z, a, b, n, w, l, d, p in bn])}
<p>「つよい」どうしの差を細かく比べられる局数ではないので、強さの順番の目安として見てください。</p>

{h2('jissen', '遊ぶときに使える話')}
<ul><li><strong>赤も青と同じように走らせる。</strong>青しか走らない人は、走った瞬間に取られます。終盤の計算では、走るのが青だけのときがいちばん損でした。</li>
<li><strong>守るときは、毎回は取らない。</strong>すみへ来たおばけを必ず取る人は、赤を送りこまれます。手計算の例では、取るのは3回に1回でした。</li>
<li><strong>すみに着いて出なかったおばけは赤。</strong>青なら出れば勝ちなので、もう疑う必要はありません。そのまま放っておけます。</li>
<li><strong>迷ったら、見抜くほうに手を使う。</strong>自分の色がばれる損より、相手の色が分かる得のほうが大きいからです。</li></ul>

{h2('faq', 'よくある質問')}
<h3>おばけ合戦は、ガイスターとどこが違いますか？</h3>
<p>動かしかたと勝ち負けの決まりは同じです。盤の小さい設定、最後の4個から始める設定、1回だけ正体を見られる「のぞき見」、100手で引き分けの決まりは、このサイトで加えました。公式のゲームではありません。</p>
<h3>割合どおりに指せば、必ず勝てますか？</h3>
<p>勝てません。割合どおりに指すことで守られるのは「どんな相手にも、平均でこの値より悪くならない」ことです。1局ごとの勝ち負けは変わります。相手に癖があるなら、それを突くほうが得になることもあります。</p>
<h3>赤2個・青1個のような、もう少し多い終盤は？</h3>
<p>この記事では計算していません。1個ふえると「どれが青か」の通りが増えて、同じやりかたでは格子の目が一気に増えます。</p>

{h2('data', '計算の方法と検算')}
<p>局面ごとに「自分の1個目が青である見込み」と「相手の1個目が青である見込み」を細かく区切り、その全部の組み合わせで値を求めています。手番の人は正体ごとに手の割合を変えられるので、値のグラフは見込みについて上にふくらんだ形になります。1手ごとに「いちばん得な手の値をとり、へこみを直線でうめる」をくり返すと、配合まで含めた最善の値になります。</p>
<p>6×6は見込みを12等分、4×4以下は24等分しています。</p>
<div class="info-box"><p class="info-box-title">別の解きかたとの照合</p>
<p>同じ問題を、<strong>見込みの区切りも、上の計算法も使わない別のプログラム</strong>で解き直しました。ゲームの木を全部ひらき、作戦そのものを変数にした線形計画です。ルールも別に書いています。<b>{vt[1]}局面</b>（うち{vt[2]}局面は半端な値）で、<b>差は最大 {vt[4]}</b>。ただしこの方法は木が大きくなりすぎるので、比べたのは4〜6手先までの読みです。</p></div>
<div class="info-box"><p class="info-box-title">遊べるゲームとの照合</p>
<p>ゲームが使っている決まりを、別に書いたPythonの決まりと<b>{x1[1]}局・のべ{c(x1[2])}手</b>で突き合わせて、ちがい<b>{x1[3]}</b>。CPUの読みの値も<b>{x2[1]}局面</b>で解析プログラムと一致しました。</p>
<p>CPUが正体を盗み見ていないかも調べました。相手の色だけを入れかえた盤を2つ用意し、同じ乱数で指させて<b>{x3[1]}回</b>くらべ、手が変わったのは<b>{x3[2]}回</b>です。</p></div>
<h3>公開しているもの</h3>
<ul><li><code>hub/analysis/obake/obake.c</code> — 解析プログラム本体</li><li><code>hub/analysis/obake/verify-lp.py</code> — 線形計画での検算</li><li><code>hub/analysis/obake/make-article.py</code> — 出力からこの記事の数字と図を作る</li><li><code>hub/analysis/obake/browser/</code> — ゲームとの照合と、CPUの強さ測定</li></ul>
<a href="/games/obake" class="cta">おばけ合戦であそぶ<span class="cta-sub">無料・登録不要。「さいごの4個」からも始められます</span></a>
'''
toc = '<div class="toc"><p class="toc-title">この記事の内容</p><ol>' + ''.join(f'<li><a href="#{i}">{t}</a></li>' for i, t in H2) + '</ol></div>'
TITLE = 'ガイスターの終盤を正体が隠れたまま解いた｜だますべき割合は計算で決まる'
DESC = f'相手の駒の正体が見えないガイスター。残り4個の終盤{c(tot)}局面を、6×6の盤で正体が隠れたまま解きました。すみへ走る駒は青だけだといちばん損で、赤を半分ほどまぜるのが最善。相手の色が見えると得はほぼ2倍になる一方、自分の色がばれても損は小さめでした。'
src = open(BLOG + 'blokus-complete-analysis.html', encoding='utf-8').read()
def sub(p, r, s):
    n, k = re.subn(p, lambda m: r, s, count=1, flags=re.S); assert k == 1, p; return n
new = src
new = new.replace('blokus-complete-analysis.html', 'obake-complete-analysis.html').replace('https://boardgamecat.com/games/blokus', 'https://boardgamecat.com/games/obake').replace('"name": "ブロックス・デュオ"', '"name": "おばけ合戦"').replace('#5e45a8', '#2f5d73')
new = sub(r'<title>.*?</title>', f'<title>{TITLE} - ボドゲ広場</title>', new)
new = sub(r'<meta name="description" content=".*?"', f'<meta name="description" content="{DESC}"', new)
new = sub(r'<meta property="og:title" content=".*?"', f'<meta property="og:title" content="{TITLE} - ボドゲ広場"', new)
new = sub(r'<meta property="og:description" content=".*?"', f'<meta property="og:description" content="{DESC}"', new)
new = sub(r'"headline": ".*?"', f'"headline": "{TITLE}"', new); new = sub(r'"description": ".*?"', f'"description": "{DESC}"', new)
new = sub(r'<!-- breadcrumb-jsonld -->.*?<!-- /breadcrumb-jsonld -->', '', new)
new = sub(r'    /\* ピースの図。.*?(?=  </style>)', '    .card-table th, .card-table td { white-space: normal; }\n    .obfig { padding: 14px 8px; }\n    .obfig text { font-size: 12px; fill: #514328; }\n', new)
new = sub(r'<span class="current-bc">.*?</span>', '<span class="current-bc">ガイスターの終盤を解く</span>', new)
new = sub(r'<h1>.*?</h1>', '<h1>ガイスターの終盤を<br>正体が隠れたまま解いた</h1>', new)
new = sub(r'<div class="lead">.*?(?=\s*<div class="author-box">)', f'<div class="lead">{LEAD}</div>\n{toc}\n{body}', new)
new = sub(r'<div class="related-list">.*?</div>', '''<div class="related-list">
        <a class="related-link" href="/blog/blokus-complete-analysis.html">ブロックス・デュオを7×7まで読み切った</a>
        <a class="related-link" href="/blog/hex-complete-analysis.html">ヘックスの5×5を読み切った</a>
        <a class="related-link" href="/blog/bluff-game-tips.html">ブラフゲームのコツ</a>
      </div>''', new)
core = lambda t: re.search(r'<div class="lead">.*?<div class="author-box">', t, re.S)[0]
if '--check' in sys.argv:
    ok = core(open(OUT, encoding='utf-8').read()) == core(new)
    print('make-article: 記事の本文と出力が' + ('一致' if ok else '合わない')); sys.exit(not ok)
open(OUT, 'w', encoding='utf-8').write(new); print('書いた', len(core(new)))
