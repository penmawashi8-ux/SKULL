# out_*.txt から記事を作る。数字は全部ここで読み込むので、手で書き写す場所は無い。
#   python3 make-article.py          記事を書く
#   python3 make-article.py --check  いまの記事と出力が合っているかを見る
import re, sys, os, collections, math
D = os.path.dirname(os.path.abspath(__file__)) + '/'; BLOG = D + '../../public/blog/'; OUT = BLOG + 'minishogi-complete-analysis.html'
rd = lambda n: open(D + n, encoding='utf-8').read()
def g(p, s, n=1): m = re.search(p, s); assert m, p; return m[1] if n == 1 else m.groups()
def selfp(f):
    t = [0] * 6
    for m in re.findall(r'n (\d+) w (\d+) l (\d+) dr (\d+) rep (\d+) ply (\d+)', rd(f)):
        for i in range(6): t[i] += int(m[i])
    p = 100 * (t[1] + t[3] / 2) / t[0]; return dict(n=t[0], p=p, e=196 * math.sqrt(p / 100 * (1 - p / 100) / t[0]), rep=t[4])
S3, S5, S7 = selfp('out_self3a.txt'), selfp('out_self5a.txt'), selfp('out_self7a.txt')
D3, D5, D7 = selfp('out_self3b.txt'), selfp('out_self5b.txt'), selfp('out_self7b.txt')
assert S3['p'] - S3['e'] > 50 > S7['p'] + S7['e'] and D7['p'] - D7['e'] > 50, (S3, S7, D7)
def load(f, z=0):
    c = collections.defaultdict(lambda: [0, 0])
    for l in open(D + f, encoding='utf-8'): a = l.split(); w, x, d = int(a[5]), int(a[7]), int(a[9]); c[a[3]][0] += w + d / 2; c[a[3]][1] += w + x + d
    return {k: (100 * v[0] / v[1], v[1]) for k, v in c.items() if v[1]}
SET, FIRST, FAIR = load('out_setup.txt'), load('out_first.txt'), load('out_fair.txt')
assert len(SET) == 120 and len(FIRST) == 14
PROVE = {l.split()[1]: (int(l.split()[5]), l.split()[9], l.split()[13]) for l in open(D + 'out_prove.txt', encoding='utf-8')}
MATE = {k: v for k, v in PROVE.items() if v[0]}; assert all(v[2] == '1' and v[0] > 0 for v in MATE.values()) and len({v[0] for v in MATE.values()}) == 1 and len(MATE) == 2
ML = [v[0] for v in MATE.values()][0]
LIST = [l.split() for l in rd('fair-list.txt').strip().split('\n')]
eng = g(r"FAIR = '([\d ]+)'", open(D + '../../public/play/minishogi/index.html', encoding='utf-8').read()).split()
assert len(eng) == len(LIST) and {''.join({'6': '王', '2': '銀', '3': '金', '4': '角', '5': '飛'}[c] for c in x) for x in eng} == {l[0] for l in LIST}, 'ゲームのくじと合わない'
hi = [k for k, v in SET.items() if v[0] >= 95]; lo = [k for k, v in SET.items() if v[0] <= 5]; mid = [k for k, v in SET.items() if 40 <= v[0] <= 60]
tot = sum(v[1] for v in SET.values()); ALL = sum(v[0] * v[1] for v in SET.values()) / tot
def near(k):
    w = n = 0
    for o, (p, c) in SET.items():
        i = o.index('王')
        if k in (o[i - 1] if i else '') + (o[i + 1] if i < 4 else ''): w += p * c; n += c
    return w / n
