#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""記事に書いた数字を、プログラムの出力（out_*.txt）と1つずつ突き合わせる。

    python3 -I audit.py

NG が1件でもあれば、記事かプログラムのどちらかが間違っている。
記事を直したら必ずこれを通すこと。
"""
import html
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ART = os.path.join(HERE, '..', '..', 'public', 'blog', 'blokus-complete-analysis.html')

OK = NG = 0


def chk(name, cond, got=''):
    global OK, NG
    if cond:
        OK += 1
        print('[OK] ' + name)
    else:
        NG += 1
        print('[NG] ' + name + ('  ← ' + got if got else ''))


def out(name):
    p = os.path.join(HERE, name)
    if not os.path.exists(p):
        print('!! %s が無い。run-all.sh を流してください。' % name)
        sys.exit(1)
    return open(p, encoding='utf-8').read()


def num(s):
    """文字列から数を取り出す。カンマ・全角・「局」などの付属は落とす。"""
    t = re.sub(r'[^0-9+-]', '', s)
    if t in ('', '+', '-'):
        return None
    return int(t)


# ---------------------------------------------------------------- 記事を読む
raw = open(ART, encoding='utf-8').read()


def strip(t):
    t = re.sub(r'<[^>]+>', '', t)
    return html.unescape(t).strip()


# 表を順番に取り出す。各表は [[セル, ...], ...]
TABLES = []
for m in re.finditer(r'<table class="card-table">(.*?)</table>', raw, re.S):
    rows = []
    for r in re.finditer(r'<tr>(.*?)</tr>', m.group(1), re.S):
        cells = [strip(c) for c in re.findall(r'<t[dh][^>]*>(.*?)</t[dh]>', r.group(1), re.S)]
        rows.append(cells)
    TABLES.append(rows)

TEXT = strip(re.sub(r'<(script|style)[^>]*>.*?</\1>', '', raw, flags=re.S))
TEXT = re.sub(r'\s+', ' ', TEXT)


def says(s):
    return s in TEXT


# ---------------------------------------------------------------- 1. ピース
print('\n--- ピースの数 ---')
pieces = out('out_pieces.txt')
got = {}
for m in re.finditer(r'(\d)マス\s+ピース (\d+)種類\s+向き (\d+)通り', pieces):
    got[int(m.group(1))] = (int(m.group(2)), int(m.group(3)))
chk('out_pieces.txt に1〜5マスの行がある', sorted(got) == [1, 2, 3, 4, 5], str(sorted(got)))

tb = TABLES[0]
chk('ピースの表が7行（見出し＋5＋合計）', len(tb) == 7, str(len(tb)))
for i, sz in enumerate([1, 2, 3, 4, 5]):
    row = tb[i + 1]
    kinds, orients = got[sz]
    chk('ピース表 %dマス: 種類 %d' % (sz, kinds), num(row[1]) == kinds, row[1])
    chk('ピース表 %dマス: 向き %d' % (sz, orients), num(row[2]) == orients, row[2])
    chk('ピース表 %dマス: マスの合計 %d' % (sz, kinds * sz), num(row[3]) == kinds * sz, row[3])
tk = sum(v[0] for v in got.values())
to = sum(v[1] for v in got.values())
tc = sum(k * v[0] for k, v in got.items())
chk('ピース表 合計の種類 %d' % tk, num(tb[6][1]) == tk, tb[6][1])
chk('ピース表 合計の向き %d' % to, num(tb[6][2]) == to, tb[6][2])
chk('ピース表 合計のマス %d' % tc, num(tb[6][3]) == tc, tb[6][3])
chk('本文「21個」がプログラムの種類数と一致', tk == 21 and says('ピースは21個あります'), str(tk))
chk('本文「1・1・2・5・12」が種類数と一致',
    says('1・1・2・5・12') and [got[s][0] for s in (1, 2, 3, 4, 5)] == [1, 1, 2, 5, 12])
chk('本文「1・2・6・19・63」が向きの数と一致',
    says('1・2・6・19・63') and [got[s][1] for s in (1, 2, 3, 4, 5)] == [1, 2, 6, 19, 63])
chk('本文「合計91通り」が向きの合計と一致', says('合計91通り') and to == 91)
chk('FAQ の「合計21個、マスの合計は89」が一致',
    says('合計21個、マスの合計は89') and tk == 21 and tc == 89)

# ---------------------------------------------------------------- 2. 形の図
print('\n--- ピースの形の図 ---')


def shapes_from_out(txt):
    """out_pieces.txt の形を {名前: [行, ...]} にする。"""
    res, cur = {}, None
    for ln in txt.split('\n'):
        m = re.match(r'\s{2}(\S+)\s+(\d)マス\s+向き', ln)
        if m:
            cur = m.group(1)
            res[cur] = []
            continue
        if cur is not None and re.match(r'^\s{4}[■・]+\s*$', ln):
            res[cur].append(ln.strip())
        elif cur is not None and ln.strip() and not re.match(r'^\s{4}[■・]', ln):
            cur = None
    return res


SH = shapes_from_out(pieces)
chk('out_pieces.txt から21個の形が読めた', len(SH) == 21, str(len(SH)))

# 記事の図（make-figs.py が out_pieces.txt から作った SVG）を読み返す
U, GAP = 12, 1


def figs_from_article(tag):
    m = re.search(r'<!-- fig:%s -->(.*?)<!-- /fig:%s -->' % (tag, tag), raw, re.S)
    if not m:
        return None
    res = {}
    for sv in re.finditer(r'<svg[^>]*data-piece="([^"]+)"[^>]*data-rows="(\d+)"[^>]*'
                          r'data-cols="(\d+)"[^>]*>(.*?)</svg>', m.group(1), re.S):
        nm, h, w = sv.group(1), int(sv.group(2)), int(sv.group(3))
        grid = [['・'] * w for _ in range(h)]
        for rc in re.finditer(r'<rect x="(\d+)" y="(\d+)"', sv.group(4)):
            x, y = int(rc.group(1)), int(rc.group(2))
            if x % (U + GAP) or y % (U + GAP):
                res[nm] = ['座標がマス目に乗っていない']
                break
            c, r = x // (U + GAP), y // (U + GAP)
            if not (0 <= r < h and 0 <= c < w):
                res[nm] = ['座標が箱からはみ出している']
                break
            grid[r][c] = '■'
        else:
            res[nm] = [''.join(g) for g in grid]
    return res


fig1 = figs_from_article('pieces')
chk('記事に5マスのピースの図がある', fig1 is not None and len(fig1) == 12,
    str(sorted(fig1)) if fig1 else 'なし')
if fig1:
    for nm, rows in fig1.items():
        want = SH.get(nm)
        chk('図の %s がプログラムの形と一致' % nm, rows == want,
            '記事 %s / 出力 %s' % (rows, want))
    chk('図に5マス以外がまぎれていない', all(sum(r.count('■') for r in v) == 5 for v in fig1.values()),
        str({k: sum(r.count('■') for r in v) for k, v in fig1.items()}))

# ---------------------------------------------------------------- 3. 置ける数
print('\n--- 置ける場所の数 ---')
place = out('out_place.txt')
PL = {}
for m in re.finditer(r'盤 (\d+)×\d+.*?\n(?:.*\n)*?合計 (\d+)通り', place):
    PL[int(m.group(1))] = int(m.group(2))
fc = out('out_firstcount.txt')
FC = {}
for m in re.finditer(r'盤 (\d+)×\d+.*?\n(?:.*\n)*?合計 (\d+)通り', fc):
    FC[int(m.group(1))] = int(m.group(2))
chk('out_place.txt に6つの盤', sorted(PL) == [5, 6, 7, 8, 11, 14], str(sorted(PL)))
chk('out_firstcount.txt に6つの盤', sorted(FC) == [5, 6, 7, 8, 11, 14], str(sorted(FC)))

tb = TABLES[1]
chk('置ける場所の表が7行', len(tb) == 7, str(len(tb)))
for row in tb[1:]:
    n = num(row[0].split('×')[0])
    chk('置ける場所 %d×%d: %d通り' % (n, n, PL[n]), num(row[1]) == PL[n], row[1])
    chk('最初の1個 %d×%d: %d通り' % (n, n, FC[n]), num(row[2]) == FC[n], row[2])

# 414 の内訳
first14 = re.search(r'盤 14×14  スタート地点.*?\n((?:  \dマス.*\n)+)合計 (\d+)通り', fc)
parts = [int(x) for x in re.findall(r'(\d+)通り', first14.group(1))]
chk('14×14 の最初の1個の内訳 = %s' % parts, parts == [1, 4, 18, 76, 315], str(parts))
chk('内訳の和が合計と一致', sum(parts) == int(first14.group(2)))
chk('本文の計算式「1 + 4 + 18 + 76 + 315」が内訳と一致',
    says('= 1 + 4 + 18 + 76 + 315') and parts == [1, 4, 18, 76, 315])
chk('本文の「414通り」が一致', says('<strong>414通り</strong>'.replace('<strong>', '').replace('</strong>', ''))
    and int(first14.group(2)) == 414)
# 向きの数×マス数 と一致するか（記事がそう書いているので）
calc = sum(got[s][1] * s for s in (1, 2, 3, 4, 5))
chk('「向きの数×マス数」の和が414', calc == 414, str(calc))
chk('本文の「239通りに減る」が 8×8 の値と一致', says('8×8以下で239通りまで減る') and FC[8] == 239,
    str(FC[8]))

# スタート地点。ゲーム本体の式をここでもう一度書いて、3つが合うか見る。
print('\n--- スタート地点 ---')
SP = {}
for ln in out('out_startpos.txt').split('\n'):
    t = ln.split()
    if len(t) == 3:
        SP[int(t[0])] = [int(t[1]), int(t[2])]


def start_here(n):
    k = 4 if n >= 13 else (3 if n >= 10 else 1)
    return [k * n + k, (n - 1 - k) * n + (n - 1 - k)]


chk('out_startpos.txt に6つの盤', sorted(SP) == [5, 6, 7, 8, 11, 14], str(sorted(SP)))
for n in sorted(SP):
    chk('スタート地点 %d×%d が %s' % (n, n, start_here(n)), SP[n] == start_here(n),
        '出力 %s' % SP[n])
game = open(os.path.join(HERE, '..', '..', 'public', 'play', 'blokus',
                         'index.html'), encoding='utf-8').read()
m = re.search(r'const k = n >= (\d+) \? (\d+) : \(n >= (\d+) \? (\d+) : (\d+)\);', game)
chk('ゲーム本体の式が読めた', m is not None, '')
chk('ゲーム本体の式が解析プログラムと同じ',
    m and [int(x) for x in m.groups()] == [13, 4, 10, 3, 1], m.groups() if m else '')
chk('本文のスタート地点の説明が式と一致',
    says('13×13以上は角から5マス目、10×10〜12×12は4マス目、それより小さい盤は2マス目')
    and start_here(14)[0] == 4 * 14 + 4 and start_here(11)[0] == 3 * 11 + 3
    and start_here(8)[0] == 1 * 8 + 1)
chk('本文「8×8なら2行2列目」が一致', says('8×8なら左上から数えて2行2列目') and SP[8][0] == 1 * 8 + 1)
chk('本文「11×11は412通り」が出力と一致', says('11×11は412通り') and FC[11] == 412, str(FC[11]))
chk('11×11で足りない2通りが、まっすぐなIのぶんと合う',
    FC[14] - FC[11] == 2 and says('たてとよこで1通りずつ盤からはみ出します'),
    '%d - %d' % (FC[14], FC[11]))

# ---------------------------------------------------------------- 4. 読み切り
print('\n--- 読み切り ---')
solve = out('out_solve.txt')
SOLVE, NODES = {}, {}
for ln in solve.split('\n'):
    m = re.match(r'(\d+)×\d+ (\d)マスまで: (.*)', ln)
    if not m:
        continue
    n, mc, rest = int(m.group(1)), int(m.group(2)), m.group(3)
    if '打ち切り' in rest or '飛ばした' in rest or '試していない' in rest:
        SOLVE[(n, mc)] = None
        continue
    d = re.search(r'マス数の差 ([+-]\d+)', rest)
    nd = re.search(r'調べた局面 (\d+)', rest)
    SOLVE[(n, mc)] = int(d.group(1))
    NODES[(n, mc)] = int(nd.group(1))

tb = TABLES[2]
chk('読み切りの表が6行', len(tb) == 6, str(len(tb)))
for row in tb[1:]:
    n = num(row[0].split('×')[0])
    for i, mc in enumerate([1, 2, 3, 4, 5]):
        cell = row[i + 1]
        want = SOLVE.get((n, mc), 'なし')
        if cell in ('読めず', '打ち切り', '—'):
            chk('読み切り %d×%d %dマス: 打ち切りと書いてある' % (n, n, mc), want is None, str(want))
        else:
            chk('読み切り %d×%d %dマス: %s' % (n, n, mc, cell), num(cell) == want, '出力 %s' % want)

tb = TABLES[3]
for row in tb[1:]:
    n = num(row[0].split('×')[0])
    for i, mc in enumerate([3, 4, 5]):
        cell = row[i + 1]
        want = NODES.get((n, mc))
        if cell in ('読めず', '打ち切り', '—'):
            chk('局面数 %d×%d %dマス: 打ち切り' % (n, n, mc), want is None, str(want))
        else:
            chk('局面数 %d×%d %dマス: %s' % (n, n, mc, cell), num(cell) == want, '出力 %s' % want)

chk('リードの「5×5が14マス」', says('5×5が14マス'), '')
chk('5×5の21個フルが +14', SOLVE[(5, 5)] == 14, str(SOLVE[(5, 5)]))
chk('6×6の21個フルが +3', SOLVE[(6, 5)] == 3, str(SOLVE[(6, 5)]))
chk('7×7の21個フルが +3', SOLVE[(7, 5)] == 3, str(SOLVE[(7, 5)]))
chk('本文「6×6と7×7はどちらも3マス」が一致',
    says('6×6と7×7はどちらも3マス') and SOLVE[(6, 5)] == SOLVE[(7, 5)] == 3)
chk('本文「6億3883万8857局面」が 7×7 の局面数と一致',
    says('6億3883万8857局面') and NODES[(7, 5)] == 638838857, str(NODES.get((7, 5))))
chk('マイナスの欄が無いと書いてあるのは正しい',
    all(v is None or v >= 0 for v in SOLVE.values()),
    str([k for k, v in SOLVE.items() if v is not None and v < 0]))

# 両方のスタート地点を踏めるピース（5×5が壊れている理由）
print('\n--- 両方のスタート地点を踏めるピース ---')
BS = {}
for blk in re.split(r'(?=盤 \d+×)', out('out_bothstart.txt').strip()):
    m = re.search(r'盤 (\d+)×', blk)
    if not m:
        continue
    names = re.findall(r'  (\S+) \(\dマス\) が両方のスタート地点を踏める', blk)
    cnt = re.search(r'両方を踏めるピース (\d+)個 / (\d+)個', blk)
    BS[int(m.group(1))] = (sorted(names), int(cnt.group(1)), int(cnt.group(2)))
chk('out_bothstart.txt に6つの盤', sorted(BS) == [5, 6, 7, 8, 11, 14], str(sorted(BS)))
for n in sorted(BS):
    chk('%d×%d: 数えた個数と名前の数が合う' % (n, n), len(BS[n][0]) == BS[n][1], str(BS[n]))
    chk('%d×%d: 21個のうち、と書いてある' % (n, n), BS[n][2] == 21, str(BS[n][2]))
chk('記事の「5×5はV・W・Zの3個」が出力と一致',
    re.search(r'5×5\s*：\s*V\s*・\s*W\s*・\s*Z\s*の3個', TEXT) is not None, '')
chk('出力でも5×5はV・W・Zの3個', BS[5][0] == ['V', 'W', 'Z'] and BS[5][1] == 3, str(BS[5]))
chk('本文「届くには5マス必要」が一致（踏めるのは5マスのピースだけ）',
    says('(2,2) から (4,4) まで届くには5マス必要')
    and all(re.search(r'  %s \(5マス\)' % re.escape(n), out('out_bothstart.txt')) for n in BS[5][0]),
    str(BS[5][0]))
chk('本文「6×6は3マスまで引き分け、4マスで+2」が表と一致',
    SOLVE[(6, 3)] == 0 and SOLVE[(6, 4)] == 2 and SOLVE[(7, 3)] == 0 and SOLVE[(7, 4)] == 2
    and says('6×6は3マスまでなら引き分けで、4マスのピースを足したとたん+2になります。7×7も同じ'),
    '')
chk('記事の「6×6以上は0個」が出力と一致',
    all(BS[n][1] == 0 for n in (6, 7, 8, 11, 14)),
    str({n: BS[n][1] for n in BS}))

# 読み切った手順（5×5）
pv = out('out_pv5.txt')
seq = re.findall(r'  \d+手目 (先手|後手) (\S+)', pv)
fin = re.search(r'先手 (\d+)マス / 後手 (\d+)マス\s+差 ([+-]\d+)', pv)
chk('out_pv5.txt の手順が読めた', len(seq) >= 2 and fin is not None, pv[:120])
chk('5×5の読み切りで後手が1マスも置けていない', fin and int(fin.group(2)) == 0, fin.group(0) if fin else '')
chk('5×5の手順の差が読み切りの表と一致', fin and int(fin.group(3)) == SOLVE[(5, 5)],
    fin.group(3) if fin else '')
chk('5×5の1手目が、両方のスタート地点を踏めるピース',
    seq and seq[0][0] == '先手' and re.sub(r'\(.*', '', seq[0][1]) in BS[5][0],
    str(seq[0]) if seq else '')
art_pv = re.search(r'<div class="diagram">(1手目.*?)</div>', raw, re.S)
chk('記事に手順の図がある', art_pv is not None)
if art_pv:
    lines = [l.strip() for l in html.unescape(art_pv.group(1)).split('\n') if l.strip()]
    want = ['%d手目 %s %s' % (i + 1, w, p_) for i, (w, p_) in enumerate(seq)]
    want.append('先手 %sマス / 後手 %sマス' % (fin.group(1), fin.group(2)))
    chk('記事の手順が out_pv5.txt と一行ずつ一致', lines == want,
        '記事 %s / 出力 %s' % (lines, want))

# ---------------------------------------------------------------- 5. 最初の1個
print('\n--- 最初に置くピース ---')


def fp(name):
    d = {}
    for m in re.finditer(r'\s+(\S+) (\d)マス\s+置きかた (\d+)通り\s+いちばん良い差 ([+-]\d+)', out(name)):
        d[m.group(1)] = (int(m.group(2)), int(m.group(3)), int(m.group(4)))
    return d


FP5, FP6 = fp('out_firstpiece5.txt'), fp('out_firstpiece6.txt')
chk('out_firstpiece5.txt に21個', len(FP5) == 21, str(len(FP5)))
chk('out_firstpiece6.txt に21個', len(FP6) == 21, str(len(FP6)))

for idx, (src, lbl) in enumerate([(FP5, '5×5'), (FP6, '6×6')]):
    tb = TABLES[4 + idx]
    chk('%s の最初のピース表が22行' % lbl, len(tb) == 22, str(len(tb)))
    for row in tb[1:]:
        nm = row[0]
        want = src.get(nm)
        chk('%s %s: マス数' % (lbl, nm), want is not None and num(row[1]) == want[0], row[1])
        chk('%s %s: 置きかた' % (lbl, nm), want is not None and num(row[2]) == want[1], row[2])
        chk('%s %s: いちばん良い差' % (lbl, nm), want is not None and num(row[3]) == want[2], row[3])

win5 = sorted(k for k, v in FP5.items() if v[2] > 0)
chk('5×5で勝てる3個は、両方のスタート地点を踏める3個と同じ', win5 == BS[5][0],
    '勝てる %s / 踏める %s' % (win5, BS[5][0]))
chk('5×5 で勝てるピースはW・Z・Vの3個', win5 == ['V', 'W', 'Z'], str(win5))
chk('本文「勝てるのは W・Z・V の3個だけ」が一致', says('勝てるのは W ・ Z ・ V の3個だけ') or says('勝てるのは W・Z・V の3個だけ'), '')
best5 = max(FP5.items(), key=lambda kv: kv[1][2])
chk('5×5 のいちばんは W の +14', best5[0] == 'W' and best5[1][2] == 14, str(best5))
best6 = max(FP6.items(), key=lambda kv: kv[1][2])
chk('6×6 のいちばんは X の +3', best6[0] == 'X' and best6[1][2] == 3, str(best6))
chk('本文「Xは5×5では+0」が一致', FP5['X'][2] == 0, str(FP5['X']))
chk('本文「Vは6×6では-4」が一致', says('5×5で勝てたVは-4') and FP6['V'][2] == -4, str(FP6['V']))
chk('本文「1マスは5×5で-7」が一致', FP5['1'][2] == -7, str(FP5['1']))
chk('本文「Iは5×5で-5、6×6で-5」が一致', FP5['I'][2] == -5 and FP6['I'][2] == -5,
    '%s %s' % (FP5['I'], FP6['I']))
chk('本文「1マスは6×6で-5」が一致', FP6['1'][2] == -5, str(FP6['1']))
chk('W が両方で上位2位以内',
    sorted((v[2] for v in FP5.values()), reverse=True).index(FP5['W'][2]) == 0
    and sorted((v[2] for v in FP6.values()), reverse=True).index(FP6['W'][2]) == 1,
    '5×5 %s / 6×6 %s' % (FP5['W'], FP6['W']))
chk('本文の「6×6でWは+2の2位」が一致', FP6['W'][2] == 2, str(FP6['W']))
fig2 = figs_from_article('winners')
chk('記事に「勝てる3個」の図がある', fig2 is not None and len(fig2) == 3,
    str(sorted(fig2)) if fig2 else 'なし')
if fig2:
    chk('図2に出ているのが W・Z・V', sorted(fig2) == ['V', 'W', 'Z'], str(sorted(fig2)))
    for nm in fig2:
        chk('図2の %s の形が一致' % nm, fig2[nm] == SH.get(nm),
            '記事 %s / 出力 %s' % (fig2[nm], SH.get(nm)))
fwin = re.search(r'<!-- fig:winners -->(.*?)<!-- /fig:winners -->', raw, re.S)
for nm in ('W', 'Z', 'V'):
    m = re.search(r'data-piece="%s".*?<figcaption>%s<b>([+-]\d+)</b>' % (nm, nm),
                  fwin.group(1), re.S)
    chk('図2の %s に書いた差が出力と一致' % nm, m and int(m.group(1)) == FP5[nm][2],
        (m.group(1) if m else 'なし') + ' / 出力 %+d' % FP5[nm][2])

# ---------------------------------------------------------------- 6. 真似っこ
print('\n--- 真似っこ ---')
mir = out('out_mirror.txt')
MIR = {}
blocks = re.split(r'\n\s*\n', mir.strip())
for b in blocks:
    m = re.search(r'盤 (\d+)×\d+\s+(\d)マスまでのピース', b)
    k = re.search(r'先手は (\d+)手目に真似をふりきれる', b)
    sym = re.search(r'まわした形が置きかたの一覧に無いもの (\d+)通り', b)
    if m and k:
        MIR[(int(m.group(1)), int(m.group(2)))] = int(k.group(1))
    if sym:
        chk('%s: ルールが点対称（まわして消える置きかた 0）' % m.group(0), int(sym.group(1)) == 0, sym.group(1))

tb = TABLES[6]
chk('真似っこの表が5行', len(tb) == 5, str(len(tb)))
for row in tb[1:]:
    n = num(row[0].split('×')[0])
    for i, mc in enumerate([3, 4, 5]):
        chk('真似っこ %d×%d %dマス: %s' % (n, n, mc, row[i + 1]),
            num(row[i + 1]) == MIR[(n, mc)], '出力 %d手目' % MIR[(n, mc)])
chk('どの組み合わせでも破れた', len(MIR) == 12 and all(v > 0 for v in MIR.values()), str(MIR))
chk('本文「いちばん粘れる8×8の4マスまでで7手目」が一致',
    says('8×8の4マスまででも7手目には破れます') and MIR[(8, 4)] == 7 and MIR[(8, 4)] == max(MIR.values()),
    str(MIR[(8, 4)]))
chk('本文「6×6と7×7の3マスまでは3手目で破れるのに引き分け」が一致',
    MIR[(6, 3)] == 3 and MIR[(7, 3)] == 3 and SOLVE[(6, 3)] == 0 and SOLVE[(7, 3)] == 0)

# ---------------------------------------------------------------- 7. つけたし
print('\n--- つけたし ---')
tok = out('out_token.txt')
TOK = {}
for b in re.split(r'(?=盤 \d+×)', tok.strip()):
    m = re.search(r'盤 (\d+)×\d+\s+(\d)マスまでのピース', b)
    a = re.search(r'つけたしなし\s+\S+ 差([+-]\d+)', b)
    c = re.search(r'つけたしあり\s+\S+ 差([+-]\d+)', b)
    if m and a and c:
        TOK[(int(m.group(1)), int(m.group(2)))] = (int(a.group(1)), int(c.group(1)))
chk('out_token.txt に6通り', len(TOK) == 6, str(sorted(TOK)))

tb = TABLES[7]
chk('つけたしの表が7行', len(tb) == 7, str(len(tb)))
for row in tb[1:]:
    n = num(row[0].split('×')[0])
    mc = 5 if '21個' in row[0] else num(row[0].split('・')[1])
    a, c = TOK[(n, mc)]
    chk('つけたし %d×%d %dマス: なし %s' % (n, n, mc, row[1]), num(row[1]) == a, '出力 %+d' % a)
    chk('つけたし %d×%d %dマス: あり %s' % (n, n, mc, row[2]), num(row[2]) == c, '出力 %+d' % c)
    d = 0 if row[3] == '±0' else num(row[3])
    chk('つけたし %d×%d %dマス: 変化 %s' % (n, n, mc, row[3]), d == c - a, '出力 %+d' % (c - a))
chk('つけたしなしの値が読み切りの表と一致',
    all(TOK[(n, mc)][0] == SOLVE[(n, mc)] for (n, mc) in TOK),
    str({k: (TOK[k][0], SOLVE[k]) for k in TOK if TOK[k][0] != SOLVE[k]}))
chk('本文「5×5は+14が+19」が一致', says('+14が+19') and TOK[(5, 5)] == (14, 19), str(TOK[(5, 5)]))
chk('本文「6×6は+3が+2に縮んだ」が一致', TOK[(6, 5)] == (3, 2), str(TOK[(6, 5)]))

# ---------------------------------------------------------------- 8. CPU
print('\n--- CPUの強さ ---')
bench = out('out_bench.txt')
RND, HH = {}, {}
for m in re.finditer(r'(\d+)×\d+ レベル(\d)\s+(\d+)勝(\d+)敗(?:(\d+)分)?\s+平均の差 ([-\d.]+)マス', bench):
    RND[(int(m.group(1)), int(m.group(2)))] = (int(m.group(3)), int(m.group(4)),
                                               int(m.group(5) or 0), m.group(6))
for m in re.finditer(r'(\S+) 対 (\S+)\s+(\d+)勝(\d+)敗(?:(\d+)分)?\s+平均の差 ([-\d.]+)マス', bench):
    HH[(m.group(1), m.group(2))] = (int(m.group(3)), int(m.group(4)), int(m.group(5) or 0), m.group(6))
chk('out_bench.txt にでたらめ相手が9通り', len(RND) == 9, str(sorted(RND)))
chk('out_bench.txt にCPUどうしが3通り', len(HH) == 3, str(sorted(HH)))
gm = re.search(r'1局あたり (\d+)局', bench)
chk('out_bench.txt に対戦数が書いてある', gm is not None)
chk('本文の「各24局ずつ」が一致', says('各24局ずつ') and int(gm.group(1)) == 24, gm.group(1))

LV = {'よわい': 1, 'ふつう': 2, 'つよい': 3}
tb = TABLES[8]
chk('でたらめ相手の表が4行', len(tb) == 4, str(len(tb)))
for row in tb[1:]:
    n = num(row[0].split('×')[0])
    for i, lv in enumerate([1, 2, 3]):
        w, l, d, avg = RND[(n, lv)]
        want = '%d勝%d敗%s（+%s）' % (w, l, '%d分' % d if d else '', avg)
        chk('でたらめ相手 %d×%d レベル%d: %s' % (n, n, lv, row[i + 1]),
            row[i + 1].replace(' ', '') == want.replace(' ', ''), '出力 %s' % want)

tb = TABLES[9]
chk('CPUどうしの表が4行', len(tb) == 4, str(len(tb)))
for row in tb[1:]:
    a, b = [x.strip() for x in row[0].split('対')]
    w, l, d, avg = HH[(a, b)]
    want = '%d勝%d敗%s' % (w, l, '%d分' % d if d else '')
    chk('CPUどうし %s対%s: %s' % (a, b, row[1]), row[1] == want, '出力 %s' % want)
    chk('CPUどうし %s対%s: 平均 %s' % (a, b, row[2]), row[2] == '+%sマス' % avg, '出力 +%sマス' % avg)

chk('強さの順番が「つよい＞ふつう＞よわい」になっている',
    HH[('つよい', 'ふつう')][0] > HH[('つよい', 'ふつう')][1]
    and HH[('ふつう', 'よわい')][0] > HH[('ふつう', 'よわい')][1]
    and HH[('つよい', 'よわい')][0] > HH[('つよい', 'よわい')][1])

# ---------------------------------------------------------------- 9. 照合
print('\n--- ゲーム画面との照合 ---')
xc = out('out_crosscheck.txt')
py = re.search(r'Python で照合\s+(\d+)局 のべ(\d+)手\s+ちがい (\d+)', xc)
cc = re.search(r'C の解析と照合\s+のべ(\d+)手\s+ちがい (\d+)', xc)
tkn = re.search(r'つけたしを使った手 (\d+)\s+引き分け (\d+)局', xc)
chk('out_crosscheck.txt が読めた', all([py, cc, tkn]), xc[:200])
chk('照合: ちがい0（Python）', int(py.group(3)) == 0, py.group(0))
chk('照合: ちがい0（C言語）', int(cc.group(2)) == 0, cc.group(0))
chk('記事の局数（%s局）が一致' % py.group(1), says('%s局' % py.group(1)), py.group(1))
chk('記事の手数（Python %s手）が一致' % py.group(2), says('%s手' % py.group(2)), py.group(2))
chk('記事の手数（C言語 %s手）が一致' % cc.group(1), says('%s手' % cc.group(1)), cc.group(1))
chk('記事の「つけたしを使った手 %s」が一致' % tkn.group(1), says('%s手' % tkn.group(1)), tkn.group(1))
chk('記事の「引き分け %s局」が一致' % tkn.group(2), says('%s局' % tkn.group(2)), tkn.group(2))
sp = re.search(r'スタート地点を照合した盤\s+(\d+)通り', xc)
chk('照合でスタート地点も見ている', sp is not None, xc[:200])
chk('記事の「3通りの盤」が照合の数と一致', sp and says('%s通り' % sp.group(1)), sp.group(1) if sp else '')

# ---------------------------------------------------------------- 10. 検算
print('\n--- 検算 ---')
chkout = out('out_check.txt')
n_ok = len(re.findall(r'^\[OK\]', chkout, re.M))
n_ng = len(re.findall(r'^\[NG\]', chkout, re.M))
chk('out_check.txt が全項目通っている', n_ng == 0, '%d件NG' % n_ng)
chk('記事の「17項目」が検算の数と一致', says('17項目') and n_ok == 17, '%d項目' % n_ok)
naive = re.search(r'\[8\][^\n]*\n\s*（くらべた (\d+) / ちがい (\d+)）', chkout)
chk('検算[8] がちがい0', naive and int(naive.group(2)) == 0, naive.group(0) if naive else chkout[:200])
chk('記事の「72万通り」が検算[8]の回数と一致',
    says('72万通り') and naive and int(naive.group(1)) == 720000,
    naive.group(1) if naive else '[8]が読めない')

# ---------------------------------------------------------------- 11. ゲームページ
# ゲームの紹介ページ（/games/blokus）にも数字が書いてある。記事だけ直して
# あちらが古いままにならないよう、同じ出力と突き合わせる。
print('\n--- ゲームページ（/games/blokus）の数字 ---')
gc = open(os.path.join(HERE, '..', '..', 'src', 'gameContent.ts'), encoding='utf-8').read()
i = gc.index('blokus: {')
gc = gc[i:gc.index('\n  },', i)]
gc1 = re.sub(r'\s+', ' ', gc)


def gsays(t):
    return t in gc1


chk('ゲームページ「6×6でも7×7でも先手が3マス差」が一致',
    gsays('6×6でも7×7でも先手が3マス差で勝ち')
    and SOLVE[(6, 5)] == 3 and SOLVE[(7, 5)] == 3)
chk('ゲームページ「5×5だけは14マス差」が一致',
    gsays('5×5だけは14マス差') and SOLVE[(5, 5)] == 14)
chk('ゲームページ「8×8は21個なら3手目、へらした設定でも7手目まで」が一致',
    gsays('8×8なら先手は21個全部を使えば3手目、ピースをへらした設定でも7手目まで')
    and MIR[(8, 5)] == 3 and MIR[(8, 4)] == 7 and max(MIR[(8, m)] for m in (3, 4, 5)) == 7,
    str({m: MIR[(8, m)] for m in (3, 4, 5)}))
chk('ゲームページ「3マスまでだとどの大きさでも引き分け」が一致',
    gsays('3マスまでのピースだけで遊ぶと、破れるのにどの大きさでも引き分け')
    and all(SOLVE[(n, 3)] == 0 for n in (5, 6, 7, 8)),
    str({n: SOLVE[(n, 3)] for n in (5, 6, 7, 8)}))
chk('ゲームページ「21種類、合計89マス」が一致', gsays('21種類、合計89マス') and tk == 21 and tc == 89)
chk('ゲームページのピースの内訳が一致',
    gsays('1マスが1個、2マスが1個、3マスが2個、4マスが5個、5マスが12個')
    and [got[s_][0] for s_ in (1, 2, 3, 4, 5)] == [1, 1, 2, 5, 12])
chk('ゲームページ「91通り」が一致', gsays('91通り') and to == 91)
chk('ゲームページが解析記事にリンクしている', gsays('/blog/blokus-complete-analysis.html'))
chk('ゲームページが遊べる盤を3つ挙げている', gsays('8×8・11×11・14×14'))

# ---------------------------------------------------------------- まとめ
print('\n================ OK %d件 / NG %d件 ================' % (OK, NG))
sys.exit(1 if NG else 0)
