#!/usr/bin/env python3
"""記事の本文を out_*.txt から組み立てる。数字は手で書かない。--check で食いちがいだけ見る。"""
import os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); BLOG = HERE + '/../../public/blog/'; OUT = BLOG + 'reversi-complete-analysis.html'
rd = lambda n: open(f'{HERE}/out_{n}.txt', encoding='utf-8').read()
CK, SX, ST, MT, RU, CC, EA, SK = [rd(n) for n in ('check', 'six', 'stars', 'match', 'rules', 'crosscheck', 'early', 'saikyo')]; F0 = float
assert '手目 ちがい 0' in CK and CK.count('一致') == 6 and '通り ちがい 0' in CK and 'ちがう' not in CK
assert len(re.findall(r'以上: はい', SX)) == 2 and len(re.findall(r'より大きい: いいえ', SX)) == 2
pl, _ = re.search(r'照合 (\d+) 通り ちがい (\d+)', CK).groups(); c = lambda n: f'{int(n):,}'
six = sum(int(x) for x in re.findall(r'たがいちがい.*局面 (\d+)', SX))
ma = {s: t for s, t in re.findall(r'== 星 (\d) つ\n(.*?)(?=== |\Z)', MT, re.S)}
def vs(st, a, b):
    m = re.search(rf'^{re.escape(a)} 対 {re.escape(b)} (\d+)局 勝 (\S+) 分 (\S+) 負 (\S+)', ma[st], re.M); return m[2], m[3], m[4]
def same(st, a): m = re.search(rf'^同じ者どうし {re.escape(a)} (\d+)局 先手勝 (\S+) 分 (\S+) 後手勝 (\S+) ｜.*20手目 (\S+) 30手目 (\S+) 40手目 (\S+) 50手目 (\S+)', ma[st], re.M); return m.groups()
ru = {s: (int(n), t) for s, n, t in re.findall(r'== 残り 14 マス、星 (\d)、(\d+) 局面\n(.*?)(?=== |\Z)', RU, re.S)}
def rl(st, name): return tuple(float(x) for x in re.search(rf'^{re.escape(name)} ｜(\d+) 回 最善だった (\S+) 平均の損 (\S+) 勝ちや引き分けをのがす (\S+)', ru[st][1], re.M).groups())
EN = [int(x) for x in re.findall(r'置きかた (\d+) 通り  先手が最初', EA)][::2]; EP = re.findall(r'先手が最初の番で全滅させられる (\S+)%', EA)[::2]
assert len(EN) == 2 and F0(EP[1]) == 0
star = {k: tuple(int(x) for x in v) for k, *v in re.findall(r'(\dx\d) 星4つの置きかた (\d+) 通りのうち (\d+) 通り  先手勝ち (\d+) 引き分け (\d+) 後手勝ち (\d+)', ST)}
assert all(v[0] == v[1] for v in star.values()) and len(star) == 2 and star['4x6'][4] > 0
xs = re.findall(r'^CPU(\d) 星(\d) 相手(\S+)  画面 (\d+)局 勝(\S+) 負\S+  写し 勝(\S+) .*の (\S+) 倍', CC, re.M); assert len(xs) == 6 and 'JSエラー 0' in CC and all(abs(float(x[6])) < 3 for x in xs)
MIN, MM, MOB, RG, RX, RN, RM, RD, SA, SS = 'いつも少なく取る', '序盤だけ少なく、あとは多く', '相手の置ける所を減らす', '角は取る・角のまわりは避ける', '角のまわりを避けて多く取る', '角のまわりを避けて少なく取る', '角のまわりを避けて相手の置ける所を減らす', '4手先まで読む', '星はどこでも取る', '角のまわり以外の星は取る'
F = lambda x: float(x); eq4n = same('4', RM)
SI = rd('site')
sk = re.findall(r'^最強（後手） 対 (\S+) 星(\d) (\d+)局 (\d+)ミリ秒 勝 (\S+) 負', SK, re.M); assert len(sk) == 6 and all(float(x[4]) == 100 for x in sk) and 'ちがい 0' in SK; skn = sum(int(x[2]) for x in sk)
st = lambda s, a, b: re.search(rf'^{re.escape(a)} 対 {b} 星{s} \d+局 勝 (\S+)', SI, re.M)[1]
# 文章で言い切ることを、ここで確かめる
assert F(vs('0', MIN, 'ふつう')[0]) < 40 and abs(F(vs('0', MM, 'ふつう')[0]) - F(vs('0', MM, 'ふつう')[2])) < 4
assert F(vs('0', RX, 'ふつう')[0]) > F(vs('0', RN, 'ふつう')[0]) and F(vs('0', RM, 'つよい')[0]) > 60 > 50 > F(vs('0', RX, 'つよい')[0])
assert F(vs('0', RM, RN)[0]) > 75 and F(vs('0', RD, 'つよい')[0]) > 95
assert abs(F(vs('4', SS, RM)[0]) - F(vs('4', SS, RM)[2])) < 2 and F(st('4', SS, 'つよい')) > F(st('4', RM, 'つよい')) + 3 and F(vs('4', SA, RM)[0]) < F(vs('4', SA, RM)[2])
assert F(st('4', SS, 'つよい')) > 60 and F(st('0', RM, 'つよい')) > 50
assert F(vs('0', MIN, 'よわい')[0]) < 45 and all(abs(F(same('4', x)[1]) - F(same('4', x)[3])) < 8 for x in ('ふつう', 'つよい', RM, SS))
P = lambda n, d: f'{n / d * 100:.1f}'
pw = {k: P(v[2], v[1]) for k, v in star.items()}
def table(h, rows): return '<div class="table-wrap"><table class="card-table"><thead><tr>' + ''.join(f'<th>{x}</th>' for x in h) + '</tr></thead><tbody>' + ''.join('<tr>' + ''.join(f'<td{" class=\"card-num\"" if i else ""}>{x}</td>' for i, x in enumerate(r)) + '</tr>' for r in rows) + '</tbody></table></div>'
def board():
    o = '<svg viewBox="0 0 330 330" role="img" aria-label="角と、角のまわりの12マス" style="width:100%;max-width:300px;height:auto;display:block;margin:0 auto">'
    for r in range(8):
        for q in range(8):
            a, b = min(r, 7 - r), min(q, 7 - q); k = '角' if a + b == 0 else '×' if a == b == 1 else '△' if a + b == 1 else ''
            f = {'角': '#e9b94a', '×': '#d98a72', '△': '#efc3b3', '': '#a9c58b'}[k]
            o += f'<rect x="{5 + q * 40}" y="{5 + r * 40}" width="40" height="40" fill="{f}" stroke="#4a3524" stroke-width="1.2"/>'
            if k: o += f'<text x="{25 + q * 40}" y="{31 + r * 40}" text-anchor="middle" font-size="16" font-weight="700">{k}</text>'
            if (r, q) in ((3, 3), (4, 4), (3, 4), (4, 3)): o += f'<circle cx="{25 + q * 40}" cy="{25 + r * 40}" r="15" fill="{"#fffaf0" if r == q else "#3a2a1c"}" stroke="#3a2a1c" stroke-width="1.5"/>'
    return o + '</svg>'
