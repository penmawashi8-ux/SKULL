# 記事の数字を out_*.txt と突き合わせる。python3 -I audit4.py
import re, sys, os

D = '/home/user/SKULL/hub/analysis/connect4'
ART = '/home/user/SKULL/hub/public/blog/connect4-complete-analysis.html'
art = open(ART, encoding='utf-8').read()
out = {f: open(os.path.join(D, f), encoding='utf-8').read()
       for f in os.listdir(D) if f.startswith('out_') and f.endswith('.txt')}

ok = bad = 0
def ck(label, cond, detail=''):
    global ok, bad
    if cond:
        ok += 1
        print('  OK  ', label)
    else:
        bad += 1
        print('  NG  ', label, detail)

def inart(s):
    return s in art

def jp(n):
    """123456789 -> '1億2,345万6,789' 形式（記事の書きかた）"""
    n = int(n)
    oku, r = divmod(n, 10**8)
    man, low = divmod(r, 10**4)
    parts = []
    if oku: parts.append(f'{oku:,}億')
    if man: parts.append(f'{man:,}万')
    if low or not parts: parts.append(f'{low:,}')
    return ''.join(parts)

def solve_rows(txt):
    """solve の出力から (盤, 結果, 局面) を拾う"""
    rows = []
    for m in re.finditer(r'盤 (\d+)列×(\d+)段\n結果 (\S+)  評価値 (-?\d+)\n調べた局面 (\d+)', txt):
        rows.append((int(m[1]), int(m[2]), m[3], int(m[4]), int(m[5])))
    return rows

print('=== 盤を数える ===')
b = out['out_board76.txt']
ck('69本', '4つ並びになりうる線 69本' in b and inart('4つ並びになりうる線が69本'))
hb = int(re.search(r'ヨコ (\d+)本', b)[1]); tb = int(re.search(r'タテ (\d+)本', b)[1])
na = sum(int(x) for x in re.findall(r'ナナメ[／＼] (\d+)本', b))
ck('内訳 ヨコ24・タテ21・ナナメ24', (hb, tb, na) == (24, 21, 24) and inart(f'ヨコ{hb}本・タテ{tb}本・ナナメ{na}本'))
ck('合計が69', hb + tb + na == 69)
grid = [l.split() for l in re.search(r'マスごとに通る線の数（上の段から）\n((?:    .*\n)+)', b)[1].strip('\n').split('\n')]
ck('セル表が6行7列', len(grid) == 6 and all(len(r) == 7 for r in grid))
for r, row in enumerate(grid):
    dan = 6 - r
    cells = ''.join(f'<td{"" if c!=3 else ""}>' for c in [])  # noop
    want = row
    # 記事の該当行
    m = re.search(r'<td class="card-num">%d段目</td>((?:<td[^>]*>\d+</td>)+)' % dan, art)
    got = re.findall(r'>(\d+)</td>', m[1]) if m else None
    ck(f'{dan}段目の行', got == want, f'got={got} want={want}')
ck('最大13本', max(int(x) for r in grid for x in r) == 13 and inart('13本'))
ck('四すみ3本', grid[0][0] == '3' and grid[-1][-1] == '3' and inart('四すみで、3本'))
br = out['out_board76rock.txt']
ck('いわ入りで62本', '4つ並びになりうる線 62本' in br and inart('69本あった線が62本に減ります'))
ck('いわ入りで置けるマス41', '置けるマス 41' in br)

print('=== 7列×6段 ===')
s76 = out['out_solve76.txt']
n76 = int(re.search(r'調べた局面 (\d+)', s76)[1])
ck('1997094020', n76 == 1997094020 and inart(jp(n76)), jp(n76))
ck('先手の勝ち 評価値1', '手番の勝ち  評価値 1' in s76)
f76 = out['out_first76.txt']
cols = re.findall(r'列(\d)  (\S+)  評価値 (-?\d+)  局面 (\d+)', f76)
ck('7列ぶん', len(cols) == 7)
want_res = ['後手の勝ち','後手の勝ち','引き分け','先手の勝ち','引き分け','後手の勝ち','後手の勝ち']
ck('列ごとの答え', [c[1] for c in cols] == want_res, [c[1] for c in cols])
for c, res, val, cnt in cols:
    label = {'0':'列0（左はし）','3':'列3（まん中）','6':'列6（右はし）'}.get(c, f'列{c}')
    m = re.search(r'<td class="card-num">%s</td><td[^>]*>([^<]+)</td><td>([^<]+)</td>' % re.escape(label), art)
    ck(f'記事の{label}', m is not None and m[1] == res and m[2] == jp(cnt),
       f'{m.groups() if m else None} want={res},{jp(cnt)}')
