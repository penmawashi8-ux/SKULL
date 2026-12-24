#!/usr/bin/env python3
"""記事の本文を out_*.txt から組み立てる。数字は手で書かない。--check で食いちがいだけ見る。"""
import os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE + '/..'); sys.dont_write_bytecode = True
from article_lib import P, table, bars, Page
rd = lambda n: open(f'{HERE}/out_{n}.txt', encoding='utf-8').read(); F = float; N = 1000000
A = {}
for l in rd('race').splitlines():
    m = re.match(r'(\S+) (\d)人 席ごとの1位 (.+?) 振った回数 (\S+) .*?ドッスン (\S+) 中間の首位が勝つ (\S+) 中間の最下位が勝つ (\S+) ふりだしが出た (\S+)', l)
    if m: A[m[1], int(m[2])] = dict(w=[*map(F, m[3].split())], roll=F(m[4]), hit=F(m[5]), top=F(m[6]), last=F(m[7]), reset=F(m[8]))
O, X, Z = 'ドッスンあり', 'ドッスンなし', '指示なし'
gap = {k: [F(x) for x in re.findall(r'- (\S+)\(', l)] for k, l in ((O, rd('race').splitlines()[-1]), (X, rd('race').splitlines()[-2]))}
ex = {int(n): [*map(F, r.split())] for n, r in re.findall(r'(\d)人 席ごとの1位 (.+)', rd('exact'))}
assert all(abs(a - b) < 4 * (a * (100 - a) / N) ** .5 for n in (2, 3, 4) for a, b in zip(ex[n], A[Z, n]['w']))
C = {}
for k, n, w, r, m in re.findall(r'(\S+) (\d)人 席ごとの1位 (.+?) 振った回数 (\S+) 回数 (\d+)', rd('crosscheck')): C.setdefault((k, int(n)), []).append(([*map(F, w.split())], F(r)))
for k, v in C.items():
    q = len(v) * 5000; assert q == 15000
    for i, a in enumerate(A[k]['w']): assert abs(sum(x[0][i] for x in v) / len(v) - a) < 3 * (a * (100 - a) / q) ** .5, (k, i)
    assert abs(sum(x[1] for x in v) / len(v) / A[k]['roll'] - 1) < .015
