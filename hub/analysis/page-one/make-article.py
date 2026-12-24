#!/usr/bin/env python3
"""記事の本文を out_*.txt から組み立てる。数字は手で書かない。--check で食いちがいだけ見る。"""
import os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); BLOG = HERE + '/../../public/blog/'; OUT = BLOG + 'pageone-complete-analysis.html'
rd = lambda n: open(f'{HERE}/out_{n}.txt', encoding='utf-8').read(); F = float
MA, LU, DR, CC = [rd(n) for n in ('match', 'luck', 'draw', 'crosscheck')]
sec = lambda t: {m[0]: m[1] for m in re.findall(r'^== (.+?)\n(.*?)(?=^== |\Z)', t, re.S | re.M)}
ma = {k: {x[0]: dict(n=int(x[1]), w=F(x[2]), se=F(x[3]), p=F(x[4])) for x in re.findall(r'^(.+?) ｜(\d+)局 1位 (\S+) 標準誤差 (\S+) 点 (\S+)', v, re.M)} for k, v in sec(MA).items()}
C3, C4, O3, O4 = [ma[f'{n}人 相手: {o}'] for o in ('CPU', 'おすすめ') for n in (3, 4)]; ALL = (C3, C4, O3, O4); RE = 'おすすめ'
for v in ALL:
    assert v['親: いちばん強い札']['w'] < v[RE]['w'] - 3 and v['親: 少ないマークから']['w'] < v[RE]['w'] - 5 and v['親: 残り2枚で弱い札']['w'] < v[RE]['w'] - 1.5 and v['親: 引いた人を見ない']['w'] < v[RE]['w'] - .4
    assert abs(v['AとKを手札3枚まで残す']['w'] - v[RE]['w']) < .5 and abs(v['AとKを最後の1枚まで残す']['w'] - v[RE]['w']) < 1 and v['ジョーカーをすぐ使う']['w'] < v[RE]['w'] - 1 and v['読む打ちかた']['w'] > v[RE]['w']
    lead = v[RE]['w'] - min(v[k]['w'] for k in v if k.startswith('親: ')); foll = v[RE]['w'] - min(v[k]['w'] for k in v if k.startswith('追う: ')); assert lead > 2 * foll > 0
RU = {k[5:]: v for k, v in ma.items() if k.startswith('ルール: ')}; assert len(RU) == 3
for v in RU.values(): assert v[RE]['w'] == max(v[k]['w'] for k in v if k.startswith('親') or k == RE) and v['親: いちばん強い札']['w'] < v[RE]['w'] - 3
lu = {k: ({(a, int(b)): F(w) for a, b, w in re.findall(r'^(\S+) (\d) ｜\d+ 1位 (\S+)', v, re.M)}, re.search(r'10% (\d+) 真ん中 (\d+) 90% (\d+)', v).groups(), F(re.search(r'50周をこえた割合 (\S+)', v)[1])) for k, v in sec(LU).items()}
U3, U4 = lu['3人 全員おすすめ'][0], lu['4人 全員おすすめ'][0]; L3 = lu['3人 おすすめ1人とCPU']
pv, ex = re.search(r'式: 出せない確率 (\S+) 引く枚数の平均 (\S+)', DR).groups(); pv2, ex2 = re.search(r'確かめた: 出せない確率 (\S+) 引く枚数の平均 (\S+)', DR).groups(); assert abs(F(pv) - F(pv2)) < .1 and abs(F(ex) - F(ex2)) < .02
xs = re.findall(r'コード (\d+)回 .*?差は標準誤差の (\S+) 倍 点の差は標準誤差の (\S+) 倍', CC); assert len(xs) == 4 and all(abs(F(b)) < 2 and abs(F(c)) < 2 for _, b, c in xs)
P = lambda x: f'{x:.1f}%'
def table(h, rows): return '<div class="table-wrap"><table class="card-table"><thead><tr>' + ''.join(f'<th>{x}</th>' for x in h) + '</tr></thead><tbody>' + ''.join('<tr>' + ''.join(f'<td{" class=\"card-num\"" if i else ""}>{x}</td>' for i, x in enumerate(r)) + '</tr>' for r in rows) + '</tbody></table></div>'
CH = [('多いマーク＋引いた人を見る', RE), ('多いマークだけを見る', '親: 引いた人を見ない'), ('いちばん強い札', '親: いちばん強い札'), ('いちばん弱い札', '親: いちばん弱い札'), ('でたらめ（全部の番で）', 'でたらめ'), ('少ないマークから', '親: 少ないマークから')]
def chart():
    o = f'<svg viewBox="0 0 340 {len(CH) * 46 + 4}" role="img" aria-label="親のときの出しかたと勝つ割合" style="width:100%;height:auto;display:block">'; mx = max(C3[t]['w'] for _, t in CH)
    for i, (l, t) in enumerate(CH):
        v = C3[t]['w']; w = v / mx * 270; y = i * 46
        o += f'<text x="0" y="{y + 13}">{l}</text><path d="M0 {y + 19}h{w - 4:.1f}q4 0 4 4v10q0 4 -4 4H0z" fill="{"#0b7ab8" if t == RE else "#b9a58c"}"/><text x="{w + 8:.1f}" y="{y + 33}" font-weight="700">{v:.1f}%</text>'
    return o + '</svg>'