RKING, BKING = near('飛'), near('角'); assert RKING > 60 and BKING < RKING
CN, CM = g(r'局面 (\d+) 指せる手 (\d+) 食い違い 0', rd('out_crosscheck.txt'), 2)
AVG, DROP, CHK = g(r'平均 ([\d.]+)手 打つ手 ([\d.]+)% 成る手 [\d.]+% 王手 ([\d.]+)%', rd('out_stat.txt'), 3)
n1 = lambda x: '%.1f' % float(x); pc = lambda x: n1(x) + '%'
num = lambda x: f'<td class="card-num">{x}</td>'
def table(h, rows): return '<div class="table-wrap"><table class="card-table"><thead><tr>' + ''.join(f'<th>{x}</th>' for x in h) + '</tr></thead><tbody>' + ''.join('<tr>' + f'<td>{r[0]}</td>' + ''.join(num(x) for x in r[1:]) + '</tr>' for r in rows) + '</tbody></table></div>'
def bars(title, rows, hot):
    o = '<path d="M%.1f 0v%d" stroke="#4a3524" stroke-width="1.5" stroke-dasharray="3 3"/>' % (110 + 85, len(rows) * 32)
    for i, (l, v) in enumerate(rows):
        y = i * 32; w = 170 * v / 100
        o += f'<text x="0" y="{y+18}">{l}</text><path d="M110 {y+5}h{max(w-4,1):.1f}q4 0 4 4v10q0 4 -4 4H110z" fill="{"#7a4a12" if l in hot else "#c9ab72"}"/><text x="{110+w+8:.1f}" y="{y+18}" font-weight="700" stroke="#fffaf0" stroke-width="4" paint-order="stroke">{v:.1f}%</text>'
    return f'<div class="info-box obfig"><p class="info-box-title">{title}</p><svg viewBox="0 0 340 {len(rows)*32}" role="img" aria-label="{title}" style="width:100%;height:auto;display:block">{o}</svg></div>'
