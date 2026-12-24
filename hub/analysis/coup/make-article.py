#!/usr/bin/env python3
"""記事の本文を out_*.txt から組み立てる。数字は手で書かない。--check で食いちがいだけ見る。"""
import os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.dont_write_bytecode = True
from duel_sum import load
BLOG = HERE + '/../../public/blog/'; OUT = BLOG + 'bouryaku-complete-analysis.html'
rd = lambda n: open(f'{HERE}/out_{n}.txt', encoding='utf-8').read(); F = float
D = load(HERE + '/out_duel.txt'); T = D['tot']; NM = D['N']
M = {(int(n), k): F(v) for n, k, v in re.findall(r'^(\d)人 (.+?) = (\S+)', rd('match'), re.M)}
cpu = lambda n, L: M[n, f'CPU相手 将軍のうそ {L}']; tab = lambda n, c, L: M[n, f'疑う割合 {c} 将軍のうそ {L}']; one = lambda n, k: M[n, '一つ変える ' + k]
P = lambda x: f'{x:.1f}%'; Q = lambda a, b: P(100 * a / b)
assert cpu(2, 100) > cpu(2, 0) + 5 and cpu(3, 100) < cpu(3, 0) - 1.5 and cpu(4, 100) < cpu(4, 0) - 10 and cpu(6, 100) < cpu(6, 0) - 25
assert all(cpu(n, a) > cpu(n, b) for n in (4, 6) for a, b in ((0, 25), (25, 50), (50, 75), (75, 100)))
assert tab(2, 10, 100) > tab(2, 10, 0) and tab(2, 15, 100) < tab(2, 15, 0) and tab(4, 2, 100) > tab(4, 2, 0) and tab(4, 3, 100) < tab(4, 3, 0) and tab(3, 3, 100) > tab(3, 3, 0) and tab(3, 4, 100) < tab(3, 4, 0) and tab(6, 1, 100) < tab(6, 1, 0)
K4 = ['将軍のうそ半分', '刺客のうそ半分', '海賊のうそ半分', '強奪をうそで止める', '援助をうそで止める']; assert all(one(4, k) < cpu(4, 0) - 3 for k in K4) and one(4, '暗殺を女王のうそで止める') > cpu(4, 0) + 2 and one(3, '暗殺を女王のうそで止める') > cpu(3, 0) + 2 and one(2, '暗殺を女王のうそで止める') < cpu(2, 0) and one(6, '暗殺を女王のうそで止める') < cpu(6, 0)
assert one(4, '確実なときだけ疑う') > cpu(4, 0) + 3 and abs(one(2, '確実なときだけ疑う') - cpu(2, 0)) < 1
assert D['exmax'] < .54 and .4 < D['nolieR'][0] and D['nolieR'][1] < .48 and D['nochalR'][1] < .13
xs = re.findall(r'(直す前 )?(\d)人 (\S+) ゲーム \S+ 計算 \S+ 差 (\S+)標準誤差', rd('crosscheck')); assert len(xs) == 12 and all(abs(F(x[3])) < 2 for x in xs)
ck = re.findall(r'解いた値 (\S+) 手計算 (\S+)', rd('check')); assert len(ck) == 3 and all(abs(F(a) - F(b)) < .001 for a, b in ck)
cl, li, ch = [sum(T[n, k] for n in NM) for k in 'clh']; bc, bl, bh = [sum(T[n, k] for n in NM) for k in ('b', 'bl', 'bh')]
def phas(mine): u, k = 15 - 2, 3 - mine; return 100 * (1 - (u - k) * (u - k - 1) / (u * (u - 1)))
first = lambda n, k: Q(T['first', n, k], sum(T['first', n, j] for j in range(6)))
def table(h, rows): return '<div class="table-wrap"><table class="card-table"><thead><tr>' + ''.join(f'<th>{x}</th>' for x in h) + '</tr></thead><tbody>' + ''.join('<tr>' + ''.join(f'<td{" class=\"card-num\"" if i else ""}>{x}</td>' for i, x in enumerate(r)) + '</tr>' for r in rows) + '</tbody></table></div>'
def chart():
    o = '<svg viewBox="0 0 340 292" role="img" aria-label="人数ごとの、正直な人とうそつきの勝つ割合" style="width:100%;height:auto;display:block"><rect x="0" y="0" width="12" height="12" rx="3" fill="#0b7ab8"/><text x="18" y="11">正直</text><rect x="70" y="0" width="12" height="12" rx="3" fill="#b9a58c"/><text x="88" y="11">毎回「将軍だ」とうそ</text>'; mx = max(cpu(n, L) for n in (2, 3, 4, 6) for L in (0, 100))
    for i, n in enumerate((2, 3, 4, 6)):
        y = 26 + i * 67; o += f'<text x="0" y="{y + 12}">{n}人で遊ぶ</text>'
        for j, L in enumerate((0, 100)):
            v = cpu(n, L); w = v / mx * 270; b = y + 18 + j * 20
            o += f'<path d="M0 {b}h{w - 4:.1f}q4 0 4 4v10q0 4 -4 4H0z" fill="{"#b9a58c" if j else "#0b7ab8"}"/><text x="{w + 8:.1f}" y="{b + 14}" font-weight="700">{v:.1f}%</text>'
    return o + '</svg>'