R0 = ru['0'][0]
bars = [('いちばん多く取る',) * 2, ('でたらめ',) * 2, ('いちばん少なく取る',) * 2, ('角と角のまわりだけ気にする', RG), ('相手の置ける所をいちばん減らす',) * 2]
def chart():
    mx = max(rl('0', n)[2] for _, n in bars); o = f'<svg viewBox="0 0 340 {len(bars) * 46 + 6}" role="img" aria-label="決まりごとの平均の損" style="width:100%;height:auto;display:block">'
    for i, (l, n) in enumerate(bars):
        v = rl('0', n)[2]; w = v / mx * 270; col = '#0b7ab8' if '置ける所' in l else '#b9a58c'
        o += f'<text x="0" y="{i * 46 + 15}">{l}</text><path d="M0 {i * 46 + 22}h{w - 4:.1f}q4 0 4 4v8q0 4 -4 4H0z" fill="{col}"/><text x="{w + 8:.1f}" y="{i * 46 + 35}" font-weight="700">{v:.1f}個</text>'
    return o + '</svg>'
H2 = []
def h2(i, t): H2.append((i, t)); return f'<h2 id="{i}">{t}</h2>'
p3 = lambda t: [x + '%' for x in t]
sx, sc, so, sa, ss = [rl('0', n) for n in ('手: 角のななめ隣（角が空き）', '手: 角のたてよこ隣（角が空き）', '手: それ以外', '手: 角', 'でたらめ')]
s4, s4s = rl('4', '手: 星'), rl('4', '手: 星（角のまわり以外）')
eq0, eq4 = same('0', RM), same('4', SS); r0, r4 = same('0', 'よわい'), same('4', 'よわい'); n4 = same('4', 'ふつう'); n0 = same('0', 'ふつう'); t4 = same('4', 'つよい')
few = re.search(r'割合 (\S+)', ru['0'][1])[1]; assert 45 < F(few) < 55 and F(sx[1]) < 25
LEAD = 'リバーシの攻略といえば「序盤は少なく取れ」「角のとなりに打つな」。本当にそうなのか、打ちかたどうしを何万局も戦わせて確かめました。すると、<strong>「少なく取る」だけを守る人は、いちばん多く取る人に負け越しました</strong>。数えるべきものは、石の数ではなかったのです。あわせて、2023年に出た「最善どうしなら引き分け」という論文の紹介と、このサイトの「おかわりマス」の計算ものせています。'
body = f'''
{h2('kotae', '先に答え')}
<div class="info-box"><p class="info-box-title">この記事で分かること</p><ul>
<li><strong>数えるのは「相手が次に置ける所」。</strong>それがいちばん少なくなる手を選ぶ。</li>
<li><strong>角のまわり12マスは避ける。</strong>1つだけ守るなら、「ふつう」との対戦でいちばん効きめが大きかった。</li>
<li><strong>「序盤は少なく取る」だけでは、強くならない。</strong></li>
<li><strong>おかわりマスは、出る場所しだいで不公平になる。</strong>このサイトの置きかたも、計算の結果を見て直しました。</li></ul></div>

{h2('senko', 'これまでに分かっていたこと')}
<ul><li><strong>ふつうの盤（8×8）は引き分け。</strong>2023年10月、Hiroki Takizawa さんが「両者が最善なら引き分け」とする<a href="https://arxiv.org/abs/2310.19387">論文</a>を公開しました。プログラムが調べた局面は、のべ約150京（1.5×10の18乗）。論文の公開サイトに出たもので、この記事を書くときに見たのは2024年1月の第3版です。</li>
<li><strong>6×6の盤は後手の勝ち。</strong>1993年に Joel Feinstein さんが、黒16・白20になると<a href="https://www.maths.nottingham.ac.uk/plp/pmzjff/Othello/6x6sol.html">発表</a>しました。</li>
<li><strong>細長い盤は先手の勝ち。</strong>2015年に宮崎大学の竹下祐輝さんと池田諭さんが、4×4から4×10、6×6までをまとめて<a href="https://miyazaki-u.repo.nii.ac.jp/records/4739">計算</a>しています。</li></ul>
<p>つまり「ふつうのリバーシは、先手と後手のどちらが勝つのか」は、この記事の発見ではありません。<strong>この記事で新しく計算したのは、攻略の決まりがどれだけ効くかと、オリジナルルールの「おかわりマス」</strong>です。</p>

{h2('chiisai', '小さい盤の答えを、計算し直した')}
<p>まず、論文の答えを自分たちのプログラムで解き直しました。同じ答えが出れば、プログラムが正しい目印になります。</p>
{table(['盤（たて×よこ）', '最善どうしの結果', '論文と'], [['4×4', '後手の勝ち（3対11）', '一致'], ['4×6', '先手の勝ち（20対4）', '一致'], ['4×8', '先手の勝ち（28対0）', '一致'], ['6×6', '後手の勝ち（16対20）', '一致'], ['8×8', '引き分け（論文の結果）', '解いていない']])}
<p>石の数は、論文にある最終結果です。計算し直したのは石の差で、4×8のように相手の石がなくなったときは、空きマスも勝った側に足しています。6×6では、のべ{six / 1e8:.0f}億の局面を調べました。8×8は計算の量がけたちがいに大きく、ここでは解いていません。</p>

{h2('sukunaku', '「少なく取る」だけでは勝てない')}
<p>決まりを1つだけ守る人を作り、このサイトのCPU「ふつう」と戦わせました。「ふつう」は、ほぼ<strong>いちばん多く裏返せる手</strong>を選びます。攻略でよく「やってはいけない」と言われる打ちかたです。</p>
{table(['守る決まり', '勝ち', '分け', '負け'], [[l] + p3(vs('0', n, 'ふつう')) for l, n in (('いつも少なく取る', MIN), ('序盤だけ少なく取り、あとは多く取る', MM), ('相手の置ける所を減らす', MOB), ('角は取り、角のまわりを避ける', RG), ('角のまわりを避け、相手の置ける所を減らす', RM))])}
<p class="knote">おかわりマスなし。2万局ずつ、先手と後手は半分ずつ。同じくらいよい手が並んだら、くじで選びます。「序盤」は最初の20手です。</p>
<p>いつも少なく取る人は、{vs('0', MIN, 'ふつう')[0]}%しか勝てません。でたらめに打つ「よわい」が相手でも{vs('0', MIN, 'よわい')[0]}%で、負け越しです。序盤だけ少なく取っても、ほぼ互角どまりです。</p>
<p>「少なく取れ」は、まったくの間違いではありません。ねらいは<strong>相手の置ける所を減らすこと</strong>で、少なく取るのは、そのための目安です。ただ、裏返す数だけを見ても、相手の置ける所はうまく減らせないのです。角のまわりを避ける人どうしで比べると、相手の置ける所を数える人は、裏返す数の少なさで選ぶ人に{vs('0', RM, RN)[0]}%勝ちました。</p>

{h2('shuuban', '終盤を読み切って、もう一度たしかめた')}
<p>対戦の結果は、相手の打ちかたに左右されます。そこで、残り14マスの局面を{c(R0)}個集め、<strong>すべての手を最後まで読み切りました</strong>。正解が分かるので、決まりに従うと平均で何個損をするかを数えられます。</p>
<div class="info-box obfig"><p class="info-box-title">最善の手とくらべた、石の差の損（1手あたりの平均）</p>{chart()}</div>
<p>「少なく取る」は、でたらめより少しましな程度でした。「相手の置ける所をいちばん減らす」は、{rl('0', '相手の置ける所をいちばん減らす')[1]:.0f}%の局面で、選んだ手がそのまま最善です。</p>
<p>「石が少ないほうが有利」という言いかたも確かめました。読み切りで勝っている側の石が少なかった割合は{few}%。<strong>石の数を見ても、どちらが勝っているかはほとんど分かりません。</strong></p>

{h2('kado', '角のまわりは、本当に危ない')}
<div class="info-box obfig">{board()}</div>
<p>角に置いた石は、二度と裏返りません。角のとなりに自分の石を置くと、相手がそれをはさんで角に入れるようになります。避けるのは、×と△を合わせた12マスです。同じ残り14マスの局面で、手の場所ごとに損を数えました。</p>
{table(['手の場所', '最善だった', '平均の損'], [[l, f'{x[1]:.0f}%', f'{x[2]:.1f}個'] for l, x in (('角', sa), ('× 角のななめ隣', sx), ('△ 角のたてよこ隣', sc), ('それ以外', so))])}
<p class="knote">×と△は、その角がまだ空いているときだけ数えています。</p>
<p>ただし、×や△が最善だったことも、7回に1回ほどあります。終盤でほかの手がもっと悪いときは、迷わず打ってかまいません。</p>

{h2('okawari', 'おかわりマスは、出る場所しだいで不公平になる')}
<p>「おかわりマス」は、星のマスに置くと続けてもう1手打てるルールです。計算しているうちに、<strong>置き場所の決めかたに穴がある</strong>と分かりました。</p>
<p>はじめは、角と中央の4マスだけを避けて、星を4つ出していました。ところが、最初に置ける4マスのどれかに星があると、先手は続けて2手打って、後手の石を全部消せます。後手は一度も打てないまま負けます。{c(EN[0])}通りの置きかたを全部調べると、<strong>{EP[0]}%でこれが起きました</strong>。</p>
<p>そこで2026年12月23日に、中央の4×4にも星を出さない決まりに変えました。この置きかた{c(EN[1])}通りでは、一度も打てずに負ける形は{EP[1]}%です。</p>
<h3>直したあとは、ほぼ互角</h3>
<p>同じ打ちかたどうしで2万局ずつ戦わせた、先手と後手の勝ちの割合です。8×8は解けないので、対戦で見ています。</p>
{table(['打ちかた', '先手', '後手'], [[l, x[1] + '%', x[3] + '%'] for l, x in (('CPU「ふつう」', n4), ('CPU「つよい」', t4), ('角のまわりを避け、相手の置ける所を減らす', eq4n), ('さらに、角のまわり以外の星を取る', eq4))])}
<h3>小さい盤では、後手が勝つ置きかたも</h3>
<p>小さい盤で、4つの星の置きかたを全部読み切りました。角と中央の4マス、最初に置ける4マスには出さない場合です。</p>
{table(['盤', '星なし', '星の置きかた', '先手が勝つ置きかた'], [[k.replace('x', '×'), '先手の勝ち', c(v[0]) + '通り', pw[k] + '%'] for k, v in star.items()])}
<p>どちらも、星がなければ先手の勝ちです。4×6では、{star['4x6'][0]}通りのうち{star['4x6'][4]}通りで、後手の勝ちに変わりました。星は、先手だけの味方ではありません。</p>
<h3>星は、見えたら取るべきか</h3>
<p>いつでも得、ではありませんでした。角のまわりを避けて相手の置ける所を減らす人に、星の決まりを足して、もとの人と戦わせた結果です。</p>
{table(['足した決まり', '勝ち', '分け', '負け'], [['どこの星でも取る'] + p3(vs('4', SA, RM)), ['角のまわりの星だけは取らない'] + p3(vs('4', SS, RM))])}
<p>もう1手打てても、角をわたしては引き合いません。角のまわり以外の星なら、互角の相手とは差がつかず、下の表のとおりCPU「つよい」には勝ちやすくなりました。取るなら、<strong>角のまわり以外</strong>にしましょう。</p>

{h2('cpu', 'このサイトのCPUに勝つには')}
<p>「つよい」は、マスごとの点数と、裏返す数で手を決めています。先は読みません。ここでは、このサイトと同じく<strong>人がいつも先手</strong>で、2万局ずつ戦わせました。</p>
{table(['守る決まり'] + [f'<span style="white-space:nowrap">{x}</span>' for x in ('星なし', '星あり')], [[l, st('0', n, 'つよい') + '%' if z else '—', st('4', n, 'つよい') + '%'] for l, n, z in (('いつも少なく取る', MIN, 1), ('角は取り、角のまわりを避ける', RG, 1), ('角のまわりを避け、相手の置ける所を減らす', RM, 1), ('さらに、角のまわり以外の星を取る', SS, 0))])}
<p class="knote">「つよい」に勝った割合。はじめの設定は「星あり」です。</p>
<p>下の「こうする」の4つを守れば、はじめの設定（星あり）の「つよい」に{st('4', SS, 'つよい')}%勝てる計算です。先を読む力がつくと、さらに上がります。4手先まで読むプログラムは、星なしで{st('0', RD, 'つよい')}%でした（4,000局）。</p>
<p>もの足りなくなったら、2026年12月23日に足した<strong>「最強」</strong>をどうぞ。時間いっぱい先を読みます。「つよい」、でたらめ、上の4つを守る人を相手に、星あり・星なしで合わせて{skn}局ためし、すべて「最強」が勝ちました（1手に使う時間は、本番より短い{int(sk[0][3]) / 1000:g}秒）。</p>

{h2('jissen', '遊ぶときは、こうする')}
<ol><li>角に置けるなら、置く。</li><li>空いている角のまわり12マスは、ほかに手があるかぎり避ける。</li><li>残った手のうち、<strong>打ったあとに相手の置ける所がいちばん少なくなる手</strong>を選ぶ。</li><li>おかわりマスは、角のまわりでなければ取る。</li></ol>
<p>3つ目は、慣れないうちは大変です。「この手を打つと、相手はどこに置ける？」と指で数えるところから始めてみてください。</p>
<div class="warn-box"><p class="warn-label">角でさえ、いつも最善ではない</p><p>残り14マスの局面で、角が最善だったのは{sa[1]:.0f}%でした。ほかに急ぐ所があるなら、角を後回しにするのも手です。それでも平均の損は、ほかの場所よりずっと小さくすみます。迷ったら角を選びましょう。</p></div>

{h2('data', '計算の方法と検算')}
<div class="info-box"><p class="info-box-title">確かめたこと</p><ul>
<li><b>盤のつくり。</b>ふつうの盤で、10手目までの手順の数を数え、<a href="https://oeis.org/A124004">知られている数</a>とすべて一致しました。</li>
<li><b>論文との照合。</b>4×4・4×6・4×8・6×6の結果が、はじめの石のならびを変えたもの（リバーシ盤）もふくめて、8つとも一致しました。</li>
<li><b>おかわりマス。</b>枝を切らない素朴なプログラムと、4×4で星の数と場所を変えた{pl}通りを比べ、すべて一致しました。</li>
<li><b>「最強」の読み。</b>終わりに近い300局面で、枝を切らない素朴な読み切りと同じ値の手を選ぶことを確かめました。</li>
<li><b>本物の画面との照合。</b>CPUの打ちかたは写したものなので、実際のゲーム画面でも{xs[0][3]}局ずつ、6通りの組み合わせで打たせました。勝率の食いちがいは、どれも偶然のゆれで説明できる大きさでした。</li></ul></div>
<p>残り14マスの局面は、CPUや上の決まりで打たせた対戦の途中から集めました。ときどき、でたらめな手もまぜています。上手な人どうしの局面では、割合が変わるかもしれません。序盤と中盤は読み切れないため、「少なく取る」の良し悪しは対戦の結果だけで見ています。</p>
<h3>計算に使ったもの</h3>
<ul><li><code>hub/analysis/reversi/rev.hpp</code> — 盤と読み切り</li><li><code>hub/analysis/reversi/check.cpp</code>・<code>six.cpp</code> — 論文との照合</li><li><code>hub/analysis/reversi/stars.cpp</code>・<code>early.cpp</code> — おかわりマス</li><li><code>hub/analysis/reversi/match.cpp</code>・<code>site.sh</code>・<code>rules.cpp</code> — 決まりの良し悪し</li><li><code>hub/analysis/reversi/saikyo.cjs</code> — 「最強」の強さ</li></ul>
<a href="/games/reversi" class="cta">リバーシであそぶ<span class="cta-sub">無料・登録不要。置ける所に印が出ます</span></a>
'''
toc = '<div class="toc"><p class="toc-title">この記事の内容</p><ol>' + ''.join(f'<li><a href="#{i}">{t}</a></li>' for i, t in H2) + '</ol></div>'
TITLE = 'リバーシは「少なく取る」だけでは勝てない｜攻略の決まりを計算で確かめた'
DESC = f'リバーシの攻略「序盤は少なく取れ」「角のとなりに打つな」を、対戦と終盤の読み切りで確かめました。数えるべきは石ではなく、相手の置ける所。最善どうしなら引き分けという2023年の論文の紹介と、ローカルルール「おかわりマス」の計算つき。'
src = open(BLOG + 'shinkei-complete-analysis.html', encoding='utf-8').read()
def sub(p, r, s):
    n, k = re.subn(p, lambda m: r, s, count=1, flags=re.S); assert k == 1, p; return n
