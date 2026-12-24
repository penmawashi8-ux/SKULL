#!/usr/bin/env python3
"""記事の本文を out_*.txt から組み立てる。数字は手で書かない。--check で食いちがいだけ見る。"""
import os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); BLOG = HERE + '/../../public/blog/'; OUT = BLOG + 'daifugo-complete-analysis.html'
rd = lambda n: open(f'{HERE}/out_{n}.txt', encoding='utf-8').read(); F = float
MA, LU, WO, TA, CC = [rd(n) for n in ('match', 'luck', 'worth', 'tan', 'crosscheck')]
sec = lambda t: {m[0]: m[1] for m in re.findall(r'^== (.+?)\n(.*?)(?=^== |\Z)', t, re.S | re.M)}
sub2 = lambda t: {m[0]: {x[0]: dict(n=int(x[1]), r=F(x[2]), se=F(x[3]), w=F(x[4]), l=F(x[5])) for x in re.findall(r'^(.+?) ｜(\d+)局 平均順位 (\S+) 標準誤差 (\S+) 1位 (\S+) 4位 (\S+)', m[1], re.M)} for m in re.findall(r'^相手: (.+?) 3人\n(.*?)(?=^相手: |\Z)', t, re.S | re.M)}
ma = {k: sub2(v) for k, v in sec(MA).items()}; ST, HO = ma['打ちかた'], ma['強い札を残す']; YW, FT, TY, RE = 'よわい', 'ふつう', 'つよい', 'おすすめ'; OP = (YW, FT, TY)
BR, NF, LT = 'ペアもいつでも崩す', '上がりが見えても弱い札から', '親で強い札から'; T = lambda i: 'すぐ出す' if i == 99 else f'手札{i}枚以下から'
for o in OP + (RE,):
    v = ST[o]; assert v[RE]['w'] > v[BR]['w'] + 2 and v[RE]['w'] > v[NF]['w'] + 2 and v[LT]['w'] < 17 and v['読む打ちかた']['w'] > v[RE]['w'] + 4; assert v[RE]['w'] > v['CPUつよい']['w'] + 8
assert all(abs(ST[o]['2とAの組も崩さない']['w'] - ST[o][RE]['w']) < 2.5 for o in OP)
for o in (FT, TY): assert HO[o][T(12)]['w'] > HO[o][T(99)]['w'] > HO[o][T(8)]['w'] > HO[o][T(5)]['w'] > HO[o][T(3)]['w'] and HO[o][T(10)]['r'] < HO[o][T(99)]['r'] < HO[o][T(3)]['r']
RL = {k[5:]: v for k, v in ma.items() if k.startswith('ルール: ')}; assert len(RL) == 6
for v in RL.values():
    for o in (FT, TY): assert v[o][RE]['w'] > v[o][BR]['w'] + 4 and v[o][RE]['w'] > v[o][NF]['w'] + 1 and v[o][RE]['w'] > v[o]['CPUつよい']['w'] + 7