H2 = []
def h2(i, t): H2.append((i, t)); return f'<h2 id="{i}">{t}</h2>'
row = lambda l, k: [l, P(C3[k]['w']), P(C4[k]['w'])]
LEAD = f'ページワンで早くあがるコツは何でしょう。「AやKは最後まで取っておく」とよく言われます。CPUと何十万局も戦わせて計算すると、<strong>強い札を残しても残さなくても、勝つ割合はほとんど変わりませんでした</strong>。勝敗を分けたのは、<strong>親になったときに、どのマークを出すか</strong>です。'
body = f'''
{h2('kotae', '先に答え')}
<div class="info-box"><p class="info-box-title">この記事で分かること</p><ul>
<li><strong>親になったら、手札にいちばん多いマークを出す。</strong>その中では、いちばん強い札を選びます。</li>
<li><strong>だれかが山札を引いたら、そのマークをおぼえる。</strong>親になったら、もう一度そのマークを出します。</li>
<li><strong>AやKを残すかどうかは、どちらでもほぼ同じ。</strong></li>
<li><strong>この出しかたで、CPU「ふつう」2人を相手に{P(C3[RE]['w'])}勝てます。</strong>同じ強さなら33.3%です。</li></ul></div>

{h2('senko', 'これまでに分かっていたこと')}
<p>ページワンの勝ち方を計算した研究は、探しても見つかりませんでした。いちばん近いのは、手札をなくす速さを競う「UNO」の研究です。</p>
<ul><li><strong>UNOでは、色の選び方がいちばん効く。</strong>2026年の<a href="https://arxiv.org/abs/2610.14076">論文</a>で、48通りの打ちかたを戦わせています。強かったのは、どの色にも出せるワイルドを残し、手札にいちばん多い色を指定する打ちかたでした。調べた5つの工夫の中で、色の選び方がいちばん勝つ割合を変えています。</li>
<li><strong>ページワンの攻略記事では「AやKは終盤まで温存」が定番。</strong>ただ、計算で確かめたものは見つかりませんでした。</li></ul>
<p>ページワンには「場に勝った人が次の親になる」という、UNOにないルールがあります。そのまま当てはめられないので、<strong>ここから先はすべて、このサイトで計算しました</strong>。1人4枚、ジョーカー1枚、出せなければ出せるまで引くルールです。</p>

{h2('oya', 'いちばん大事なのは、親のときに出すマーク')}
<p>ほかの打ちかたは同じにして、親のときの出しかただけを変えました。</p>
<div class="info-box obfig"><p class="info-box-title">CPU「ふつう」2人を相手に、勝った割合</p>{chart()}</div>
<p class="knote">3人で32万ラウンドずつ。3人が同じ強さなら33.3%です。「でたらめ」だけは、追いかける番もでたらめに出します。</p>
<p>いちばん悪いのは、<strong>少ないマークから片づける</strong>出しかたでした。1枚しかないマークを出すと、手札からそのマークが消えます。次にだれかがそのマークを出すと、山札を引くことになります。</p>
<p>強い札から順に出すのも、よくありませんでした。場には勝てても、手札のマークがかたよりやすいからだと考えられます。</p>
<h3>1回引くと、平均{F(ex):.1f}枚</h3>
<p>最初の周で親の次に出す人が、出せる札を1枚も持っていない確率は{P(F(pv))}です。そのとき引く枚数は、平均{F(ex):.1f}枚。4枚だった手札が、出したあとも6枚か7枚に増えてしまいます。<strong>引かないこと、相手に引かせること</strong>が、このゲームの中心です。</p>

{h2('ana', '引いた人がいたら、同じマークをもう一度')}
<p>だれかが♥を出せずに山札を引いたとします。引いた札の中で♥は、出せるようになった最後の1枚だけ。それもすぐ場に出るので、<strong>その人の手札に♥は残っていません</strong>（ジョーカーで出した場合も同じです）。</p>
<p>親になったら、もう一度♥を出すと、また引かせることができます。次のように数えて、いちばん大きいマークを選びます。</p>
<div class="info-box"><p class="info-box-title">親のときのマークの選び方</p><p><strong>自分の手札にある枚数 ＋ そのマークを持っていない人の数</strong></p><p>同じ数なら、より強い札があるマークにします。その人が別のマークでまた2枚以上引いたら、持っているかもしれないので、数えるのをやめます。</p></div>
<p>これを見るだけで、3人のときの勝つ割合は{P(C3['親: 引いた人を見ない']['w'])}から{P(C3[RE]['w'])}に上がりました。4人のときは{P(C4['親: 引いた人を見ない']['w'])}から{P(C4[RE]['w'])}です。</p>

{h2('tsuyoi', '強い札は、残しても残さなくても同じ')}
<p>「おすすめ」の打ちかたは、次の4つだけです。</p>
<ol><li>親のときは、上の数え方でマークを選び、その中のいちばん強い札を出す。</li><li>追いかけるときは、勝てる札の中でいちばん弱い札を出す。</li><li>勝てないなら、いちばん弱い札を出す。</li><li>ジョーカーは、手札が2枚になるか、ほかに出せる札がなくなるまで使わない。</li></ol>
<p>ここから1つずつ変えて、CPU「ふつう」と戦わせました。</p>
{table(['打ちかた', '3人で遊ぶ', '4人で遊ぶ'], [row('<strong>おすすめ</strong>', RE), row('AとKを手札3枚まで残す', 'AとKを手札3枚まで残す'), row('AとKを最後の1枚まで残す', 'AとKを最後の1枚まで残す'), row('追うとき、いつも弱い札', '追う: いつも弱い札'), row('追うとき、いつも強い札', '追う: いつも強い札'), row('ジョーカーをすぐ使う', 'ジョーカーをすぐ使う'), row('親で残り2枚のとき、弱い札から', '親: 残り2枚で弱い札'), row('CPU「ふつう」の打ちかた', 'CPU')])}
<p class="knote">勝った割合。32万ラウンドずつ。同じ強さなら、3人で33.3%、4人で25%です。「残す」は、追いかける番にほかの札を出せるときの話です。</p>
<p>AとKを残しても、勝つ割合は1%分も変わりません。追いかけるときに出せるのは、同じマークの札だけ。選べる場面が少ないので、差がつきにくいのです。</p>
<p>この「おすすめ」は、ページワンのCPU「つよい」としてそのまま遊べます。設定で選んでみてください。</p>
<h3>残り2枚で親なら、強いほうから</h3>
<p>強い札を先に出して場に勝てば、また親です。<strong>親なら最後の1枚は何でも出せるので、そのままあがれます</strong>。弱い札から出すと、最後の1枚のマークが合うのを待つことになります。</p>

{h2('un', '配られた手札の運')}
<p>「おすすめ」どうしで戦わせて、配られた手札ごとに勝つ割合を数えました。</p>
{table(['最初の手札', '3人', '4人'], [[l, P(U3[k]), P(U4[k])] for l, k in (('ジョーカーがある', ('ジョーカー', 1)), ('ジョーカーがない', ('ジョーカー', 0)), ('マークが4種類', ('マークの種類', 4)), ('マークが3種類', ('マークの種類', 3)), ('マークが2種類', ('マークの種類', 2)), ('最初の親', ('最初の親から数えて', 0)))])}
<p class="knote">マークの種類は、ジョーカーがない手札だけで数えました。</p>
<p><strong>ジョーカーの力は圧倒的</strong>で、3人なら{P(U3['ジョーカー', 1])}勝てます。どのマークにも出せて、必ず次の親になれます。マークは、散らばっているほど有利でした。</p>
<h3>すぐ終わるか、泥沼になるか</h3>
<p>CPU「ふつう」2人との対戦では、半分のラウンドが{L3[1][1]}周以内に終わりました。ところが、<strong>{P(L3[2])}は50周をこえています</strong>。みんなの手札が増えると、どのマークも出せるようになり、だれも一気には減らせなくなるためと考えられます。最初の数周で引かないことが、とても大切です。</p>

{h2('rule', 'ルールを変えても同じか')}
{table(['ルール（3人）', 'おすすめ', '引いた人を見ない', '強い札から', '少ないマークから'], [[l] + [P(v[k]['w']) for k in (RE, '親: 引いた人を見ない', '親: いちばん強い札', '親: 少ないマークから')] for l, v in [('初期設定', C3)] + [(n, RU[n]) for n in RU]])}
<p>どのルールでも、多いマークから出し、引いた人を見る打ちかたが上でした。1枚だけ引いてパスするルールでは、手札が増えにくいので、差が少し縮まります。</p>

{h2('data', '計算の方法と検算')}
<div class="info-box"><p class="info-box-title">確かめたこと</p><ul>
<li><b>本物のゲームとの照合。</b>公開しているゲームのプログラムを直接動かし、4通りの組み合わせで{int(xs[0][0]):,}ラウンドずつ遊ばせました。勝つ割合と点数の差は、どれも偶然のゆれで説明できる大きさでした。</li>
<li><b>引く枚数の照合。</b>式で出した平均{F(ex):.1f}枚は、実際に配って数えた結果と合いました。</li></ul></div>
<p>「おすすめ」は、いちばん強い打ちかたではありません。相手の手札を何通りも想像して先まで打ってみるプログラムは、CPU「ふつう」2人を相手に{P(C3['読む打ちかた']['w'])}勝ちました。「おすすめ」は{P(C3[RE]['w'])}なので、差は大きくありません。</p>
<p>対戦の数字は、プログラムどうしのものです。人が相手なら割合は変わります。「ページワン！」の宣言忘れは、ないものとして計算しました。</p>
<h3>計算に使ったもの</h3>
<ul><li><code>hub/analysis/page-one/po.hpp</code> — ルールと打ちかた</li><li><code>hub/analysis/page-one/match.cpp</code> — 打ちかたとルールの比較</li><li><code>hub/analysis/page-one/luck.cpp</code> — 手札の運とラウンドの長さ</li><li><code>hub/analysis/page-one/draw.cpp</code> — 引く枚数の式と照合</li><li><code>hub/analysis/page-one/crosscheck.cjs</code> — 本物のゲームとの照合</li></ul>
<a href="/games/page-one" class="cta">ページワンであそぶ<span class="cta-sub">無料・登録不要。CPUの強さは2段階</span></a>
'''
toc = '<div class="toc"><p class="toc-title">この記事の内容</p><ol>' + ''.join(f'<li><a href="#{i}">{t}</a></li>' for i, t in H2) + '</ol></div>'
TITLE = 'ページワンで勝つには何を出すか｜強い札の温存より「マーク」'
DESC = 'ページワンで早くあがるには、親のときに何を出せばよいか。CPUとの対戦を何十万回も計算しました。手札に多いマークを出す効果、山札を引いた人のねらい方、AやKを残す意味、手札の運まで。'
src = open(BLOG + 'sevens-complete-analysis.html', encoding='utf-8').read()
def sub(p, r, s):
    n, k = re.subn(p, lambda m: r, s, count=1, flags=re.S); assert k == 1, p; return n
