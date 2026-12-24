#!/usr/bin/env python3
"""記事の本文を out_*.txt から組み立てる。数字は手で書かない。--check で食いちがいだけ見る。"""
import os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); BLOG = HERE + '/../../public/blog/'; OUT = BLOG + 'sevens-complete-analysis.html'
rd = lambda n: open(f'{HERE}/out_{n}.txt', encoding='utf-8').read(); F = float
PA, LU, WO, HO, TW, CC = [rd(n) for n in ('paper', 'luck', 'worth', 'hold', 'two', 'crosscheck')]
sec = lambda t: {m[0]: m[1] for m in re.findall(r'^== (.+?)\n(.*?)(?=^== |\Z)', t, re.S | re.M)}
# --- 論文の表の再現（失格の札につなげられない＝このサイトのルール）
pa = {(n, r): tuple(map(F, v)) for n, r, *v in re.findall(r'^(.+?) (\d:\d) ｜\d+局 計算 (\S+) : (\S+) 論文 (\S+) : (\S+)', sec(PA)['失格の札につなげられない'], re.M)}; assert len(pa) == 21
assert all((v[0] < v[1]) == (v[2] < v[3]) for v in pa.values())
# --- 止める回数・基準
ho = {re.match(r'相手: (.+) 3人', k)[1]: {m[0]: dict(n=int(m[1]), r=F(m[2]), se=F(m[3]), w=F(m[4]), l=F(m[5]), b=F(m[6]), h=F(m[7])) for m in re.findall(r'^(.+?) ｜(\d+)局 平均順位 (\S+) 標準誤差 (\S+) 1位 (\S+) 4位 (\S+) 失格 (\S+) 止めた数 (\S+)', v, re.M)} for k, v in sec(HO).items()}
YW, FT, TY, ST = 'よわい', 'ふつう', 'つよい', '列の枚数で選び3回止める'; OP = (YW, FT, TY, ST); assert set(ho) == set(OP)
K = lambda i: f'列の枚数で選ぶ・止めは{i}回まで'; T = lambda i: f'3回まで・相手の得が{i}より大きいとき'; EA, LA = '3回まで・手札7枚以上のときだけ', '3回まで・手札6枚以下のときだけ'; SI = 'かんたんな決まり（先に自分の札なし・相手2枚以上なら止める）'; EV = '論文の評価値法'; FAR = '端に近い札から（よわい）'
for o in OP:
    v = ho[o]; assert all(v[K(i)]['w'] < v[K(i + 1)]['w'] and v[K(i)]['r'] > v[K(i + 1)]['r'] for i in range(3)); assert v[EA]['r'] + 3 * v[EA]['se'] < v[LA]['r'] and v[T(1)]['r'] < v[T(3)]['r'] < v[T(4)]['r']; assert v[SI]['r'] < v[TY]['r'] - .08 and abs(v[SI]['r'] - v[EV]['r']) < .08
assert abs(ho[TY][FAR]['w'] - ho[TY]['でたらめ']['w']) < 2 and abs(ho[FT][FAR]['w'] - ho[FT]['でたらめ']['w']) < 2 and all(ho[o][FAR]['r'] > ho[o][K(0)]['r'] + .02 for o in OP)
# --- 止める値打ち
wo = {re.match(r'相手: (.+) 3人', k)[1]: {(int(a), int(b)): (int(n), F(d), F(e)) for a, b, n, d, e in re.findall(r'^自分 (\d) 相手 (\d) ｜ (\d+)回 (\S+) 標準誤差 (\S+)', v, re.M)} for k, v in sec(WO).items()}
for v in wo.values(): assert all(v[0, i][1] > .05 for i in (2, 3, 4, 5)) and all(x[1] < .01 for k, x in v.items() if k[0] or k[1] < 1) and v[0, 1][1] < .01
# --- 運
lu = {}
for k, v in sec(LU).items():
    n = re.match(r'(.+) 4人', k)[1]; g = lambda p: re.search(p, v, re.M)
    lu[n] = dict(seat=[F(x) for x in g(r'^席ごとの1位 (.+)')[1].split()], k7=[F(x) for x in re.findall(r'\d枚 (\S+)', g(r'^7の枚数ごとの1位 (.+)')[1])], fin=F(g(r'あがる人 (\S+)')[1]), bust=F(g(r'失格 (\S+) 誰')[1]), none=F(g(r'誰もあがらない (\S+)')[1]), after=F(g(r'あがれる割合 (\S+)')[1]))