for o in (FT, TY): assert ST[o][RE]['w'] - ST[o][BR]['w'] > HO[o][T(99)]['w'] - HO[o][T(3)]['w'] + .5
# --- 同じ局面で「出す」「残す」
wo = {k: {(a, b): (int(n), F(d), F(e)) for a, b, n, d, e in re.findall(r'^(\S+) 手札(\S+) ｜(\d+)回 (\S+) 標準誤差 (\S+)', v, re.M)} for k, v in ((re.match(r'相手: (.+?) 3人', k)[1], v) for k, v in sec(WO).items())}; HN = ('10枚以上', '7〜9枚', '4〜6枚', '3枚以下')
for v in wo.values(): assert v['A', HN[0]][1] < -.04 and v['ジョーカー', HN[0]][1] < -.04 and all(v['2', h][1] > .02 for h in HN) and all(v[c, h][1] > .005 for c in ('A', 'ジョーカー') for h in HN[1:])
# --- 運
lu = {re.match(r'(.+) 4人', k)[1]: {(a, int(b)): (int(n), F(r), F(w), F(l)) for a, b, n, r, w, l in re.findall(r'^(\S+) (\d+) ｜(\d+) 平均順位 (\S+) 1位 (\S+) 4位 (\S+)', v, re.M)} for k, v in sec(LU).items()}; KD, SG, SE = '数字の種類', '2とジョーカーの枚数', '最初の人から数えて'
for v in lu.values(): assert v[SE, 0][2] > v[SE, 1][2] > v[SE, 2][2] > v[SE, 3][2]
# --- 1枚出しだけの2人用
nt, bt = map(int, re.search(r'照合: (\d+)局面 ちがい (\d+)', TA).groups()); assert bt == 0
nd, fw = re.search(r'13枚ずつ (\d+)通り 先手の勝ち (\S+)', TA).groups(); lw, hg = re.search(r'親のとき \d+回 いちばん弱い札で勝てる (\S+) いちばん強い札でも勝てる (\S+)', TA).groups()
nc, mus, rl, rh = re.search(r'あるとき (\d+)回 パスだけが正解 (\d+)回 いちばん弱い札を出して勝てる (\S+) いちばん強い札を出して勝てる (\S+)', TA).groups(); assert int(mus) == 0
C1, C2 = CC.split('== 差が2倍'); xs = re.findall(r'画面 (\d+)局 .*の (\S+) 倍', C1); assert len(xs) == 6 and sum(abs(F(x[1])) > 2 for x in xs) == 1 and 'JSエラー 0' in CC and all(abs(F(x[1])) < 3 for x in xs)
r2 = [(int(n), F(a), F(m), F(z)) for n, a, m, z in re.findall(r'画面 (\d+)局 平均順位 (\S+) .*写し (\S+) .*の (\S+) 倍', C2)]; big = max(abs(F(x[1])) for x in xs)
n2 = sum(x[0] for x in r2); z2 = abs(sum(x[3] for x in r2)) / len(r2) ** .5; assert len(r2) == 3 and z2 < 1.5
P = lambda x: f'{x:.1f}%'
def table(h, rows): return '<div class="table-wrap"><table class="card-table"><thead><tr>' + ''.join(f'<th>{x}</th>' for x in h) + '</tr></thead><tbody>' + ''.join('<tr>' + ''.join(f'<td{" class=\"card-num\"" if i else ""}>{x}</td>' for i, x in enumerate(r)) + '</tr>' for r in rows) + '</tbody></table></div>'
CH = [('残さず、すぐ出す', 99), ('手札が12枚以下になってから', 12), ('10枚以下', 10), ('8枚以下', 8), ('6枚以下', 6), ('3枚以下', 3)]
def chart():
    o = f'<svg viewBox="0 0 340 {len(CH) * 46 + 4}" role="img" aria-label="強い札を残す長さと1位になる割合" style="width:100%;height:auto;display:block">'; mx = max(HO[FT][T(t)]['w'] for _, t in CH)
    for i, (l, t) in enumerate(CH):
        v = HO[FT][T(t)]['w']; w = v / mx * 270; y = i * 46
        o += f'<text x="0" y="{y + 13}">{l}</text><path d="M0 {y + 19}h{w - 4:.1f}q4 0 4 4v10q0 4 -4 4H0z" fill="{"#0b7ab8" if t in (12,) else "#b9a58c"}"/><text x="{w + 8:.1f}" y="{y + 33}" font-weight="700">{v:.1f}%</text>'
    return o + '</svg>'
