import sys, re, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../lib')); from article import *
A = Article(__file__, 'tenohira', 'てのひら将棋'); T = open(A.dir + 'out.txt', encoding='utf-8').read(); g = lambda p, t=T: re.search(p, t).groups()
POS = int(g(r'局面 (\d+)')[0]); W, L, D, MX = map(int, g(r'勝ち (\d+) 負け (\d+) 引き分け (\d+) 最長 (\d+)手')); assert W + L + D == POS
R = [(int(a), b, c, r, int(n)) for a, b, c, r, n in re.findall(r'並べ方(\d+) \[(\S+) 歩(\d) .\] (\S+) (-?\d+)手', T)]; assert len(R) == 36
R2 = [(a, b, c, r, n, '点' if a % 2 == 0 else '線') for a, b, c, r, n in R]
win = [x for x in R2 if x[3] == '先手の勝ち']; dr = [x for x in R2 if x[3] == '引き分け']; assert all(b[{'1': 0, '3': 2}[c]] == '王' for a, b, c, *_ in dr); assert len(win) + len(dr) == 36 and [x[0] for x in dr] == [10, 16, 24, 30]
mn, mxw = min(x[4] for x in win), max(x[4] for x in win); F = re.findall(r'1手目 (.) (-?\d+) (\S+)', T); good = [f for f in F if f[0] == '分']; bad = [f for f in F if f[0] == '負']; assert len(F) == 6 and len(good) == 3 and len({f[1] for f in bad}) == 1 and all(f[2][7] in 'SGK' for f in good) and all(f[2][7] == '.' for f in bad)
one = int(g(r'1手で勝てる局面 (\d+)')[0]); CC = int(g(r'まで (\d+) 通り 食い違い 0', open(A.dir + 'out_crosscheck.txt', encoding='utf-8').read())[0]); VN = int(g(r'並べ方 (\d+) 食い違い 0', open(A.dir + 'out_verify.txt', encoding='utf-8').read())[0])
eng = open(A.dir + '../../public/play/tenohira/engine.js', encoding='utf-8').read(); assert 'const B = [4, 7, 8]' in eng and 'S[8] = 1; S[3] = 17' in eng
N = {'P': '歩', 'S': '銀', 'G': '金', 'K': '王'}
def board(s, mark=None):
    o = '<rect x="2" y="2" width="120" height="160" fill="#f0cf96" stroke="#4a3524" stroke-width="3"/><path d="M42 2V162M82 2V162M2 42H122M2 82H122M2 122H122" stroke="#4a3524" stroke-width="1.5"/>'
    if mark is not None: o += f'<rect x="{3 + mark % 3 * 40}" y="{3 + mark // 3 * 40}" width="38" height="38" fill="#ffcf4d"/>'
    for i, c in enumerate(s):
        if c == '.': continue
        x, y = 22 + i % 3 * 40, 22 + i // 3 * 40; o += f'<g transform="translate({x} {y}){"" if c.isupper() else " rotate(180)"}"><path d="M0-16 11-10 14 16H-14L-11-10Z" fill="#fffaf0" stroke="#4a3524" stroke-width="2"/><text y="10" text-anchor="middle" font-size="17" font-weight="700" fill="#4a3524">{N[c.upper()]}</text></g>'
    return f'<svg viewBox="0 0 124 164" style="width:124px;height:164px" role="img" aria-label="盤の図">{o}</svg>'