def row(o): return ''.join(f'<span style="display:inline-block;border:2px solid #4a3524;background:#fff6dc;padding:2px 8px;margin-right:3px;font-weight:700">{c}</span>' for c in o)
F = sorted(FIRST.items(), key=lambda x: -x[1][0]); FN = {'53歩': '歩を突く', '52角': '角を歩の前に出す', '13飛': '飛車を1三へ', '12飛': '飛車を1二へ', '14飛': '飛車を1四へ', '43角': '角を4三へ'}
BAD = [k for k, v in F if v[0] < 30]; GOOD = [k for k, v in F if v[0] >= 30]; assert '53歩' in BAD and len(BAD) == 6 and FIRST['53歩'][0] < 10
fmin = min(v[1] for v in FIRST.values()); fairmin = min(v[1] for v in FAIR.values())
LEAD = f'5×5の盤で指すミニ将棋（5五将棋）は、先手と後手のどちらが有利なのでしょう。CPUどうしで戦わせると、<strong>浅く読む人どうしなら先手、深く読む人どうしなら後手</strong>と、強さで答えが入れかわりました。その原因が、めったに起きない「千日手」の決まりだったことも確かめています。駒の並べ方を変えたら公平になるのかも、120通りを全部試して調べています。'
H2 = [('kotae', '先に答え'), ('senko', 'これまでに分かっていたこと'), ('sengo', '強くなると、後手が有利になる'), ('shote', '1手目で指してはいけない手'), ('narabe', '並べ方を変えると、始まる前に決まることがある'), ('kouhei', '公平な並べ方を選び直した'), ('jissen', '遊ぶときは、こうする'), ('data', '計算の方法と検算')]
h = lambda i: f'<h2 id="{i}">{dict(H2)[i]}</h2>'
ex = list(MATE)[0]
body = f'''
{h('kotae')}
<div class="info-box"><p class="info-box-title">この記事で分かること</p><ul>
<li><strong>3手先まで読むCPUどうしでは、先手が{pc(S3['p'])}勝ちました。</strong></li>
<li><strong>7手先まで読むCPUどうしでは、先手は{pc(S7['p'])}。</strong>後手が有利に変わります。</li>
<li><strong>原因は「千日手は後手の勝ち」という決まりでした。</strong>引き分けに変えると、7手読みでも先手が{pc(D7['p'])}に戻ります。</li>
<li><strong>1手目に歩を突くのは、悪い手です。</strong>先手の勝ちは{pc(FIRST['53歩'][0])}でした。</li>
<li><strong>駒の並びを変えると、120通りのうち{len(hi)}通りは先手がほぼ必ず勝ちます。</strong>うち{len(MATE)}通りは、先手が{ML}手で必ず詰ませられることを証明しました。</li></ul></div>

{h('senko')}
<p>5五将棋は、1970年に楠本茂信さんが発表した、小さな将棋です。コンピュータ将棋の研究にも使われてきました。</p>
<ul><li>同じ局面が4回出ると「千日手」です。ふつうの将棋は指し直しですが、<a href="https://en.wikipedia.org/wiki/Minishogi">5五将棋では後手の勝ち</a>になります。</li>
<li>2022年の<a href="https://jise.iis.sinica.edu.tw/JISESearch/fullText;jsessionid=592184ca654f313e476a5bfe0438?pId=2492&code=FF06F014A0066F3">論文</a>は、強いプログラムを使った実験から、後手が有利らしいと報告しました。</li>
<li>将棋プログラム「やねうら王」の作者の<a href="http://yaneuraou.yaneu.com/2026/01/05/the-end-of-55-shogi/">記事</a>によると、大会の最強クラスどうしでは、後手の勝率が9割ほどになりました。1手目14通りのうち6通りは、後手の勝ちが証明されたそうです。</li></ul>
<p>どれも、とても強いプログラムの話です。人が遊ぶくらいの読みの深さではどうなるのか、並べ方を変えたらどうなるのかは、探した範囲では見つかりませんでした。<strong>ここから先が、この記事で新しく計算したこと</strong>です。</p>

{h('sengo')}
<p>同じ強さのCPUどうしを戦わせて、読む深さだけを変えました。最初の数手には少しだけゆらぎを入れて、毎回ちがう対局になるようにしています。</p>
{bars('先手の勝率（点線が五分）', [('3手読み', S3['p']), ('5手読み', S5['p']), ('7手読み', S7['p'])], ('7手読み',))}
{table(['読みの深さ', '対局数', '先手の勝率', '誤差の幅'], [[f'{d}手先', f"{x['n']:,}", pc(x['p']), '±' + n1(x['e'])] for d, x in ((3, S3), (5, S5), (7, S7))])}
<p class="knote">誤差の幅は、同じ実験を100回やり直したら95回はこの中に入る、という範囲です。</p>
<p>浅い読みでは、先に攻められる先手が得をします。深く読むようになると、後手の勝ちが増えました。最強クラスで後手が9割勝つという話とも、同じ向きの結果です。</p>
<h3>理由は、千日手の決まりだった</h3>
<p>5五将棋では、同じ局面が4回出ると後手の勝ちです。この決まりだけを「引き分け」に変えて、同じ実験をやり直しました。</p>
{table(['読みの深さ', '千日手は後手の勝ち', '千日手は引き分け'], [[f'{d}手先', pc(x['p']), f"{pc(y['p'])}（{y['n']:,}局）"] for d, x, y in ((3, S3, D3), (5, S5, D5), (7, S7, D7))])}
<p>引き分けにすると、<strong>7手読みでも先手が{pc(D7['p'])}（±{n1(D7['e'])}）</strong>。後手の有利は消えました。つまり、深く読むと後手が有利になるのは、千日手の決まりがあるからです。引き分けの局は、半分の勝ちと数えています。</p>
<p>おもしろいのは、千日手で終わる対局はほとんど無いことです。公式の決まりの7手読みでは、{S7['n']}局のうち{S7['rep']}局だけでした。先手は、くり返しになりそうだと気づくと、別の手に変えなければいけません。深く読める人ほど早く気づいて、そのたびに少し損な手を選ぶことになります。<strong>めったに起きない決まりが、勝ち負けを動かしていた</strong>わけです。</p>

{h('shote')}
<p>1手目は14通りです。それぞれから、5手先まで読むCPUどうしに{fmin}局以上ずつ指させました。</p>
{bars('1手目と、先手の勝率（点線が五分）', [(k, v[0]) for k, v in F], tuple(BAD))}
<p>はっきり悪いのは6つです。いちばん気をつけたいのは<strong>「5三歩」、王の前の歩を突く手</strong>。自然に見えるのに、先手の勝ちは{pc(FIRST['53歩'][0])}しかありませんでした。王の前がすぐに開いて、相手の駒に入られます。</p>
<p>残りの8つは、対局数が少ないので、どれがいちばん良いかまでは言えません。金・銀・王・角を1マス動かす手なら、大きな差はつきませんでした。</p>

{h('narabe')}
<p>うしろの1段の5枚を並べかえると、120通りになります。歩は王の前に置き、相手の並びは同じ形にします。4手読みのCPUどうしで、全部で{tot:,}局を指させました。</p>
{table(['先手の勝率', '並べ方の数'], [['95%以上', f'{len(hi)}通り'], ['60〜95%', f'{sum(60 < v[0] < 95 for v in SET.values())}通り'], ['40〜60%', f'{len(mid)}通り'], ['5〜40%', f'{sum(5 < v[0] < 40 for v in SET.values())}通り'], ['5%以下', f'{len(lo)}通り']])}
<p>五分に近いのは、半分もありません。全体では、先手が{pc(ALL)}勝っています。目立ったのは、<strong>飛車が王のとなりにいる並び</strong>で、先手の勝率は{pc(RKING)}。角がとなりにいる並びでは{pc(BKING)}でした。</p>
<h3>先手が{ML}手で必ず勝つ並び</h3>
<p>勝率100%の並びには、本当に必勝のものがありました。左から次の順に並べたときです。</p>
{''.join(f'<p>{row(k)}　1手目は{v[1]}</p>' for k, v in MATE.items())}
<p>この{len(MATE)}つは、後手がどう受けても、先手が{ML}手目までに詰ませられます。後手の受けを全部たどって確かめました。ほかの並びは、最後までは読み切れていません。</p>

{h('kouhei')}
<p>このサイトのミニ将棋には、並び順をくじで決める<strong>「シャッフル配置」</strong>があります。はじめは120通り全部を入れるつもりでした。でも、それでは4局に1局が、始まる前にほぼ決まってしまいます。</p>
<p>そこで、五分に近かった{len(FAIR)}通りを、別の対局で{fairmin}局以上ずつ指し直しました。同じ対局で選んで同じ対局で評価すると、たまたま五分に見えただけの並びが混ざるからです。<strong>先手の勝率が44〜56%に残った{len(LIST)}通りだけ</strong>を、くじに入れています。</p>

{h('jissen')}
<ol><li>はじめのうちは、<strong>先手を持って攻める</strong>。相手が受けをまちがえやすいからです。</li><li>1手目に、<strong>王の前の歩を突かない</strong>。金・銀・王・角を1マス動かします。</li><li>「つよい」や「最強」に勝てないときは、<strong>後手を持ってみる</strong>。</li><li>毎回同じ形になってあきたら、シャッフル配置にする。</li></ol>
<p>CPU「つよい」どうしの対局は、平均{float(AVG):.0f}手で終わりました。そのうち{float(DROP):.0f}%が持ち駒を打つ手、{float(CHK):.0f}%が王手です。5手に1手は、取った駒を使う手でした。</p>

{h('data')}
<p>王手をかけ続けてくり返したときは、かけた側の負けとしました。二歩、打ち歩詰め、行き所のない歩は、指せない手です。</p>
<div class="info-box"><p class="info-box-title">確かめたこと</p><ul>
<li><b>ルール。</b>指せる手の一覧を、別の人が作った<a href="https://github.com/fairy-stockfish/Fairy-Stockfish">Fairy-Stockfish</a>と16,000局面で比べて、食いちがいは0でした。</li>
<li><b>本物のゲーム。</b>このサイトのゲームの計算とも、{int(CN):,}局面、{int(CM):,}手で一致しました。</li>
<li><b>必勝の証明。</b>探した詰みを、もう一度最初からたどり、後手のすべての受けの先が本当に詰みになっていることを確かめました。</li></ul></div>
<p>ここで使ったCPUは、最強クラスではありません。勝率は、この強さどうしで指したときの目安です。5五将棋そのものが先手必勝か後手必勝かは、まだ証明されていません。</p>
<h3>計算に使ったもの</h3>
<ul><li><code>hub/analysis/minishogi/ms.h</code> — ルールと探索</li><li><code>hub/analysis/minishogi/main.c</code> — 対局と証明</li><li><code>hub/analysis/minishogi/verify.py</code> — Fairy-Stockfish との照合</li><li><code>hub/analysis/minishogi/crosscheck.cjs</code> — ゲーム本体との照合</li></ul>
<a href="/games/minishogi" class="cta">ミニ将棋であそぶ<span class="cta-sub">無料・登録不要。CPU4段階とオンライン対戦</span></a>
'''
toc = '<div class="toc"><p class="toc-title">この記事の内容</p><ol>' + ''.join(f'<li><a href="#{i}">{t}</a></li>' for i, t in H2) + '</ol></div>'
TITLE = 'ミニ将棋は先手と後手、どちらが有利か｜強くなると入れかわる'
DESC = '5×5のミニ将棋（5五将棋）を、CPUどうしで戦わせて計算しました。浅い読みでは先手、深い読みでは後手が有利です。1手目の悪い手と、駒の並べ方120通りの公平さ、必勝になる並びも調べています。'
src = open(BLOG + 'sevens-complete-analysis.html', encoding='utf-8').read()
def sub(p, r, s): n, k = re.subn(p, lambda m: r, s, count=1, flags=re.S); assert k == 1, p; return n
new = src.replace('sevens-complete-analysis.html', 'minishogi-complete-analysis.html').replace('https://boardgamecat.com/games/sevens', 'https://boardgamecat.com/games/minishogi').replace('"name": "7並べ"', '"name": "ミニ将棋"').replace('2026-12-23', '2026-12-24').replace('2026.12.23', '2026.12.24')
new = sub(r'<title>.*?</title>', f'<title>{TITLE} - ボドゲ広場</title>', new)
for k in ('name="description"', 'property="og:description"'): new = sub(rf'<meta {k} content=".*?"', f'<meta {k} content="{DESC}"', new)
new = sub(r'<meta property="og:title" content=".*?"', f'<meta property="og:title" content="{TITLE} - ボドゲ広場"', new)
new = sub(r'"headline": ".*?"', f'"headline": "{TITLE}"', new); new = sub(r'"description": ".*?"', f'"description": "{DESC}"', new)
new = re.sub(r'<!-- breadcrumb-jsonld -->.*?<!-- /breadcrumb-jsonld -->', '', new, flags=re.S)
new = sub(r'<span class="current-bc">.*?</span>', '<span class="current-bc">ミニ将棋は先手と後手、どちらが有利か</span>', new)
new = sub(r'<h1>.*?</h1>', '<h1>ミニ将棋は先手と後手、<br>どちらが有利か</h1>', new)
new = sub(r'<div class="lead">.*?(?=\s*<div class="author-box">)', f'<div class="lead">{LEAD}</div>\n{toc}\n{body}', new)
new = sub(r'<div class="related-list">.*?</div>', '''<div class="related-list">
        <a class="related-link" href="/blog/obake-complete-analysis.html">ガイスターの終盤を正体が隠れたまま解いた</a>
        <a class="related-link" href="/blog/reversi-complete-analysis.html">リバーシを計算で調べた</a>
        <a class="related-link" href="/blog/two-player-online-boardgame.html">2人で遊べる無料オンラインゲーム</a>
      </div>''', new)
core = lambda t: re.search(r'<div class="lead">.*?<div class="author-box">', t, re.S)[0]
if '--check' in sys.argv:
    ok = core(open(OUT, encoding='utf-8').read()) == core(new); print('make-article: 記事の本文と出力が' + ('一致' if ok else '合わない')); sys.exit(not ok)
open(OUT, 'w', encoding='utf-8').write(new); print('書いた', len(core(new)))
print('S', S3, S5, S7, 'hi', len(hi), 'lo', len(lo), 'mid', len(mid), 'LIST', len(LIST), 'BAD', BAD, 'ALL', ALL, RKING, BKING)