H2 = []
def h2(i, t): H2.append((i, t)); return f'<h2 id="{i}">{t}</h2>'
val = lambda x: (('出す' if x > 0 else '残す') + f'（{abs(x):.2f}）') if abs(x) >= .02 else 'ほぼ同じ'
row = lambda l, k: [l] + [P(ST[o][k]['w']) for o in OP]
LEAD = f'大富豪では、「2やジョーカーは最後まで取っておけ」とよく言われます。本当に得なのでしょうか。論文を調べ、CPUと何十万局も戦わせて計算しました。答えは<strong>「残すとしても、最初のうちだけ」</strong>。最後まで残すと、1位は減りました。それ以上に大事なのは、<strong>弱いペアを崩さないこと</strong>でした。'
body = f'''
{h2('kotae', '先に答え')}
<div class="info-box"><p class="info-box-title">この記事で分かること</p><ul>
<li><strong>強い札を最後まで残すのは損。</strong>残して少し得をするのは、手札が10枚以上あるうちだけでした。</li>
<li><strong>いちばん効くのは、K以下のペアを崩さないこと。</strong>出せるペアを崩して1枚出すより、パスするほうが勝てます。</li>
<li><strong>上がりが見えたら、強い札から出す。</strong>弱い札は、最後の1組だけ残します。</li>
<li><strong>「おすすめ」の打ちかたなら、CPU「つよい」3人が相手でも{P(ST[TY][RE]['w'])}で1位になれます。</strong>同じ強さなら25%です。</li></ul></div>

{h2('senko', 'これまでに分かっていたこと')}
<p>大富豪は、大学の研究でもよく使われるゲームです。電気通信大学では、プログラムどうしの大会も開かれています。</p>
<ul><li><strong>強い札を残す効果は、大きくない。</strong>2015年に、岡山県立大学の田頭幸三さんたちが、大会で優勝したプログラムの打ちかたを1つずつ変えて<a href="https://ipsj.ixsq.nii.ac.jp/records/142573">強さを比べました</a>。強い札を残す打ちかたの「有効性は高くない」としています。いっぽう、勝てそうなら強い札から出す打ちかたは、効果が高いとしました。</li>
<li><strong>弱い札の組は崩さず、強い札の組は崩す。</strong>2008年に、九州工業大学の坂田浩平さんと大橋健さんが<a href="https://ipsj.ixsq.nii.ac.jp/record/97691/files/IPSJ-GPWS2008010.pdf">報告</a>しました。3のような弱い札は2枚・3枚でまとめて出し、2や8は1枚ずつ使うほうが、評価が高くなりました。</li>
<li><strong>1枚出しだけの2人用なら、どちらが勝つかを計算できる。</strong>名古屋大学の木谷裕紀さんと小野廣隆さんが<a href="https://www.kurims.kyoto-u.ac.jp/~kyodo/kokyuroku/contents/pdf/2088-04.pdf">証明</a>しました。手札を見せ合う、簡単にした大富豪の話です。</li>
<li><strong>2枚出しがいつも強いとは限らない。</strong>千里高校の生徒の<a href="https://osaka-senri-hs.net/ssh/images/r01_abstracts.pdf">研究</a>です。Aや2は、1枚ずつのほうが強い場合もあるとしています。</li></ul>
<p>ただ、「強い札は手札が何枚になるまで残すのか」は、見つけられませんでした。<strong>ここから先が、この記事で新しく計算したこと</strong>です。論文とは人数やジョーカーの枚数がちがうので、このサイトの初期設定で計算し直しました。4人、ジョーカー2枚、革命・8切り・♠3返し・スチールセブン・上がり流しありです。</p>

{h2('nokosu', '強い札は、いつまで残すか')}
<p>1枚出しなどで追いかける番に、A・2・ジョーカーを「手札が何枚になるまで出さないか」だけを変えて、CPU3人と戦わせました。</p>
<div class="info-box obfig"><p class="info-box-title">「ふつう」3人を相手に、1位になった割合</p>{chart()}</div>
{table(['強い札を出し始めるとき', '対「ふつう」', '対「つよい」'], [[l] + [P(HO[o][T(t)]['w']) for o in (FT, TY)] for l, t in CH])}
<p class="knote">20万局ずつ。4人が同じ強さなら25%です。上がりが見えたときと、誰かの手札が残り2枚以下のときは、枚数に関係なく出します。</p>
<p>配られる手札は13枚か14枚です。12枚以下まで待つと、すぐ出すより少しだけ1位が増えました。でも<strong>8枚まで待つと、もう損</strong>です。3枚まで抱えると、「ふつう」相手の1位は{P(HO[FT][T(99)]['w'])}から{P(HO[FT][T(3)]['w'])}まで下がりました。</p>
<p>強い札で場を取ると、次に好きな札を出せます。早く場を取れば、それだけ早く弱い札を片づけられます。使わずに持っている間は、ほかの人が弱い札を片づけています。</p>
<h3>残してよいのは、Aとジョーカー。2は出す</h3>
<p>1枚出しの場で、返せる札がA・2・ジョーカーしかないとき、「出す」と「パスして残す」の両方をためしました。どちらを選ぶと順位が上になるかの平均です。</p>
{table(['いちばん弱い返せる札'] + [f'手札{h}' for h in HN], [[c] + [val(wo[FT][c, h][1]) for h in HN] for c in ('A', '2', 'ジョーカー')])}
<p class="knote">相手は「ふつう」3人。かっこの中は、順位がいくつ上がるかの平均です。1手だけのちがいなので、小さく見えます。</p>
<p><strong>2は、手札が何枚でも出すほうが得</strong>でした。Aとジョーカーは、手札が10枚以上あるうちは残し、そのあとは出します。相手をもっと強いプログラムに変えても、出すか残すかの向きは同じでした。</p>

{h2('pair', 'いちばん効くのは、ペアを崩さないこと')}
<p>この記事の「おすすめ」の打ちかたです。</p>
<ol><li>親になったら、いちばん弱い数字を、持っている枚数ぜんぶ出す。</li><li>追いかけるときは、出せる中でいちばん弱い札を出す。ただし<strong>K以下の組は崩さない</strong>。崩すしかないならパスする。8は崩してよい。</li><li>ジョーカーは、手札が6枚以下になってから使う。</li><li>誰かの手札が残り2枚以下になったら、返されにくい札を先に出す。このときは組も崩す。</li><li><strong>場を取れない組が残り1つになったら、場を取れる札から出す。</strong></li></ol>
<p class="knote">場を取れる札は、A・2・8・ジョーカーと、もう誰も返せない組です（ジョーカーで返されることは考えません）。革命のあとは、強さを逆に読みます。</p>
<p>ここから決まりを1つずつ外して、何が効いているのかを調べました。</p>
{table(['打ちかた'] + [f'対「{o}」' for o in OP], [row('<strong>おすすめ</strong>', RE), row('ペアもいつでも崩す', BR), row('上がりが見えても、弱い札から', NF), row('Aや2の組も崩さない', '2とAの組も崩さない'), row('ジョーカーもすぐ出す', 'ジョーカーもすぐ出す'), row('8を手札4枚以下まで残す', '8を手札4枚以下まで残す'), row('親のとき、強い札から出す', LT), row('CPU「つよい」', 'CPUつよい')])}
<p class="knote">1位になった割合。20万局ずつ。</p>
<p>「つよい」が相手のとき、ペアを崩すと1位は{P(ST[TY][RE]['w'])}から{P(ST[TY][BR]['w'])}に落ちます。<strong>「ふつう」が相手でも「つよい」が相手でも、強い札を最後まで残す損より、ペアを崩す損のほうが大きくなりました</strong>。5のペアを崩して1枚出すと、残った5をもう1回、別に片づけなければなりません。手札は1枚減っても、出す回数は減らないのです。</p>
<p>Aや2のペアは、崩しても崩さなくても、大きな差はありません。親のときに強い札から出すのは、はっきり損でした。</p>
<h3>上がりが見えたら、順番を逆にする</h3>
<p>たとえば手札が「4・8・2」なら、場を取れないのは4だけです。親なら、4からではなく8や2から出します。場を取り続けて、最後に4で上がります。先に4を出すと、2を出す番が来ても、最後の1枚を別の人に邪魔されるおそれがあります。</p>

{h2('ryoude', '理論でも、「温存」は必要なかった')}
<p>木谷さんと小野さんが調べた簡単な大富豪では、出せるのは1枚だけ。手札は見せ合い、2人で戦います。どちらが必ず勝てるかは、札の組み合わせを数えるだけで分かります。</p>
<p>まず、小さな手札{nt:,}局面を総当たりで調べ、この判定が全部正しいことを確かめました。次に、13枚ずつ配った{int(nd):,}通りで、最善の打ちかたを調べました。</p>
<ul><li>先に打つ人が必ず勝てる配りは{fw}%。少しだけ先手が有利です。</li>
<li>必ず勝てる人が親のとき、<strong>{lw}%の局面では、いちばん弱い札を出せば勝てます</strong>。いちばん強い札を出しても勝てる局面は{hg}%でした。</li>
<li>必ず勝てる人に出せる札があるとき、「パスしないと負ける」局面は、調べた{int(nc) // 10000:,}万回の中に<strong>1回もありませんでした</strong>。</li></ul>
<p>必ず勝てる局面なら、強い札を取っておくためのパスは必要なかったのです。本物の大富豪はもっと複雑ですが、CPUとの対戦の結果と同じ向きです。</p>

{h2('un', '配られた手札で、どこまで決まるか')}
<p>「おすすめ」の打ちかた4人で{lu[RE][SE, 0][0] // 10000:,}万局戦わせて、手札ごとに1位の割合を数えました。</p>
{table(['2とジョーカーの枚数'] + [f'{i}枚' for i in range(5)], [['1位になる割合'] + [P(lu[RE][SG, i][2]) for i in range(5)]])}
{table(['手札にある数字の種類'] + [f'{i}種類' for i in (7, 8, 9, 10, 11)], [['1位になる割合'] + [P(lu[RE][KD, i][2]) for i in (7, 8, 9, 10, 11)]])}
<p>強い札が多いほど有利なのは当然です。でも、<strong>数字の種類の少なさも、同じくらい大事</strong>でした。種類が少ない手札は、ペアや3枚組が多い手札です。2もジョーカーもないとがっかりする前に、組の数を数えてみてください。</p>
<h3>最初に打つ人が有利</h3>
<p>♦3を持っていて最初に打つ人の1位は{P(lu[RE][SE, 0][2])}、最後に回ってくる人は{P(lu[RE][SE, 3][2])}でした。</p>

{h2('rule', 'ルールを変えても同じか')}
<p>大富豪は、場所によってルールがちがいます。設定を変えて、「つよい」3人と戦わせました。</p>
{table(['ルール', 'おすすめ', 'ペアを崩す', '強い札を3枚まで残す'], [[l] + [P(v[k]['w']) for k in (RE, BR, T(3))] for l, v in [('初期設定', {**ST[TY], T(3): HO[TY][T(3)]})] + [(n, RL[k][TY]) for n, k in (('パスしたら、場が流れるまで出せない', 'パスしたら場が流れるまで出せない'), ('スチールセブンなし', 'スチールセブンなし'), ('8切りなし', '8切りなし'), ('革命なし', '革命なし'), ('ジョーカーなし', 'ジョーカーなし'))]])}
<p class="knote">1位になった割合。20万局ずつ。</p>
<p>ペアを崩さないほうがよいのは、どのルールでも同じでした。強い札を残すほうは、ルールで変わります。<strong>ジョーカーを入れないと、残してもほとんど損をしません</strong>。革命が起きなければ2がいちばん強い札なので、あとで使っても場を取れるからだと考えられます。</p>

{h2('data', '計算の方法と検算')}
<div class="info-box"><p class="info-box-title">確かめたこと</p><ul>
<li><b>論文との照合。</b>ペアを崩さないことと、上がりが見えたら強い札から出すことは、論文と同じ向きの結果になりました。2人用の判定は、総当たりとの食いちがいが{bt}でした。</li>
<li><b>本物の画面との照合。</b>CPUの打ちかたは写したものなので、実際のゲーム画面でも{int(xs[0][0]):,}局ずつ、6通りの組み合わせで遊ばせました。平均順位の差は、5通りが標準誤差（偶然のゆれの目安）の2倍以内でした。1通りだけ{big:.1f}倍だったので、別に{n2:,}局やり直すと{z2:.1f}倍に収まりました。</li></ul></div>
<p>「おすすめ」は、いちばん強い打ちかたではありません。相手の手札を何通りも想像して、最後まで打ってみるプログラムは、「つよい」相手に{P(ST[TY]['読む打ちかた']['w'])}勝ちました。「おすすめ」は{P(ST[TY][RE]['w'])}です。それでも、人が覚えて使える決まりとしては十分に強いと言えます。</p>
<p>4人戦の数字は、プログラムどうしの対戦によるものです。人が相手なら割合は変わります。階段・しばり・上がり禁止・都落ち・カード交換は入れていません。「2上がり禁止」などを使うときは、強い札を最後に残せないので、早めに使いましょう。</p>
<h3>計算に使ったもの</h3>
<ul><li><code>hub/analysis/daifugo/dai.hpp</code> — ルールと打ちかた</li><li><code>hub/analysis/daifugo/match.cpp</code> — 打ちかたとルールの比較</li><li><code>hub/analysis/daifugo/worth.cpp</code> — 出すか残すか</li><li><code>hub/analysis/daifugo/luck.cpp</code> — 手札と席の運</li><li><code>hub/analysis/daifugo/tan.cpp</code> — 1枚出しだけの2人用</li><li><code>hub/analysis/daifugo/crosscheck.cjs</code> — ゲーム画面との照合</li></ul>
<a href="/games/daifugo" class="cta">大富豪であそぶ<span class="cta-sub">無料・登録不要。CPUの強さは3段階</span></a>
'''
toc = '<div class="toc"><p class="toc-title">この記事の内容</p><ol>' + ''.join(f'<li><a href="#{i}">{t}</a></li>' for i, t in H2) + '</ol></div>'
TITLE = '大富豪で強いカードは残すべきか｜最後まで残すと損だった'
DESC = '大富豪で、2やジョーカーは最後まで取っておくべきか。大学の研究を調べたうえで、CPUとの対戦で計算しました。強い札を使い始める時期、ペアを崩さない効果、上がりが見えたときの順番、手札の運まで。'
src = open(BLOG + 'sevens-complete-analysis.html', encoding='utf-8').read()
def sub(p, r, s):
    n, k = re.subn(p, lambda m: r, s, count=1, flags=re.S); assert k == 1, p; return n