bd = [int(x) for x in re.findall(r' (\d+) / ', rd('board'))]; BN = 40000000; never = bd[0] + bd[3]
one_in = round(BN / never, -3); assert 15000 <= one_in <= 25000; fix_in = round(BN / bd[5], -2)
for n in (2, 3, 4): assert 0 < A[O, n]['last'] - A[X, n]['last'] < 2.5 and A[O, n]['w'][0] < A[X, n]['w'][0] < A[Z, n]['w'][0]
assert A[O, 4]['top'] > A[X, 4]['top'] and A['ふりだしを抜く', 2]['top'] > A[O, 2]['top'] + 5
man = lambda x: f'{int(x) // 10000}万' + (f'{int(x) % 10000}' if int(x) % 10000 else '')
pg = Page(); h2 = pg.h2; w = lambda k, n: A[k, n]['w']
LEAD = f'サイコロを振って進むだけの「すごろく」。先に振る人は、どれだけ有利なのでしょう。相手を3マス飛ばす「ドッスン」を入れると、逆転は増えるのでしょうか。100万回ずつ遊ばせて数えると、<strong>先に振る人は有利で、ドッスンの逆転効果は思ったよりずっと小さい</strong>と分かりました。'
body = f'''
{h2('kotae', '先に答え')}
<div class="info-box"><p class="info-box-title">この記事で分かること</p><ul>
<li><strong>先に振る人は有利。</strong>2人なら{P(w(X, 2)[0])}対{P(w(X, 2)[1])}。4人では、最初の人が{P(w(X, 4)[0])}、最後の人が{P(w(X, 4)[3])}です。</li>
<li><strong>ドッスンを入れると、順番の差は縮まる。</strong>4人の最初の人は{P(w(O, 4)[0])}、最後の人は{P(w(O, 4)[3])}になります。</li>
<li><strong>でも、逆転はほとんど増えない。</strong>2人で遅れている人が勝つ割合は、{P(A[X, 2]['last'])}から{P(A[O, 2]['last'])}になるだけでした。</li>
<li><strong>逆転を生んでいるのは「ふりだしに戻る」。</strong></li></ul></div>

{h2('senko', 'これまでに分かっていたこと')}
<p>海外には「へびとはしご」という、よく似たゲームがあります。100マスの盤で、はしごに止まると進み、へびに止まると戻ります。こちらは数学の題材としてよく調べられています。</p>
<ul><li><strong>ゴールまでの長さは計算できる。</strong><a href="https://arxiv.org/abs/2603.06695">2026年の論文</a>は、アメリカ版の盤で、1人がゴールするまで平均39.6回ほど振ると計算しました。</li>
<li><strong>先に振る人の有利は、ごくわずか。</strong><a href="https://arxiv.org/abs/1909.11546">2019年の論文</a>は、2人のとき、先に振る人が勝つ割合を2種類の盤で50.9%と51.1%と出しています。</li></ul>
<p>このサイトのすごろくは31マスと短く、もどるマスやドッスンがあります。同じ答えになるとはかぎりません。<strong>ここから先は、すべてこのサイトで計算しました</strong>。</p>

{h2('junban', '先に振る人は、どれだけ有利か')}
{bars('最初の人と最後の人が、1位になる割合', '人数ごとの、最初の人と最後の人が勝つ割合', ['最初に振る人', '最後に振る人'], ['#a8541f', '#b9a58c'], [(f'{n}人・{"ドッスンあり" if k == O else "ドッスンなし"}', [w(k, n)[0], w(k, n)[-1]]) for n in (2, 4) for k in (X, O)])}
{table(['遊びかた', '1番', '2番', '3番', '4番'], [[f'{n}人 {"あり" if k == O else "なし"}'] + [P(x) for x in w(k, n)] + ['—'] * (4 - n) for n in (2, 3, 4) for k in (X, O)], '「あり」「なし」はドッスン。100万回ずつ。盤の指示は毎回置き直しています。')}
<p>短いコースほど、1回ぶんの早さが効きます。へびとはしごより差が大きいのは、このためだと考えられます。</p>
<h3>指示のマスは、順番の差を縮めている</h3>
<p>指示をすべて消した、ただのコースも計算しました。2人なら、先に振る人が{P(w(Z, 2)[0])}も勝ちます。指示があると{P(w(X, 2)[0])}です。<strong>運の波が大きいほど、順番の差は目立たなくなります</strong>。</p>

{h2('dossun', 'ドッスンで、逆転は増えるのか')}
<p>だれかが初めて16マス目に着いたときを「中間」とします。そのとき首位だった人と、最下位だった人が、最後に勝った割合です。</p>
{table(['人数', '首位が勝つ', '最下位が勝つ'], [[f'{n}人 {"あり" if k == O else "なし"}', P(A[k, n]['top']), P(A[k, n]['last'])] for n in (2, 3, 4) for k in (X, O)], '「あり」「なし」はドッスン。首位と最下位が、それぞれ1人だけのときを数えました。')}
<p>最下位が勝つ割合は、どの人数でも1〜2ポイントしか増えません。3人と4人では、<strong>首位が勝つ割合まで少し上がっています</strong>。</p>
<div class="info-box"><p class="info-box-title">なぜ増えないのか</p><p>ドッスンは、2人で1試合に平均{A[O, 2]['hit']:.1f}回、4人で{A[O, 4]['hit']:.1f}回起きます。回数は多いのですが、<strong>だれが当てるかは選べません</strong>。首位が後ろの人を飛ばすこともあります。飛ぶのも3マスだけで、サイコロ1回ぶんの平均3.5マスより短いのです。</p></div>
<p>ドッスンで長くなるのは試合です。4人では、全員で振る回数が平均{A[X, 4]['roll']:.0f}回から{A[O, 4]['roll']:.0f}回に増えます。にぎやかになるルール、と考えるのがよさそうです。</p>

{h2('gyakuten', '逆転を生んでいるのは「ふりだしに戻る」')}
<p>指示を1種類ずつ抜いて、首位がそのまま勝つ割合を比べました。2人、ドッスンありです。高いほど、逆転が少ないことになります。</p>
{table(['抜いた指示', '首位が勝つ', '振る回数'], [['なし（いつもの盤）', P(A[O, 2]['top']), f"{A[O, 2]['roll']:.1f}回"]] + [[f'「{l}」', P(A[k, 2]['top']), f"{A[k, 2]['roll']:.1f}回"] for l, k in (('ふりだしに戻る', 'ふりだしを抜く'), ('もどる', 'もどるを抜く'), ('すすむ', 'すすむを抜く'), ('1回休み', '1回休みを抜く'), ('もう1回', 'もう1回を抜く'))])}
<p>はっきり変わるのは「ふりだしに戻る」だけです。盤に1マスしかないのに、<strong>2人の試合の{P(A[O, 2]['reset'], 0)}で、だれかが踏んでいます</strong>。抜くと試合も短くなります。</p>

{h2('sa', '何マス離されたら、あきらめる？')}
<p>中間での差ごとに、前にいる人が勝つ割合を数えました。2人で遊んだときです。</p>
{table(['差', 'ドッスンなし', 'ドッスンあり'], [[l, P(gap[X][i]), P(gap[O][i])] for i, l in enumerate(('1〜3マス', '4〜6マス', '7〜9マス', '10〜12マス', '13マス以上'))])}
<p>3マス以内なら、ほぼ五分です。13マス以上離されても、5回から6回に1回は逆転します。最後まで分かりません。</p>
<p>なお、<strong>このゲームには選ぶ場面がありません</strong>。サイコロを振るだけなので、上手な人と初めての人の勝ちやすさは同じです。小さな子と本気で勝負できるのは、すごろくのいいところです。</p>

{h2('owaranai', '永遠に終わらない盤が見つかった')}
<p>計算していると、いつまでも終わらない試合が出てきました。調べると、盤のほうに原因がありました。毎回ちがう盤を作るので、ごくまれに困った並びができるのです。</p>
<ol><li><strong>出口のない盤。</strong>ゴールの手前に「もどる」と「ふりだしに戻る」が集まり、どの目を出しても抜けられません。</li>
<li><strong>追い出し合いの盤。</strong>あるマスから先は、どの目でも同じ1マスに着きます。そこがちょうど3マス先だと、着いた人を次の人が飛ばし、その人もまた次の人に飛ばされます。だれも先へ進めません。</li></ol>
<p>4千万枚の盤を作って数えると、2人・ドッスンありで終わらなくなるのは<strong>およそ{man(one_in)}回に1回</strong>でした。今は、こうした盤ができたら自動で置き直します。「どこからでもゴールできる」「どこに相手がいても、当てずに番を終えられる」の2つを満たす盤だけを使うので、<strong>試合は必ず終わります</strong>。</p>

{h2('data', '計算の方法と検算')}
<div class="info-box"><p class="info-box-title">確かめたこと</p><ul>
<li><b>本物のゲームとの照合。</b>公開しているページのプログラムをそのまま動かし、人数とドッスンの6通りを1万5千回ずつ遊ばせました。席ごとの勝つ割合も振る回数も、計算と合いました。</li>
<li><b>式での検算。</b>指示のないコースは、式で正確に計算できます。2人で先に振る人が勝つ割合は{P(ex[2][0], 2)}。遊ばせて数えた値は{P(w(Z, 2)[0], 2)}で、よく合いました。</li></ul></div>
<p>終わらない盤は、数える前に取りのぞいています。</p>
<h3>計算に使ったもの</h3>
<ul><li><code>hub/analysis/sugoroku/su.hpp</code> — ルールと盤の作りかた</li><li><code>hub/analysis/sugoroku/race.cpp</code> — 勝つ割合と逆転の数えあげ</li><li><code>hub/analysis/sugoroku/board.cpp</code> — 終わらない盤の数えあげ</li><li><code>hub/analysis/sugoroku/exact.cpp</code> — 式での検算</li><li><code>hub/analysis/sugoroku/crosscheck.cjs</code> — 本物のゲームとの照合</li></ul>
<a href="/games/sugoroku" class="cta">すごろくであそぶ<span class="cta-sub">無料・登録不要。1人でも4人でも</span></a>
'''
pg.write('sugoroku-complete-analysis.html', 'sugoroku', 'すごろく', '#a8541f', 'すごろくは先に振る人が有利？｜ドッスンで逆転は増えるか', 'すごろくで先に振る人はどれだけ有利か。相手を3マス飛ばす「ドッスン」で逆転は増えるのか。100万回ずつ遊ばせて数えた結果と、永遠に終わらない盤が見つかった話を紹介します。', 'すごろくの順番と逆転', 'すごろくは、<br>先に振る人が有利？', LEAD, body, [('/blog/sugoroku-guide.html', 'すごろくの遊び方と歴史'), ('/blog/virtual-keiba-guide.html', 'バーチャル競馬の遊び方'), ('/blog/pigtail-complete-analysis.html', 'ぶたのしっぽで勝つコツを計算')])