row = lambda *b: '<div style="display:flex;flex-wrap:wrap;gap:18px;margin:14px 0">' + ''.join(f'<figure style="margin:0">{board(s, m)}<figcaption style="font-size:12px;max-width:124px">{c}</figcaption></figure>' for s, c, m in b) + '</div>'
START = 'kgsp....PSGK'
hist = {}
for x in win: hist[(x[4] - 11) // 5] = hist.get((x[4] - 11) // 5, 0) + 1
A.write(title='てのひら将棋を最後まで解いた｜3×4の盤で、先手が勝てない並べ方', short='てのひら将棋を最後まで解いた', h1='てのひら将棋を<br>最後まで解いた',
 desc=f'3×4の盤に王・金・銀・歩を1枚ずつ置く「てのひら将棋」を、{POS:,}局面すべて計算しました。並べ方36通りのうち{len(win)}通りは先手の必勝。引き分けになる4通りから、ゲームの並べ方を選んだ理由と、1手目の正解をまとめます。',
 lead=f'てのひら将棋は、たて4マス・よこ3マスの盤で指す、当サイトのオリジナルの将棋です。小さいので、起こりうる局面を<strong>1つ残らず計算できます</strong>。並べ方を決める前に、36通り全部を解きました。はじめに考えていた並べ方は、先手が11手で必ず勝てる、不公平なものでした。',
 h2=[('kotae', '先に答え', box('この記事で分かること', [f'<strong>並べ方36通りのうち、{len(win)}通りは先手の必勝でした。</strong>後手が必ず勝てる並べ方は、1つもありません。', '<strong>残りの4通りは引き分け。</strong>ゲームでは、その中の1つを使っています。', f'<strong>1手目の正解は、まん中のマスに銀・金・王のどれかを進める手です。</strong>ほかの3つは、{bad[0][1]}手で負けます。', f'<strong>調べた局面は{POS:,}通り。</strong>抜けはありません。'])),
 ('senko', '小さな将棋の先輩たち', '''<p>小さな盤の将棋を解いた例は、前にもあります。有名なのは、同じ3×4の盤を使う「どうぶつしょうぎ」です。2009年に田中哲朗さんが<a href="https://ja.wikipedia.org/wiki/%E3%81%A9%E3%81%86%E3%81%B6%E3%81%A4%E3%81%97%E3%82%87%E3%81%86%E3%81%8E">246,803,167局面をすべて調べ</a>、おたがいに最善をつくすと、78手で後手が勝つと分かりました。</p>
<p>てのひら将棋は、駒の種類も動きもちがう、別のゲームです。どうぶつしょうぎの答えは使えないので、一から計算しました。</p>'''),
 ('kimari', '調べた決まり', '<p>使う駒は、王・金・銀・歩が1枚ずつ。動きは、ふつうの将棋と同じです。取った駒は打てます。二歩と打ち歩詰めは反則です。</p><ul><li>成れるのは、いちばん奥の段に着いた歩だけです。</li><li>相手の王を詰ませるか、自分の王が奥の段に入れば勝ちです。取られる所へは入れません。</li><li>同じ局面のくり返しは、引き分けにします。</li></ul>'),
 ('narabe', '36通りのうち、32通りが先手の勝ち', f'''<p>いちばん手前の段に、銀・金・王をどう並べるかで6通り。歩をどの列に置くかで3通り。相手の並びを、ぐるっと回した形にするか、鏡にうつした形にするかで2通り。合わせて36通りです。左右を裏返しただけの組も、別々に数えています。</p>
{table(['結果', '並べ方の数'], [['先手の勝ち（15手まで）', f'{sum(x[4] <= 15 for x in win)}通り'], ['先手の勝ち（17〜25手）', f'{sum(16 < x[4] <= 25 for x in win)}通り'], ['先手の勝ち（27手から）', f'{sum(x[4] > 25 for x in win)}通り'], ['引き分け', f'{len(dr)}通り'], ['後手の勝ち', '0通り']])}
<p>いちばん早いものは{mn}手、いちばん長くかかるものでも{mxw}手で、先手が勝ちます。盤が狭いので、先に攻めるほうがずっと有利です。</p>
<p>最初の案は、左から「銀・王・金」と並べ、右の列に歩を置く形でした。王がまん中で見た目もよいのですが、これが{mn}手で先手の必勝。公開する前に気づけてよかった並べ方です。</p>'''),
 ('erabu', '引き分けになる4つの並べ方', f'''<p>先手が最善をつくしても勝てないのは、次の4つだけでした。どれも、<strong>王が端にいて、そのすぐ前に歩がいる形</strong>です。左右を裏返すと同じになる組が2つあるので、実際には2種類といえます。</p>
{table(['手前の段（左から）', '歩の列', '1手目の正解'], [[' '.join(b), {'1': '左', '2': 'まん中', '3': '右'}[c], f"6つのうち{re.search(rf'並べ方{a} .*?分(\d)', T)[1]}つ"] for a, b, c, *_ in dr])}
<p>4つとも、相手の並びは「ぐるっと回した形」です。鏡にうつした形にすると、引き分けになる並べ方は1つもありませんでした。</p>
<p>ゲームでは、この中から1番目の「銀・金・王」を選びました。1手目に正解が3つあり、はじめての人でも、すぐには負けにくいからです。</p>'''),
 ('itte', '1手目は、まん中のマスへ', f'''<p>この並べ方で指せる1手目は、全部で6つ。正解とまちがいは、きれいに分かれました。</p>
{row((START, 'はじめの形。黄色が、大事なまん中のマス', 7), (good[0][2], '正解の1つ。銀をまん中へ', 7), (bad[0][2], f'まちがい。歩を突くと{bad[0][1]}手で負け', None))}
<p><strong>歩のとなりの、まん中のマスに、銀・金・王のどれかを入れれば引き分けです。</strong>歩を突く手や、左の列へ進む手は、どれも{bad[0][1]}手で負けになります。まん中を空けたままにすると、相手が先にそこを取るからです。</p>'''),
 ('hikiwake', 'それでも、引き分けはめったに無い', f'''<p>はじめの形は引き分けでも、そのあとの局面は、ほとんどがどちらかの勝ちです。</p>
{table(['番の人から見て', '局面の数', '割合'], [['勝ち', f'{W:,}', pct(W, POS)], ['負け', f'{L:,}', pct(L, POS)], ['引き分け', f'{D:,}', pct(D, POS)]])}
<p>引き分けの局面は、1,000に3つほど。1手でもまちがえると、もう勝負がついています。人どうしなら、引き分けになることはまず無いでしょう。いちばん長い勝ち筋は、{MX}手でした。</p>
<p>もう1つ、覚えておくと役に立つ数があります。番が来た局面の{pct(one, POS)}は、<strong>次の1手で勝てる局面</strong>でした。自分の番が来たら、まず「いま勝てないか」をさがすのが、いちばん大事なコツです。</p>'''),
 ('data', '計算のしかたと、確かめたこと', f'''<p>はじめの36通りから指せる手をすべてたどり、出てくる局面を全部書き出しました。左右を裏返しただけの局面は、まとめて1つに数えています。次に、勝負がついた局面から逆向きに、「1手で勝ち」「2手で負け」と印を付けていきます。最後まで印が付かなかったものが、引き分けです。</p>
{box('検算', [f'36通りの並べ方から5手先まで、指せる手の並び{CC:,}通りを、ゲーム本体と比べました。食いちがいは0です。', f'13手までに勝てる{VN}つの並べ方は、まったく別の方法（受けをすべてたどる読み）でも、同じ手数で勝てることを確かめました。'])}
<h3>計算に使ったもの</h3><ul><li><code>hub/analysis/tenohira/solve.c</code> — 全局面を解く</li><li><code>hub/analysis/tenohira/verify.cjs</code> — 別の方法での確かめ</li><li><code>hub/analysis/tenohira/crosscheck.cjs</code> — ゲーム本体との照合</li></ul>''')],
 related=[('/blog/minishogi-complete-analysis.html', 'ミニ将棋は先手と後手、どちらが有利か'), ('/blog/connect4-complete-analysis.html', '四目並べの7列×6段を読み切った'), ('/blog/shogi-complete-analysis.html', '将棋の駒落ちは、どれくらいのハンデか')], cta='無料・登録不要。CPU4段階とオンライン対戦')