new = src.replace('sevens-complete-analysis.html', 'daifugo-complete-analysis.html').replace('https://boardgamecat.com/games/sevens', 'https://boardgamecat.com/games/daifugo').replace('"name": "7並べ"', '"name": "大富豪"').replace('#2f5f8f', '#8a3b43').replace('2026-12-23', '2026-12-24').replace('2026.12.23', '2026.12.24')
new = sub(r'<title>.*?</title>', f'<title>{TITLE} - ボドゲ広場</title>', new)
for k in ('name="description"', 'property="og:description"'): new = sub(rf'<meta {k} content=".*?"', f'<meta {k} content="{DESC}"', new)
new = sub(r'<meta property="og:title" content=".*?"', f'<meta property="og:title" content="{TITLE} - ボドゲ広場"', new)
new = sub(r'"headline": ".*?"', f'"headline": "{TITLE}"', new); new = sub(r'"description": ".*?"', f'"description": "{DESC}"', new)
new = re.sub(r'<!-- breadcrumb-jsonld -->.*?<!-- /breadcrumb-jsonld -->', '', new, flags=re.S)
new = sub(r'<span class="current-bc">.*?</span>', '<span class="current-bc">大富豪の強い札は残すか</span>', new)
new = sub(r'<h1>.*?</h1>', '<h1>大富豪で強いカードは<br>残すべきか</h1>', new)
new = sub(r'<div class="lead">.*?(?=\s*<div class="author-box">)', f'<div class="lead">{LEAD}</div>\n{toc}\n{body}', new)
new = sub(r'<div class="related-list">.*?</div>', '''<div class="related-list">
        <a class="related-link" href="/blog/daifugo-strategy.html">大富豪の勝ち方</a>
        <a class="related-link" href="/blog/daifugo-rules.html">大富豪のルール完全ガイド</a>
        <a class="related-link" href="/blog/sevens-complete-analysis.html">7並べの「止め」は何回まで得か</a>
      </div>''', new)
core = lambda t: re.search(r'<div class="lead">.*?<div class="author-box">', t, re.S)[0]
if '--check' in sys.argv:
    ok = core(open(OUT, encoding='utf-8').read()) == core(new); print('make-article: 記事の本文と出力が' + ('一致' if ok else '合わない')); sys.exit(not ok)
open(OUT, 'w', encoding='utf-8').write(new); print('書いた', len(core(new)))
