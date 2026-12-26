import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../lib')); from article import *
A = Article(__file__, 'threemorris', 'スリーメンズモリス'); O = A.data(); K = ['となりへ・まん中あり', 'となりへ・まん中なし', 'どこへでも・まん中あり', 'どこへでも・まん中なし']; a, b, c, d = (O[k] for k in K)
say = lambda v: '引き分け' if v == 0 else ('先手の勝ち' if v > 0 else '後手の勝ち'); dist = lambda v: 1000 - abs(v)
assert a['start'] == 991 and b['start'] == c['start'] == d['start'] == 0 and a['first']['辺'] < 0 == a['first']['角'] and all(v < 0 for _, v in O['reply']) and len(O['line']) == 9
C = b['完ぺきが後手']; C1 = b['完ぺきが先手']; assert C['win'] == C['n'] and C1['win'] == C1['n']
if '--v' in sys.argv: print(a, O['line']); sys.exit()
def board(put, move=None):   # 盤の図。put は {点: 'A'/'B'}、move は (元, 先)
    P = lambda s: (25 + (s % 3) * 35, 25 + s // 3 * 35); o = '<path d="M25 25H95V95H25ZM60 25V95M25 60H95M25 25 95 95M95 25 25 95" fill="none" stroke="#4a3524" stroke-width="2.5"/>'
    for s, w in put.items(): x, y = P(s); o += f'<circle cx="{x}" cy="{y}" r="11" fill="{"#5f4a8c" if w == "A" else "#fffaf0"}" stroke="#4a3524" stroke-width="3"/>'
    if move: (x, y), (u, v) = P(move[0]), P(move[1]); o += f'<circle cx="{x}" cy="{y}" r="11" fill="none" stroke="#4a3524" stroke-width="2" stroke-dasharray="3 3"/><path d="M{x} {y}L{(x + 2 * u) / 3:.0f} {(y + 2 * v) / 3:.0f}" stroke="#c1352f" stroke-width="4"/>'
    return f'<svg viewBox="0 0 120 120" style="width:104px;height:auto" role="img" aria-label="盤の図">{o}</svg>'
fig = []; S = {}
for i, m in enumerate(O['line']):
    w = 'AB'[i % 2]
    if m >= 200: S[m - 200] = w; mv = None
    else: f, t = m & 15, m >> 4; S.pop(f); S[t] = w; mv = (f, t)
    if i in (0, 4, 5, 6, 8): fig.append(f'<div style="text-align:center;font-size:13px">{board(dict(S), mv)}<br>{i + 1}手目</div>')
A.write(title='スリーメンズモリスを最後まで解く｜まん中から始めると先手の必勝', short='スリーメンズモリスを最後まで解く', h1='スリーメンズモリスを、<br>最後まで解く', date='2026-12-26',
 desc=f'駒3つずつの大昔の三目並べ「スリーメンズモリス」。{a["size"]:,}の局面を全部調べ、まん中から始めると先手が{dist(a["start"])}手で必ず勝てること、禁止すれば引き分けになることを確かめました。',
 lead=f'2000年も前から遊ばれている、駒3つずつの三目並べ。置いたあとに動かせるので、いつまでも終わらないように見えます。でも盤は9点しかありません。そこで、できる局面を全部調べました。<strong>最初の1手をまん中に置けば、先手は{dist(a["start"])}手以内に必ず勝てます。</strong>',
 h2=[('kotae', '先に答え', box('この記事で分かること', [f'<strong>まん中から始めると、先手の必勝。</strong>どう受けられても、{dist(a["start"])}手目までに3つそろいます。', '<strong>1手目のまん中を禁止すると、引き分け。</strong>角から始めれば、どちらも負けません。', '<strong>辺から始めるのは、負けの手。</strong>最善どうしなら後手が勝ちます。', f'局面は全部で{a["size"]:,}。勝てる局面なら、どこからでも{a["far"]}手以内に決まります。'])),
 ('rekishi', '大昔からの遊び', '''<p>スリーメンズモリスは、3×3の点に3つずつ駒を置き、そのあと動かして、一列にそろえる遊びです。ローマの詩人オウィディウスが、2000年ほど前の本『アルス・アマトリア』でこの遊びにふれているとされています（<a href="https://en.wikipedia.org/wiki/Three_men%27s_morris">Wikipedia</a>）。</p>
<p>「まん中から始めると先手が勝つ」ことは、パズルの世界では前から知られていました。ここでは、このサイトのゲームと同じ決まりで、一から計算し直しています。</p>'''),
 ('zenbu', f'{a["size"]:,}の局面を、全部調べる', f'''<p>調べ方はこうです。まず、始まりからたどり着ける局面を全部書き出します。次に、もう3つそろっている局面から逆もどりして、「ここへ来れば勝ち」「どう動いても負け」を印していきます。最後まで印の付かなかった局面が、引き分けです。</p>
{table(['決まり', '局面の数', '最善どうしなら'], [[k, f'{O[k]["size"]:,}', say(O[k]['start'])] for k in K])}
<p>「どこへでも」は、置き終わったあと、となりだけでなく好きな空いた点へ飛べる決まりです。この決まりだと、まん中から始めても守り切れます。動ける場所がふえると、受ける側が助かるのです。</p>'''),
 ('ichite', '1手目は、どこがよいか', f'''{table(['1手目', '最善どうしなら'], [[k, say(v) + (f'（{dist(v) + 1}手目まで）' if v else '')] for k, v in sorted(a['first'].items(), key=lambda x: -x[1])])}
<p>盤は、角4つ・辺4つ・まん中1つしかありません。まん中は8つの点全部とつながり、そろう列も4本通っています。辺は2本だけです。この差が、そのまま勝ち負けになりました。</p>
<p>そこでこのサイトでは、<strong>先手の1手目はまん中に置けない</strong>決まりをふつうにしています。これで勝負は引き分けにつり合います。</p>'''),
 ('hissho', '先手が勝つ手順', f'''<p>まん中から始めた先手に、後手がいちばん長くねばった例です。むらさきが先手です。</p>
<div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin:14px 0">{"".join(fig)}</div>
<p>先手は、置きながら「次にそろうぞ」とおどし続けます。後手は3つとも、ふさぐために置かされます。置き終わったときには、後手の駒の場所はもう先手が決めたようなもの。あとは2回動かすだけです。</p>
<p>後手の2手目は8通りありますが、どれを選んでも結果は同じ、先手の勝ちでした。</p>'''),
 ('heta', '間違える相手なら、いつ終わるか', f'''<p>片方が完ぺき、もう片方がでたらめだと、完ぺきなほうが{C["n"]:,}局ずつ全部勝ちました。先手なら平均{C1["len"] / C1["n"]:.1f}手、後手でも平均{C["len"] / C["n"]:.1f}手で終わります。</p>
<p>理論では引き分けの決まりでも、間違えればすぐに負ける。小さいけれど、気のぬけない遊びです。</p>'''),
 ('kotsu', '遊ぶときのヒント', '''<ol><li><strong>1手目は角。</strong>辺から始めると、後手に勝ち筋をわたします。</li><li><strong>まん中が空いたら、すぐに入る。</strong></li><li><strong>まん中の駒は動かさない。</strong>動かすのは外側の駒です。</li><li><strong>相手が2つならべたら、必ずふさぐ。</strong>攻めるのはそのあとです。</li></ol>'''),
 ('data', '計算の条件', '''<p>同じ形が3回出たら引き分け、動かせる駒が無ければ負け、という決まりで計算しました。局面の数は、手番と、置いた駒の数もふくめて数えています。裏返しや回転で同じになる形も、別々に数えました。</p>
<h3>計算に使ったもの</h3><ul><li><code>hub/public/play/threemorris/engine.js</code> — ルールと全局面の計算（ゲームと同じもの）</li><li><code>hub/analysis/threemorris/run.cjs</code> — 4つの決まりの比較と、手順の書き出し</li></ul>''')],
 related=[('/blog/morris-complete-analysis.html', 'ナインメンズモリスの解析'), ('/blog/marubatsu-complete-analysis.html', '○×ゲームの完全解析'), ('/blog/two-player-online-boardgame.html', '2人で遊べる無料ゲーム')], cta='無料・登録不要。1手目の決まりを選べる。CPU4段階、オンライン対戦対応')