new = src.replace('sevens-complete-analysis.html', 'pageone-complete-analysis.html').replace('https://boardgamecat.com/games/sevens', 'https://boardgamecat.com/games/page-one').replace('"name": "7並べ"', '"name": "ページワン"').replace('#2f5f8f', '#41698a').replace('2026-12-23', '2026-12-24').replace('2026.12.23', '2026.12.24')
new = sub(r'<title>.*?</title>', f'<title>{TITLE} - ボドゲ広場</title>', new)
for k in ('name="description"', 'property="og:description"'): new = sub(rf'<meta {k} content=".*?"', f'<meta {k} content="{DESC}"', new)
new = sub(r'<meta property="og:title" content=".*?"', f'<meta property="og:title" content="{TITLE} - ボドゲ広場"', new)
new = sub(r'"headline": ".*?"', f'"headline": "{TITLE}"', new); new = sub(r'"description": ".*?"', f'"description": "{DESC}"', new)
new = re.sub(r'<!-- breadcrumb-jsonld -->.*?<!-- /breadcrumb-jsonld -->', '', new, flags=re.S)
new = sub(r'<span class="current-bc">.*?</span>', '<span class="current-bc">ページワンの出しかた</span>', new)
new = sub(r'<h1>.*?</h1>', '<h1>ページワンで勝つには<br>何を出すか</h1>', new)
new = sub(r'<div class="lead">.*?(?=\s*<div class="author-box">)', f'<div class="lead">{LEAD}</div>\n{toc}\n{body}', new)
new = sub(r'<div class="related-list">.*?</div>', '''<div class="related-list">
        <a class="related-link" href="/blog/pageone-strategy.html">ページワン攻略ガイド</a>
        <a class="related-link" href="/blog/pageone-rules.html">ページワンのルール完全ガイド</a>
        <a class="related-link" href="/blog/daifugo-complete-analysis.html">大富豪で強いカードは残すべきか</a>
      </div>''', new)
core = lambda t: re.search(r'<div class="lead">.*?<div class="author-box">', t, re.S)[0]
if '--check' in sys.argv:
    ok = core(open(OUT, encoding='utf-8').read()) == core(new); print('make-article: 記事の本文と出力が' + ('一致' if ok else '合わない')); sys.exit(not ok)
open(OUT, 'w', encoding='utf-8').write(new); print('書いた', len(core(new)))