assert all(x['seat'] == sorted(x['seat']) for x in lu.values()) and all(lu[o]['k7'] == sorted(lu[o]['k7'])[::-1] for o in (FT, TY, ST))
# --- 2人
tw = {(int(a), int(b)): (int(n), int(x)) for a, b, n, x in re.findall(r'^(\d)列・各(\d)枚まで: 勝てる局面 (\d+) のうち、.*なくなる (\d+)', TW, re.M)}; assert len(tw) == 12 and all(tw[2, m][1] == 0 for m in range(1, 7)) and tw[3, 4][1] == 0 < tw[3, 5][1]
nt, bt = map(int, re.search(r'終盤の局面 (\d+) ちがい (\d+)', TW).groups()); assert bt == 0
n2, both, nof, nos, nob = map(int, re.search(r'(\d+) 通りの配り 先手の勝ち: 両方止めてよい (\d+)、先手だけ止め禁止 (\d+)、後手だけ止め禁止 (\d+)、両方禁止 (\d+)', TW).groups()); p2 = lambda x: f'{x / n2 * 100:.1f}%'
assert nof < both * .5 and nos > both * 1.5
xs = re.findall(r'画面 (\d+)局 .*の (\S+) 倍', CC); assert len(xs) == 6 and 'JSエラー 0' in CC and all(abs(F(x[1])) < 3 for x in xs)
P = lambda x: f'{x:.1f}%'
def table(h, rows): return '<div class="table-wrap"><table class="card-table"><thead><tr>' + ''.join(f'<th>{x}</th>' for x in h) + '</tr></thead><tbody>' + ''.join('<tr>' + ''.join(f'<td{" class=\"card-num\"" if i else ""}>{x}</td>' for i, x in enumerate(r)) + '</tr>' for r in rows) + '</tbody></table></div>'
def chart():
    o = f'<svg viewBox="0 0 340 {4 * 40 + 4}" role="img" aria-label="止めてよい回数と1位になる割合" style="width:100%;height:auto;display:block">'
    for i in range(4):
        v = ho[FT][K(i)]['w']; w = v / ho[FT][K(3)]['w'] * 230; y = i * 40
        o += f'<text x="0" y="{y + 24}">{i}回</text><path d="M36 {y + 8}h{w - 4:.1f}q4 0 4 4v16q0 4 -4 4H36z" fill="{"#0b7ab8" if i == 3 else "#b9a58c"}"/><text x="{w + 44:.1f}" y="{y + 24}" font-weight="700">{v:.1f}%</text>'
    return o + '</svg>'