H2 = []
def h2(i, t): H2.append((i, t)); return f'<h2 id="{i}">{t}</h2>'
LEAD = f'持っていないキャラクターを名乗ってもよい「謀略」。では、うそはどのくらいつくのが得なのでしょう。計算すると、答えは人数で逆になりました。<strong>1対1ではうそが必要で、人数が増えるほど、うそは損になります</strong>。'
ass = lambda k: Q(T['ass', k], T['ass', k // 2 * 2] + T['ass', k // 2 * 2 + 1])
body = f'''
{h2('kotae', '先に答え')}
<div class="info-box"><p class="info-box-title">この記事で分かること</p><ul>
<li><strong>2人で遊ぶなら、うそをつくほうが得。</strong>CPUが相手なら、正直で{P(cpu(2, 0))}、毎回うそで{P(cpu(2, 100))}勝てました。</li>
<li><strong>4人以上なら、うそは損。</strong>4人では{P(cpu(4, 0))}が{P(cpu(4, 100))}まで下がりました。</li>
<li><strong>残り1枚どうしの一騎打ちでは、宣言の{Q(li, cl)}をうそにする</strong>のが、おたがいに読み合った答えです。</li>
<li><strong>疑うのは、うそだと確実に分かるときだけ。</strong>人数が多いときは、とくに大事です。</li></ul></div>

{h2('senko', 'これまでに分かっていたこと')}
<p>謀略は、海外のカードゲーム「Coup」と同じしくみのゲームです。Coupは人工知能の研究で何度か使われています。</p>
<ul><li><strong>うそを減らしても、勝つ割合はほとんど変わらなかった。</strong><a href="https://arxiv.org/abs/2501.05501">2025年の論文</a>は、3人戦を学習したプログラムで試しています。うそをつかないようにしても勝つ割合はほぼそのまま、うそを増やすと下がり続けました。</li>
<li><strong>うそかどうかは、枚数から計算できる。</strong><a href="https://arxiv.org/abs/2608.15868">2026年の論文</a>は、見えている札とこれまでの宣言から、疑うべきかを助言するしくみを作りました。残り1枚に追いこまれた人は、損得の計算以上にうそや疑いに走りやすい、とも書いています。</li></ul>
<p>「何割うそをつけばよいか」に答えたものは、見つかりませんでした。<strong>ここから先はすべて、このサイトで計算しました</strong>。</p>

{h2('ninzu', '人数が増えるほど、うそは損')}
<p>まず、正直な打ちかたを決めます。</p>
<ol><li>コインが7枚あればクーデター。</li><li>刺客がいてコインが3枚あれば暗殺。</li><li>将軍がいれば徴収、海賊がいれば強奪、忍者がいれば探索。どれもだめなら外国援助。</li><li>ブロックは、本当に持っているときだけ。</li><li>疑うのは、枚数から見てほぼうそだと分かるときだけ。</li></ol>
<p>ここから1つだけ変えて、将軍を持っていないときに毎回「将軍だ」と名乗る人を作りました。相手はゲームのCPUです。</p>
<div class="info-box obfig"><p class="info-box-title">CPUを相手に、勝った割合</p>{chart()}</div>
<p class="knote">10万局ずつ。いつも最初の番です。残り1枚で暗殺されたときだけは、正直な人も「女王だ」と名乗るか、疑うかします。</p>
<p>理由は単純です。うそは、<strong>だれか1人に疑われただけで失敗します</strong>。1人だけなら見のがしてくれても、相手が3人、5人と増えると、だれかが疑います。</p>

{h2('sakai', '何割疑われたら、うそをやめるか')}
<p>CPUの代わりに、さきほどの「正直な人」に似た相手と戦わせました。将軍のうそは3割つき、ほかの人の宣言を決まった割合で疑います。</p>
{table(['1人が疑う割合', '2人 正直', '2人 うそ', '4人 正直', '4人 うそ'], [[f'{c}%'] + [('<strong style="color:#0b6a9f;text-decoration:underline">' + P(tab(n, c, L)) + '</strong>') if tab(n, c, L) == max(tab(n, c, 0), tab(n, c, 100)) else P(tab(n, c, L)) for n in (2, 4) for L in (0, 100)] for c in (2, 4, 10, 15, 20, 30)])}
<p class="knote">自分が勝った割合。下線のついた青い数字が得なほう。「うそ」は、将軍がいないとき毎回名乗ります。</p>
<div class="info-box"><p class="info-box-title">うそが得になる境目</p><p><strong>2人なら、相手が疑うのは10回に1回まで。</strong>15%疑われると、もう損です。</p><p><strong>4人なら、1人あたり50回に1回まで。</strong>3%で損になります。6人では、1%でも損でした。</p></div>
<p>人と遊ぶと、何十回も見のがしてもらえることは、まずありません。4人以上なら、うそは切り札として取っておくほうがよさそうです。</p>

{h2('shurui', '得になるうそ、ならないうそ')}
{table(['変えたところ', '2人', '4人'], [['<strong>正直</strong>', P(cpu(2, 0)), P(cpu(4, 0))]] + [[l, P(one(2, k)), P(one(4, k))] for l, k in (('暗殺を「女王だ」で必ず止める', '暗殺を女王のうそで止める'), ('「将軍だ」と半分うそ', '将軍のうそ半分'), ('「海賊だ」と半分うそ', '海賊のうそ半分'), ('「刺客だ」と半分うそ', '刺客のうそ半分'), ('強奪をうそで止める', '強奪をうそで止める'), ('外国援助をうそで止める', '援助をうそで止める'))])}
<p class="knote">CPUが相手。「半分うそ」は、持っていないときに半分の割合で名乗ります。</p>
<p>4人で得になったのは、<strong>暗殺されたときの「女王だ」だけ</strong>でした。何もしなければ必ず1枚失うので、うそがばれても失うものが少ないのです。ただし、ばれると暗殺も通って2枚失います。6人では、少し損でした。</p>
<p>いちばん割に合わないのは、<strong>他人の外国援助をうそで止めること</strong>です。止めても、自分のコインは増えません。</p>

{h2('utagau', '疑うのは、確実なときだけ')}
<p>同じキャラクターは3枚ずつしかありません。最初の時点で、相手2枚の中に名乗ったキャラクターがいる確率は、自分の手札で変わります。</p>
{table(['自分が持っている枚数', '相手が本当に持っている確率'], [[f'{k}枚', P(phas(k))] for k in (0, 1, 2)])}
<p>どれも半分より下です。それでも、手あたりしだいに疑うのは大きな損でした。<strong>相手は、持っているから名乗ることが多い</strong>からです。</p>
{table(['疑いかた', '2人', '4人'], [['3枚とも見えていて、うそが確実なときだけ', P(one(2, '確実なときだけ疑う')), P(one(4, '確実なときだけ疑う'))], ['ほぼうそのときも（持つ確率が10%以下）', P(cpu(2, 0)), P(cpu(4, 0))], ['まったく疑わない', P(one(2, 'ぜったい疑わない')), P(one(4, 'ぜったい疑わない'))], ['そのほかの宣言も1割疑う', P(one(2, 'いつも1割疑う')), P(one(4, 'いつも1割疑う'))], ['そのほかの宣言も3割疑う', P(one(2, 'いつも3割疑う')), P(one(4, 'いつも3割疑う'))]])}
<p>4人で3割疑う人は、{P(one(4, 'いつも3割疑う'))}しか勝てません。疑いが外れると自分だけが1枚失い、見ているだけの2人は無傷です。<strong>疑うのはほかの人にまかせる</strong>のが得なのです。</p>
<p class="knote">CPUは正直なことが多い相手です。うその多い人が相手なら、もう少し疑うほうがよくなるはずです。</p>

{h2('ikki', '最後の一騎打ちは、うそと疑いの勝負')}
<p>残り2人、どちらもあと1枚。ここでは疑った瞬間に、どちらかが負けます。人まかせにはできません。</p>
<p>この場面を、2人とも相手の作戦を読み切った状態まで計算しました。コインは2枚ずつ、捨て札は15通りすべてを調べた平均です。</p>
<div class="info-box"><p class="info-box-title">おたがいに読み合った答え</p><ul>
<li>自分の番の宣言は、<strong>{Q(li, cl)}がうそ</strong>。</li><li>宣言は、<strong>{Q(ch, cl)}の割合で疑う</strong>。</li><li>ブロックは、{Q(bl, bc)}がうそ。{Q(bh, bc)}の割合で疑われる。</li><li>先に動く人が{P(100 * D['first'])}勝つ。</li></ul></div>
<p>どちらかの武器を取り上げると、大事さが分かります。相手がそれを知っている場合の、勝つ割合です。</p>
{table(['しばり', '勝つ割合'], [['しばりなし', '50.0%'], ['うそをつけない', P(100 * D['nolie'])], ['疑えない（暗殺だけは疑える）', P(100 * D['nochal'])]])}
<p>うそをつけないのも不利ですが、<strong>疑えないほうがずっと致命的</strong>です。相手は好きなだけうそをつけるからです。</p>
<h3>キャラクターごとのうそ</h3>
{table(['名乗るキャラクター', 'うその割合', '疑われる割合'], [[f'{n}（{a}）', Q(T[n, 'l'], T[n, 'c']), Q(T[n, 'h'], T[n, 'c'])] for n, a in (('将軍', '徴収'), ('海賊', '強奪'), ('忍者', '探索'), ('刺客', '暗殺'))])}
<ul><li><strong>「刺客だ」のうそは、ほとんどつかない。</strong>通れば即負けなので、相手は女王を持っていなければ{ass(1)}の割合で疑います。</li><li><strong>「忍者だ」のうそは見のがされやすい。</strong>探索は、通してもすぐには痛くないからです。</li><li><strong>暗殺をただ受けてはいけない。</strong>受ければ必ず負けです。疑うか、女王と名乗るかの二択になります。</li></ul>

{h2('data', '計算の方法と検算')}
<div class="info-box"><p class="info-box-title">確かめたこと</p><ul>
<li><b>本物のゲームとの照合。</b>公開しているゲームのプログラムを直接動かし、2人・4人・6人で、CPUと同じ人、正直な人、うそつきの勝つ割合を1万2千局ずつ比べました。差はどれも、偶然のゆれで説明できる大きさでした。</li>
<li><b>一騎打ちの検算。</b>手で計算できる場面を3つ解かせ、答えが0.1%以内で合いました。</li>
<li><b>つり合いの確認。</b>出てきた作戦の弱点だけをねらう相手を、別に育てました。それでも勝てたのは平均{P(100 * D['ex'])}、最大{P(100 * D['exmax'])}です。完全なつり合いなら50%なので、<strong>答えは近似</strong>です。</li></ul></div>
<p>一騎打ちの計算では、おたがいが名乗ったキャラクターは覚えていますが、名乗った順番までは見ていません。</p>
<p>3人以上の結果は、決めた打ちかたどうしの比較です。いちばん強い打ちかたを求めたものではありません。人が相手なら、割合は変わります。</p>
<h3>計算に使ったもの</h3>
<ul><li><code>hub/analysis/coup/cp.hpp</code> — ルールと打ちかた</li><li><code>hub/analysis/coup/match.cpp</code> — 人数・うそ・疑いかたの比較</li><li><code>hub/analysis/coup/duel.cpp</code> — 一騎打ちのつり合い</li><li><code>hub/analysis/coup/duel_sum.py</code> — 捨て札15通りのまとめ</li><li><code>hub/analysis/coup/crosscheck.cjs</code> — 本物のゲームとの照合</li></ul>
<a href="/games/coup" class="cta">謀略であそぶ<span class="cta-sub">無料・登録不要。CPU対戦つき</span></a>
'''
toc = '<div class="toc"><p class="toc-title">この記事の内容</p><ol>' + ''.join(f'<li><a href="#{i}">{t}</a></li>' for i, t in H2) + '</ol></div>'
TITLE = '謀略で、うそは何割つくのが得か｜人数で答えが逆になる'
DESC = 'ブラフゲーム「謀略」で、うそはどのくらいつくのが得か。2人では得、4人以上では損になる理由、うそをやめる境目、チャレンジすべきとき、残り1枚どうしの一騎打ちの答えまで、計算で調べました。'
src = open(BLOG + 'sevens-complete-analysis.html', encoding='utf-8').read()
def sub(p, r, s):
    n, k = re.subn(p, lambda m: r, s, count=1, flags=re.S); assert k == 1, p; return n
new = src.replace('sevens-complete-analysis.html', 'bouryaku-complete-analysis.html').replace('https://boardgamecat.com/games/sevens', 'https://boardgamecat.com/games/coup').replace('"name": "7並べ"', '"name": "謀略"').replace('#2f5f8f', '#3d7a52').replace('2026-12-23', '2026-12-24').replace('2026.12.23', '2026.12.24')
new = sub(r'<title>.*?</title>', f'<title>{TITLE} - ボドゲ広場</title>', new)
for k in ('name="description"', 'property="og:description"'): new = sub(rf'<meta {k} content=".*?"', f'<meta {k} content="{DESC}"', new)
new = sub(r'<meta property="og:title" content=".*?"', f'<meta property="og:title" content="{TITLE} - ボドゲ広場"', new)
new = sub(r'"headline": ".*?"', f'"headline": "{TITLE}"', new); new = sub(r'"description": ".*?"', f'"description": "{DESC}"', new)
new = re.sub(r'<!-- breadcrumb-jsonld -->.*?<!-- /breadcrumb-jsonld -->', '', new, flags=re.S)
new = sub(r'<span class="current-bc">.*?</span>', '<span class="current-bc">謀略のうその割合</span>', new)
new = sub(r'<h1>.*?</h1>', '<h1>謀略で、うそは<br>何割つくのが得か</h1>', new)
new = sub(r'<div class="lead">.*?(?=\s*<div class="author-box">)', f'<div class="lead">{LEAD}</div>\n{toc}\n{body}', new)
new = sub(r'<div class="related-list">.*?</div>', '''<div class="related-list">
        <a class="related-link" href="/blog/bouryaku-strategy.html">謀略の攻略・戦略ガイド</a>
        <a class="related-link" href="/blog/bouryaku-online-free.html">謀略のルールと遊び方</a>
        <a class="related-link" href="/blog/pageone-complete-analysis.html">ページワンで勝つには何を出すか</a>
      </div>''', new)
core = lambda t: re.search(r'<div class="lead">.*?<div class="author-box">', t, re.S)[0]
if '--check' in sys.argv:
    ok = core(open(OUT, encoding='utf-8').read()) == core(new); print('make-article: 記事の本文と出力が' + ('一致' if ok else '合わない')); sys.exit(not ok)
open(OUT, 'w', encoding='utf-8').write(new); print('書いた', len(core(new)))