new = src.replace('shinkei-complete-analysis.html', 'reversi-complete-analysis.html').replace('https://boardgamecat.com/games/shinkei', 'https://boardgamecat.com/games/reversi').replace('"name": "神経衰弱"', '"name": "リバーシ"').replace('#2b6568', '#46651f')
new = sub(r'<title>.*?</title>', f'<title>{TITLE} - ボドゲ広場</title>', new)
for k in ('name="description"', 'property="og:description"'): new = sub(rf'<meta {k} content=".*?"', f'<meta {k} content="{DESC}"', new)
new = sub(r'<meta property="og:title" content=".*?"', f'<meta property="og:title" content="{TITLE} - ボドゲ広場"', new)
new = sub(r'"headline": ".*?"', f'"headline": "{TITLE}"', new); new = sub(r'"description": ".*?"', f'"description": "{DESC}"', new)
new = re.sub(r'<!-- breadcrumb-jsonld -->.*?<!-- /breadcrumb-jsonld -->', '', new, flags=re.S)
new = sub(r'<span class="current-bc">.*?</span>', '<span class="current-bc">リバーシの決まりを確かめる</span>', new)
new = sub(r'<h1>.*?</h1>', '<h1>リバーシは「少なく取る」<br>だけでは勝てない</h1>', new)
new = sub(r'<div class="lead">.*?(?=\s*<div class="author-box">)', f'<div class="lead">{LEAD}</div>\n{toc}\n{body}', new)
new = sub(r'<div class="related-list">.*?</div>', '''<div class="related-list">
        <a class="related-link" href="/blog/reversi-strategy.html">リバーシ攻略の基本</a>
        <a class="related-link" href="/blog/shinkei-complete-analysis.html">神経衰弱の2枚目は何をめくるべきか</a>
        <a class="related-link" href="/blog/hex-complete-analysis.html">ヘックスの解析</a>
      </div>''', new)
core = lambda t: re.search(r'<div class="lead">.*?<div class="author-box">', t, re.S)[0]
if '--check' in sys.argv:
    ok = core(open(OUT, encoding='utf-8').read()) == core(new); print('make-article: 記事の本文と出力が' + ('一致' if ok else '合わない')); sys.exit(not ok)
open(OUT, 'w', encoding='utf-8').write(new); print('書いた', len(core(new)))