tot = int(re.search(r'のべ局面 (\d+)', f76)[1])
ck('のべ5635803034', tot == 5635803034 and inart(jp(tot)), jp(tot))
ck('1列/2列/4列の内訳', '先手の勝ち 1列・引き分け 2列・後手の勝ち 4列' in f76)
p76 = out['out_pv76.txt']
seq = re.search(r'手順: ([\d,]+)', p76)[1]
ply = int(re.search(r'(\d+)手目で決まった', p76)[1])
ck('41手目', ply == 41 and inart('<strong>41手目</strong>'))
ck('手順が記事と一致', seq.replace(',', ', ') in art)
ck('手順の長さ41', len(seq.split(',')) == 41)

print('=== 盤の大きさ ===')
rows = solve_rows(out['out_solve_small.txt'])
ck('13盤', len(rows) == 13, len(rows))
name = {'手番の勝ち': '先手の勝ち', '手番の負け': '後手の勝ち', '引き分け': '引き分け'}
for w, h, res, val, cnt in rows:
    got = re.findall(r'<td class="card-num">%d列×%d段</td><td[^>]*>([^<]+)</td><td>([^<]+)</td>' % (w, h), art)
    ck(f'{w}列×{h}段', (name[res], jp(cnt)) in got,
       f'got={got} want={name[res]},{jp(cnt)}')
ck('14盤と書いてある', inart('14の盤のうち11が引き分け'))
ck('引き分けが11', sum(1 for r in rows if r[2] == '引き分け') + 0 == 11, sum(1 for r in rows if r[2]=='引き分け'))

print('=== 最初の1手（小さい盤） ===')
for blk in out['out_first_small.txt'].split('置換表')[1:]:
    w, h = re.search(r'盤 (\d+)列×(\d+)段', blk).groups()
    a, d, b2 = re.search(r'先手の勝ち (\d+)列・引き分け (\d+)列・後手の勝ち (\d+)列', blk).groups()
    m = re.search(r'<td class="card-num">%s列×%s段</td><td>(\d+)列</td><td[^>]*>(\d+)列</td><td[^>]*>(\d+)列</td>' % (w, h), art)
    ck(f'{w}列×{h}段 の内訳', m is not None and list(m.groups()) == [a, d, b2],
       f'{m.groups() if m else None} want={a},{d},{b2}')
ck('7x6の内訳行', re.search(r'<td class="card-num">7列×6段</td><td[^>]*>1列</td><td>2列</td><td[^>]*>4列</td>', art) is not None)
ck('7列×4段はまん中だけ引き分け',
   re.search(r'盤 7列×4段\n列0  後手の勝ち.*\n列1  後手の勝ち.*\n列2  後手の勝ち.*\n列3  引き分け.*\n列4  後手の勝ち.*\n列5  後手の勝ち.*\n列6  後手の勝ち', out['out_first_small.txt']) is not None)

print('=== 決まる手 ===')
for blk in out['out_pv_small.txt'].split('置換表')[1:]:
    mm = re.search(r'盤 (\d+)列×(\d+)段', blk)
    if not mm: continue
    w, h = int(mm[1]), int(mm[2])
    fin = re.search(r'(\d+)手目で決まった', blk) or re.search(r'(\d+)手で盤が埋まった', blk)
    lbl = f'{fin[1]}手目' if '手目で決まった' in blk else f'{fin[1]}手'
    m = re.search(r'<td class="card-num">%d列×%d段</td><td[^>]*>[^<]+</td><td[^>]*>%s</td><td>%d</td>' % (w, h, re.escape(lbl), w*h), art)
    ck(f'{w}列×{h}段 → {lbl} / {w*h}マス', m is not None)

print('=== いわ ===')
rk = out['out_rocks_small.txt'] + out['out_rocks76.txt']
blocks = {}
for blk in rk.split('置換表')[1:]:
    mm = re.search(r'盤 (\d+)列×(\d+)段', blk)
    w, h = int(mm[1]), int(mm[2])
    none = re.search(r'いわなし\s+(\S+)', blk)[1]
    rocks = re.findall(r'いわ 列(\d)\s+(\S+)\s+評価値 (-?\d+)', blk)
    blocks[(w, h)] = (none, rocks)
ck('14盤ぶん', len(blocks) == 14, sorted(blocks))
nrock = sum(len(v[1]) for v in blocks.values())
ck('岩あり75通り', nrock == 75 and inart('岩ありだけで75通り、岩なしと合わせて89通り'), nrock)
even = [k for k in blocks if k[1] % 2 == 0]
ck('偶数段は8盤', len(even) == 8, sorted(even))
ck('偶数段は全列で先手の勝ち',
   all(all(r[1] == '手番の勝ち' for r in blocks[k][1]) for k in even))
odd = sorted(k for k in blocks if k[1] % 2 == 1)
ck('奇数段は6盤', len(odd) == 6, odd)
desc = {}
for k in odd:
    ws = [r for r in blocks[k][1] if r[1] == '手番の勝ち']
    if not ws: desc[k] = 'none'
    elif len(ws) == len(blocks[k][1]): desc[k] = 'all'
    elif len(ws) == 1 and int(ws[0][0]) == k[0] // 2: desc[k] = 'centre'
    else: desc[k] = 'other'