H2 = []
def h2(i, t): H2.append((i, t)); return f'<h2 id="{i}">{t}</h2>'
r2 = lambda a: f"{pa[a, '2:2'][2]:.2f} 対 {pa[a, '2:2'][3]:.2f}"; m2 = lambda a: f"{pa[a, '2:2'][0]:.2f} 対 {pa[a, '2:2'][1]:.2f}"
val = lambda x: ('<strong>得</strong>（' if x > .05 else 'ほぼ同じ（' if abs(x) < .01 else '損（') + f'{x:+.2f}'.replace('-0.00', '0.00').replace('+0.00', '0.00').replace('-', '−') + '）'
LEAD = f'7並べは、出せる札をわざと出さない「止め」がおもしろいゲームです。でもパスは3回まで。4回目で失格です。では、止めは何回まで得なのか。論文の打ちかたを再現し、CPUと何万局も戦わせて計算しました。答えは<strong>「3回とも、止めに使ってよい」</strong>。「パスは終盤まで取っておく」は、まちがいでした。'
body = f'''
{h2('kotae', '先に答え')}
<div class="info-box"><p class="info-box-title">この記事で分かること</p><ul>
<li><strong>止めは3回とも使う。</strong>回数を増やすほど、1位が増えました。</li>
<li><strong>止める目安は「その先に自分の札が1枚もなく、相手の札が2枚以上ある」とき。</strong></li>
<li><strong>自分の札が先にある列は、進める。</strong>端に近い札から出すのは、でたらめとほとんど変わりません。</li>
<li><strong>パスは、終盤まで取っておかない。</strong>早いうちに使うほうが得でした。</li></ul></div>

{h2('senko', 'これまでに分かっていたこと')}
<ul><li><strong>4人の7並べでは、「列に残った枚数」で決めると強い。</strong>2018年に、東京農工大学の石川諒人さんと藤田桂英さんが、打ちかたのちがうプログラムを1,000試合ずつ戦わせて<a href="https://ipsj.ixsq.nii.ac.jp/records/186880">報告</a>しました。その列に残った自分の札と相手の札を数え、自分の札が多い列を進めます。どの列も相手の札ばかりなら、止めます。</li>
<li><strong>2人で手札が見えているときの研究もある。</strong>2012年に、同志社大学の深川大路さんが、計算機で勝ち負けの表を作る<a href="https://www.alg.cei.uec.ac.jp/itohiro/Games/120308/120308-12.pdf">研究</a>を発表しています。</li></ul>
<p>2018年の論文のルールは、4人、パス3回、4回目で脱落と、このサイトとほぼ同じです。まず、この結果をやり直しました。</p>
{table(['打ちかた（2人対2人）', '論文', '計算し直し'], [['でたらめ 対 端に近い札から', r2('乱択 対 ルール'), m2('乱択 対 ルール')], ['でたらめ 対 列の枚数で決める', r2('乱択 対 評価値'), m2('乱択 対 評価値')], ['端に近い札から 対 列の枚数で決める', r2('ルール 対 評価値'), m2('ルール 対 評価値')]])}
<p class="knote">1位2点、2位約1.33点、3位約0.67点、4位0点の平均。全員が同じ強さなら1点です。</p>
<p>数字は少しずれますが、<strong>試した21通りの組み合わせすべてで、どちらが強いかは論文と同じ</strong>でした。</p>
<p>ただ、「何回まで止めてよいのか」「どんなときに止めるのか」は、論文には書かれていません。<strong>ここから先が、この記事で新しく計算したこと</strong>です。</p>

{h2('kaisu', '止めは、何回まで得か')}
<p>列の枚数で札を選ぶプログラムに、「自分から止めてよい回数」の上限をつけて、CPU3人と戦わせました。このサイトと同じく、人の側が最初に打ちます。</p>
<div class="info-box obfig"><p class="info-box-title">「ふつう」3人を相手に、1位になった割合</p>{chart()}</div>
{table(['止めてよい回数'] + [f'対「{o}」' for o in (YW, FT, TY)], [[f'{i}回まで'] + [P(ho[o][K(i)]['w']) for o in (YW, FT, TY)] for i in range(4)])}
<p class="knote">1位になった割合。4人が同じ強さなら25%くらいです。「よわい」は20万局、ほかは2,400局ずつ。</p>
<p>どの相手でも、<strong>止める回数を増やすほど1位が増えました</strong>。「ふつう」が相手なら、1回も止めないと{P(ho[FT][K(0)]['w'])}、3回止めると{P(ho[FT][K(3)]['w'])}です。3回とも使うと、あとは出せない番が1回来ただけで失格です。それでも得なのは、相手のほうが先に行きづまるからです。7並べでは、最後に失格した人は、先に失格した人より上の順位になります。</p>

{h2('itsu', 'どんなときに止めるか')}
<p>「出せる札のうち、いちばんましな札」について、その札より先に残っている枚数を数えます。たとえば♠8なら、♠9から♠Kまでの5枚が、自分と相手のどちらにあるかです。同じ局面から「出す」と「止める」の両方をためし、順位がどれだけ変わるかを調べました。</p>
{table(['先に残る札', '対「よわい」', '止め合う相手'], [[f'自分 {a}枚・相手 {b}枚', val(wo[YW][a, b][1]), val(wo[ST][a, b][1])] for a, b in ((0, 5), (0, 4), (0, 3), (0, 2), (0, 1), (1, 4), (1, 2), (2, 3))])}
<p class="knote">かっこの中は、止めると順位がいくつ上がるかの平均。1手だけのちがいなので、小さく見えます。</p>
<p>きれいに分かれました。<strong>先に自分の札が1枚もなく、相手の札が2枚以上なら、止めると得</strong>です。自分の札が1枚でも先にあるなら、出したほうがよいか、ほとんど変わりません。6や8のように、後ろに多くの札がひかえている札ほど、止める値打ちも大きくなります。</p>
<h3>覚えるのは、この決まりだけ</h3>
<p>出せる札が<strong>どれも</strong>この形なら、止める。1枚でもちがう札があれば、それを出す。この決まりだけを守るプログラムの成績です。</p>
{table(['打ちかた'] + [f'対「{o}」' for o in (YW, FT, TY)], [[l] + [P(ho[o][k]['w']) for o in (YW, FT, TY)] for l, k in (('この決まり', SI), ('論文の打ちかた', EV), ('CPU「つよい」', TY), ('端に近い札から出す', FAR), ('でたらめに出す', 'でたらめ'))])}
<p class="knote">1位になった割合です。</p>
<p>論文の打ちかたとほぼ同じ強さで、このサイトの「つよい」よりも勝てました。いっぽう、<strong>「端に近い札から出す」は、でたらめと大差がありません</strong>。端の札を早く片づけることより、どの列を進めるかのほうが大事です。</p>
<h3>もっと大きな得を待つ必要はない</h3>
<p>止めるのを、相手の札がもっと多いときだけにしぼると、1位は減りました。「ふつう」が相手なら、2枚以上で止めると{P(ho[FT][T(1)]['w'])}、4枚以上まで待つと{P(ho[FT][T(3)]['w'])}です。</p>

{h2('jiki', 'パスは、終盤まで取っておかない')}
<p>「序盤はパスを使わず、終盤に残す」とよく言われます。止めてよい時期を、手札の枚数で分けて比べました。</p>
{table(['止めてよい時期'] + [f'対「{o}」' for o in (YW, FT, TY)], [[l] + [P(ho[o][k]['w']) for o in (YW, FT, TY)] for l, k in (('手札が7枚以上のときだけ', EA), ('手札が6枚以下のときだけ', LA), ('いつでも', K(3)))])}
<p>どの相手でも、<strong>早いうちに止めるほうが勝てます</strong>。後ろにたくさんの札が残っているうちに止めるほど、多くの札をふさげるからです。いちばんよいのは、時期を決めず、形ができたらいつでも止めることでした。</p>

{h2('shikkaku', '誰かが失格すると、みんなが苦しくなる')}
<p>このサイトでは、失格した人の札は場に開かれますが、その札にはつなげて置けません。<strong>列はそこで行き止まり</strong>になり、先の札を持っている人は、もうあがれなくなります。</p>
{table(['4人とも', 'あがる人', '誰もあがらない', '失格が出たあと、残りの人があがる'], [[f'「{o}」' if o != ST else '3回止める人', f"{lu[o]['fin']:.2f}人", P(lu[o]['none']), P(lu[o]['after'])] for o in OP])}
<p>止める人がそろうと、ほとんどの試合で誰もあがれません。<strong>あがる競争ではなく、最後まで生き残る競争</strong>になります。</p>

{h2('un', '席と、7の枚数の運')}
<p>同じ打ちかたの4人で、1位になる割合を席ごとに数えました。</p>
{table(['4人とも', '1番目', '2番目', '3番目', '4番目'], [[f'「{o}」' if o != ST else '3回止める人'] + [P(x) for x in lu[o]['seat']] for o in OP])}
<p><strong>いちばん不利なのは、最初に打つ人</strong>です。先にパスを使わされるからだと考えられます。このサイトのCPU戦では、あなたがいつも最初です。つまり、少し不利な席から始めています。</p>
<p>もう1つ意外だったのが、7の枚数です。7は最初に場へ出るので、多く持っていた人は手札が少なくなります。得に見えますが、「つよい」どうしでは、7が0枚の人の1位が{P(lu[TY]['k7'][0])}、3枚の人は{P(lu[TY]['k7'][3])}でした。止め合いになると、<strong>手札が少ない人ほど出せる札が先になくなり、パスを使わされる</strong>ようです。</p>

{h2('futari', '2人で遊ぶときも、止めは大事')}
<p>2人で遊ぶときは、自分が持っていない札は全部相手の札です。隠しごとがないので、最後まで読み切れます。{n2:,}通りの配りを、このサイトのルールで読み切りました。</p>
{table(['止めてよいのは', '最善どうしで、先に打つ人が勝つ'], [['2人とも', p2(both)], ['先に打つ人だけ', p2(nos)], ['あとに打つ人だけ', p2(nof)]])}
<p>自分だけ止めを使えないと、大きく不利になります。「2人だと止めても意味がない」と、このサイトの記事にも書いていましたが、逆でした。</p>
<h3>「自分の列を優先する」は、2列までなら正しい</h3>
<p>深川さんは、いちばん端の札を自分が持っている列を「自分の列」と呼び、残り2列なら自分の列を優先するのが最善だろうと予想しました（自分から止めるのはなし）。1列6枚までの2列で、勝てる局面{tw[2, 6][0]:,}個を全部調べたところ、どの局面でも自分の列のどれかを出せば勝てました。<strong>例外は1つもありません</strong>。2020年には、電気通信大学のグループが2列の場合の証明を<a href="https://www.ieice.org/iss/jpn/Publications/issposter_2020/data/pdf/ISS-P-027.pdf">発表</a>しています。</p>
<p>3列になると、深川さんの指摘どおり例外が出ます。1列4枚までなら例外はなく、5枚で初めて現れ、6枚では{tw[3, 6][0]:,}個のうち{tw[3, 6][1]}個でした。</p>

{h2('jissen', '遊ぶときは、こうする')}
<ol><li>出せる札それぞれについて、<strong>その先に自分の札が残っているか</strong>を見る。</li><li>残っている札があれば、その列を進める。何本もあるなら、自分の札がいちばん多く残っている列から。</li><li>どの札も、先に自分の札がなく、相手の札が2枚以上あるなら、<strong>止める</strong>。3回とも使ってよい。</li><li>先に誰の札も残っていないか、相手の1枚だけなら、出す。</li></ol>
<div class="warn-box"><p class="warn-label">「つよい」が相手だと、1位は多くない</p><p>この決まりを守っても、「つよい」3人が相手だと、1位は{P(ho[TY][SI]['w'])}です。4人が互角なら25%で、先に打つ不利もあります。それでも、「端に近い札から」の{P(ho[TY][FAR]['w'])}とは大きくちがいます。</p></div>

{h2('data', '計算の方法と検算')}
<div class="info-box"><p class="info-box-title">確かめたこと</p><ul>
<li><b>論文との照合。</b>プログラムの打ちかたを論文のとおりに作り、21通りの組み合わせすべてで、強いほうが一致しました。</li>
<li><b>2人の読み切り。</b>終盤の{nt:,}局面で、すべての手をそのまま試す素朴なプログラムと比べ、ちがいは{bt}でした。</li>
<li><b>本物の画面との照合。</b>CPUの打ちかたは写したものなので、実際のゲーム画面でも{xs[0][0]}局ずつ、6通りの組み合わせで遊ばせました。平均順位の食いちがいは、どれも偶然のゆれで説明できる大きさでした。</li></ul></div>
<p>A-K連結とジョーカーは使っていません。4人戦の数字は、決まった打ちかたのプログラムどうしの対戦によるものです。4人の最善の打ちかたを解いたわけではなく、人が相手なら割合は変わります。失格した人の札につなげて置けるルールでは、論文の再現だけをためし、止める回数は調べていません。</p>
<h3>計算に使ったもの</h3>
<ul><li><code>hub/analysis/sevens/sev.hpp</code> — ルールと打ちかた</li><li><code>hub/analysis/sevens/paper.cpp</code> — 論文の再現</li><li><code>hub/analysis/sevens/hold.cpp</code>・<code>worth.cpp</code> — 止める回数と条件</li><li><code>hub/analysis/sevens/luck.cpp</code> — 席・7の枚数・失格</li><li><code>hub/analysis/sevens/two.cpp</code> — 2人の読み切り</li><li><code>hub/analysis/sevens/crosscheck.cjs</code> — ゲーム画面との照合</li></ul>
<a href="/games/sevens" class="cta">7並べであそぶ<span class="cta-sub">無料・登録不要。CPUの強さは3段階</span></a>
'''
toc = '<div class="toc"><p class="toc-title">この記事の内容</p><ol>' + ''.join(f'<li><a href="#{i}">{t}</a></li>' for i, t in H2) + '</ol></div>'
TITLE = '7並べの「止め」は何回まで得か｜3回とも使ってよいと分かった'
DESC = '7並べで、出せる札をわざと出さない「止め」は何回まで得なのか。2018年の論文の打ちかたを再現し、CPUとの対戦で計算しました。止める目安、パスを使う時期、席と7の枚数の運、2人で遊ぶときの読み切りまで。'
src = open(BLOG + 'gomoku-complete-analysis.html', encoding='utf-8').read()
def sub(p, r, s):
    n, k = re.subn(p, lambda m: r, s, count=1, flags=re.S); assert k == 1, p; return n
new = src.replace('gomoku-complete-analysis.html', 'sevens-complete-analysis.html').replace('https://boardgamecat.com/games/gomoku', 'https://boardgamecat.com/games/sevens').replace('"name": "五目並べ"', '"name": "7並べ"').replace('#7d4d17', '#2f5f8f')
new = sub(r'<title>.*?</title>', f'<title>{TITLE} - ボドゲ広場</title>', new)
for k in ('name="description"', 'property="og:description"'): new = sub(rf'<meta {k} content=".*?"', f'<meta {k} content="{DESC}"', new)
new = sub(r'<meta property="og:title" content=".*?"', f'<meta property="og:title" content="{TITLE} - ボドゲ広場"', new)
new = sub(r'"headline": ".*?"', f'"headline": "{TITLE}"', new); new = sub(r'"description": ".*?"', f'"description": "{DESC}"', new)
new = re.sub(r'<!-- breadcrumb-jsonld -->.*?<!-- /breadcrumb-jsonld -->', '', new, flags=re.S)
new = sub(r'<span class="current-bc">.*?</span>', '<span class="current-bc">7並べの止めは何回まで</span>', new)
new = sub(r'<h1>.*?</h1>', '<h1>7並べの「止め」は<br>何回まで得か</h1>', new)
new = sub(r'<div class="lead">.*?(?=\s*<div class="author-box">)', f'<div class="lead">{LEAD}</div>\n{toc}\n{body}', new)
new = sub(r'<div class="related-list">.*?</div>', '''<div class="related-list">
        <a class="related-link" href="/blog/sevens-rules.html">7並べのルールと勝ち方</a>
        <a class="related-link" href="/blog/babanuki-seat-simulation.html">ババ抜きの席順シミュレーション</a>
        <a class="related-link" href="/blog/shinkei-complete-analysis.html">神経衰弱の2枚目は何をめくるべきか</a>
      </div>''', new)
core = lambda t: re.search(r'<div class="lead">.*?<div class="author-box">', t, re.S)[0]
if '--check' in sys.argv:
    ok = core(open(OUT, encoding='utf-8').read()) == core(new); print('make-article: 記事の本文と出力が' + ('一致' if ok else '合わない')); sys.exit(not ok)
open(OUT, 'w', encoding='utf-8').write(new); print('書いた', len(core(new)))