ck('4列×5段=動かない', desc[(4,5)] == 'none')
ck('5列×5段=まん中だけ', desc[(5,5)] == 'centre')
ck('6列×5段=動かない', desc[(6,5)] == 'none')
ck('7列×5段=全列', desc[(7,5)] == 'all')
ck('4列×7段=動かない', desc[(4,7)] == 'none')
ck('5列×7段=まん中だけ', desc[(5,7)] == 'centre')
for k, d in desc.items():
    lab = {'none': f'引き分け（全{k[0]}列）', 'all': f'先手の勝ち（全{k[0]}列）', 'centre': 'まん中の列だけ先手の勝ち'}[d]
    m = re.search(r'<td class="card-num">%d列×%d段</td><td>引き分け</td><td[^>]*>%s</td>' % (k[0], k[1], re.escape(lab)), art)
    ck(f'記事の{k[0]}列×{k[1]}段（奇数段）', m is not None)
for k in sorted(even):
    none = name[blocks[k][0]]
    extra = '（全%d列）' % k[0]
    m = re.search(r'<td class="card-num">%d列×%d段</td><td>%s</td><td[^>]*>先手の勝ち%s</td>' % (k[0], k[1], re.escape(none), re.escape(extra)), art)
    ck(f'記事の{k[0]}列×{k[1]}段（偶数段）', m is not None)
r76 = dict((int(c), int(v)) for c, _, v in blocks[(7,6)][1])
ck('7x6 いわ評価値 列0-2=3', all(r76[c] == 3 for c in (0,1,2)))
ck('7x6 いわ評価値 列3=6', r76[3] == 6 and inart('<td class="card-num">列3（まん中）</td><td>先手の勝ち</td><td class="hi">6</td>'))
ck('7x6 いわ評価値 列4-6=3', all(r76[c] == 3 for c in (4,5,6)))

print('=== 局面数 ===')
cnt = re.findall(r'盤 (\d+)列×(\d+)段\n(?:.*\n)*?到達できる局面 合計 (\d+)', out['out_count.txt'])
ck('6通り', len(cnt) == 6, cnt)
for w, h, n in cnt:
    m = re.search(r'<td class="card-num">%s列×%s段</td><td>%s</td>' % (w, h, re.escape(jp(n))), art)
    ck(f'{w}列×{h}段 = {jp(n)}', m is not None)
ck('Tromp 5値', inart('1列＝5、2列＝179、3列＝6000、4列＝161029、5列＝3945711'))
ck('検算[11]が通っている', '[OK] [11]' in out['out_check.txt'] and
   '1列=5 2列=179 3列=6000 4列=161029 5列=3945711' in out['out_check.txt'])

print('=== CPU ===')
cb = out['out_cpubench.txt']
for lv, jpn in ((1, 'よわい'), (2, 'ふつう'), (3, 'つよい')):
    w, l, d = re.search(r'レベル%d  CPUの勝ち (\d+)・負け (\d+)・引き分け (\d+)' % lv, cb).groups()
    m = re.search(r'<td class="card-num">%s</td><td[^>]*>%s</td><td>%s</td><td>%s</td>' % (jpn, w, l, d), art)
    ck(f'{jpn} 対ランダム {w}/{l}/{d}', m is not None)
    hit, tot2, pct = re.search(r'レベル%d  (\d+) / (\d+) 局面  ([\d.]+)%%' % lv, cb).groups()
    m = re.search(r'<td class="card-num">%s</td><td[^>]*>%s%%</td><td>%s / %s</td>' % (jpn, re.escape(pct), hit, tot2), art)
    ck(f'{jpn} 最善手一致 {hit}/{tot2} {pct}%', m is not None)

print('=== 突き合わせ・検算 ===')
cc = out['out_crosscheck.txt']
g, p, diff = re.search(r'くらべた対局 (\d+)  手数 (\d+)  ちがい (\d+)', cc).groups()
ck(f'{g}局 {p}手 ちがい{diff}', (g, p, diff) == ('18', '348', '0') and
   inart(f'<strong>{g}局、合計{p}手で差は0</strong>'))
ck('18局とも終局', f'きちんと終わった対局 {g}' in cc)
chk = out['out_check.txt']
ck('12項目すべて通った', '12項目すべて通った' in chk and inart('検算（12項目）'))
cm = out['out_cmp44.txt']
plains = re.findall(r'素直なミニマックス  評価値 (-?\d+)  局面 (\d+)', cm)
ck('素朴ミニマックス 83078201', plains[0] == ('0', '83078201') and inart('8,307万8,201局面'))
ck('いわ入り 22745890', plains[1] == ('2', '22745890') and inart('2,274万5,890局面'))
ck('3つとも一致', cm.count('3つとも一致 はい') == 2)

print('=== 検算の個数 ===')
for i in range(1, 13):
    ck(f'検算[{i}] OK', f'[OK] [{i}]' in chk)
for s in ['20万局面で差0', '4万688局面で差0', '5万局面で差0', '299局面']:
    ck(f'記事に「{s}」', inart(s))

print()
print(f'OK {ok} / NG {bad}')
sys.exit(1 if bad else 0)
