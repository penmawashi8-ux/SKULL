#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""記事に書いた数字を、プログラムの出力と機械的に突き合わせる。

記事（hub/public/blog/hex-complete-analysis.html）に出てくる数字は
ぜんぶ、このディレクトリの out_*.txt から取ったものでなければならない。
人が目で確かめると必ず見落とすので、ここで1つずつ照合する。

    python3 -I audit.py

出力は「OK n件 / NG m件」。NG が 0 でなければ記事を直すこと。
"""
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ART = os.path.join(HERE, '..', '..', 'public', 'blog', 'hex-complete-analysis.html')

ok = 0
ng = 0


def read(name):
    with open(os.path.join(HERE, name), encoding='utf-8') as f:
        return f.read()


def check(label, cond, detail=''):
    global ok, ng
    if cond:
        ok += 1
    else:
        ng += 1
        print('NG  %s  %s' % (label, detail))


def num(s):
    """「1,234」「24局」「1,408手」などから数字だけ取り出す"""
    t = re.sub(r'[^0-9]', '', str(s))
    return int(t) if t else -1


ART_HTML = open(ART, encoding='utf-8').read()


def in_article(text, label=None):
    """記事にその文字列がそのまま出てくるか"""
    check(label or text, text in ART_HTML, '記事に見つからない: %r' % text)


def row_cells(table_html, first_cell):
    """表の1行を取り出して、セルの中身（タグを除く）のリストにする"""
    for tr in re.findall(r'<tr>(.*?)</tr>', table_html, re.S):
        cells = [re.sub(r'<[^>]+>', '', c).strip()
                 for c in re.findall(r'<t[dh][^>]*>(.*?)</t[dh]>', tr, re.S)]
        if cells and cells[0] == first_cell:
            return cells
    return None


# ───────────────────────────────────────────────────────────
# 1. 盤を数える（out_board.txt）
# ───────────────────────────────────────────────────────────
board = read('out_board.txt')
blocks = re.split(r'(?=盤 \d+×\d+  マス)', board)
for blk in blocks:
    m = re.match(r'盤 (\d+)×\1  マス (\d+)', blk)
    if not m:
        continue
    n, cells = m.group(1), num(m.group(2))
    pairs = num(re.search(r'となりどうしの組 (\d+)', blk).group(1))
    deg = {int(d): num(c) for d, c in re.findall(r'となりが(\d)個のマス (\d+)', blk)}
    row = row_cells(ART_HTML, '%s×%s' % (n, n))
    check('盤%s×%s が記事の表にある' % (n, n), row is not None)
    if not row:
        continue
    check('盤%s マス' % n, num(row[1]) == cells, '記事 %s / 計算 %d' % (row[1], cells))
    check('盤%s となりの組' % n, num(row[2]) == pairs, '記事 %s / 計算 %d' % (row[2], pairs))
    for k, d in enumerate((2, 3, 4, 6)):
        check('盤%s となり%d個' % (n, d), num(row[3 + k]) == deg.get(d, 0),
              '記事 %s / 計算 %d' % (row[3 + k], deg.get(d, 0)))

# ───────────────────────────────────────────────────────────
# 2. 読み切り（out_solve_small.txt）
# ───────────────────────────────────────────────────────────
solve = read('out_solve_small.txt')
got = re.findall(r'盤 (\d+)×\1\n結果 (\S+)\n調べた局面 (\d+)', solve)
check('solve の出力が5つある', len(got) == 5, '%d個' % len(got))
solved = {}
for n, verdict, nodes in got:
    solved[int(n)] = (verdict, num(nodes))
    check('%s×%s は先手の勝ち' % (n, n), verdict == '先手の勝ち', verdict)
    row = row_cells(ART_HTML, '%s×%s' % (n, n))
    # 盤の表と読み切りの表で行の見出しがぶつかるので、局面数のほうで探す
    want = '{:,}'.format(num(nodes))
    check('%s×%s の局面数 %s が記事にある' % (n, n, want),
          want in ART_HTML or str(num(nodes)) in ART_HTML)
check('5×5 は 2,410,029 局面', solved.get(5, ('', 0))[1] == 2410029, str(solved.get(5)))

# ───────────────────────────────────────────────────────────
# 3. 最初の1手（out_first_small.txt / out_first5.txt）
# ───────────────────────────────────────────────────────────
first_txt = read('out_first_small.txt') + read('out_first5.txt')
firsts = {}
for blk in re.split(r'(?=盤 \d+×\d+  最初の1手)', first_txt):
    m = re.match(r'盤 (\d+)×\1  最初の1手', blk)
    if not m:
        continue
    n = int(m.group(1))
    tail = re.search(r'勝てる手 (\d+) / 引き分けの手 (\d+) / 負ける手 (\d+)  のべ局面 (\d+)', blk)
    wins = [c for c, v in re.findall(r'^(\S+)\s+(\S+)\s+局面', blk, re.M) if v == '先手の勝ち']
    firsts[n] = {'win': num(tail.group(1)), 'draw': num(tail.group(2)),
                 'lose': num(tail.group(3)), 'total': num(tail.group(4)), 'cells': wins}
def table_row(n, pred):
    """見出しが n×n で、条件に合う行をセルのリストで返す"""
    for tr in re.findall(r'<tr>(.*?)</tr>', ART_HTML, re.S):
        cells = [re.sub(r'<[^>]+>', '', c).strip()
                 for c in re.findall(r'<td[^>]*>(.*?)</td>', tr, re.S)]
        if cells and cells[0] == '%d×%d' % (n, n) and pred(cells):
            return cells
    return None


for n, exp_total in ((3, 9), (4, 16), (5, 25)):
    f = firsts[n]
    check('%d×%d 初手の合計' % (n, n), f['win'] + f['draw'] + f['lose'] == exp_total,
          str(f))
    # 「勝てる初手 / 負ける初手 / のべ局面」の表の行そのものを見る。
    # 文字列があるかどうかだけだと、スワップの表に同じ数字があって素通りする。
    row = table_row(n, lambda c: len(c) == 4 and '/' in c[1] and ',' in c[3] or
                                 (len(c) == 4 and '/' in c[1] and c[3].isdigit()))
    check('%d×%d 初手の表の行がある' % (n, n), row is not None)
    if row:
        check('%d×%d 勝てる初手' % (n, n), row[1] == '%d / %d' % (f['win'], exp_total),
              '記事 %s / 計算 %d / %d' % (row[1], f['win'], exp_total))
        check('%d×%d 負ける初手' % (n, n), num(row[2]) == f['lose'],
              '記事 %s / 計算 %d' % (row[2], f['lose']))
        check('%d×%d のべ局面' % (n, n), num(row[3]) == f['total'],
              '記事 %s / 計算 %d' % (row[3], f['total']))
check('4×4 の勝てる初手は4つ', firsts[4]['win'] == 4, str(firsts[4]['win']))
check('4×4 の勝てる初手は短い対角線', sorted(firsts[4]['cells']) == ['a4', 'b3', 'c2', 'd1'],
      str(sorted(firsts[4]['cells'])))
in_article('<b>d1・c2・b3・a4</b>', '記事に 4×4 の勝ち初手が並んでいる')
# 本文が名ざしで挙げている「負ける初手」が、計算と合っているか
lose5 = sorted(set('%s%d' % (chr(ord('a') + c), r + 1)
                   for r in range(5) for c in range(5)) - set(firsts[5]['cells']))
named = re.findall(r'[a-e][1-5]', re.search(r'負ける12マスは、(.*?)。つまり', ART_HTML).group(1))
check('記事が名ざしする負ける初手が計算と一致', sorted(named) == lose5,
      '記事 %s / 計算 %s' % (sorted(named), lose5))
check('5×5 の勝てる初手は13', firsts[5]['win'] == 13, str(firsts[5]['win']))

# 記事の 4×4 / 5×5 の図が、計算した勝ち初手とぴったり合っているか
def map_from_article(title, n):
    m = re.search(re.escape(title) + r'(.*?)</div>', ART_HTML, re.S)
    if not m:
        return None
    rows = [l.strip() for l in m.group(1).splitlines() if l.strip()]
    rows = [r for r in rows if '○' in r or '・' in r]
    if len(rows) != n:
        return None
    cells = []
    for r, line in enumerate(rows):
        marks = re.findall(r'(?:<b>○</b>|○|・)', line)
        if len(marks) != n:
            return None
        for c, mk in enumerate(marks):
            if '○' in mk:
                cells.append('%s%d' % (chr(ord('a') + c), r + 1))
    return cells

for n, title in ((4, '4×4（○ が勝てる初手、・ が負ける初手）'),
                 (5, '5×5（○ が勝てる初手、・ が負ける初手）')):
    got_cells = map_from_article(title, n)
    check('記事の%d×%dの図が読める' % (n, n), got_cells is not None)
    if got_cells is not None:
        check('記事の%d×%dの図が計算と一致' % (n, n),
              sorted(got_cells) == sorted(firsts[n]['cells']),
              '図 %s / 計算 %s' % (sorted(got_cells), sorted(firsts[n]['cells'])))

# ───────────────────────────────────────────────────────────
# 4. スワップ（out_swap_small.txt / out_swap5.txt）
# ───────────────────────────────────────────────────────────
swap_txt = read('out_swap_small.txt') + read('out_swap5.txt')
swaps = {}
for blk in re.split(r'(?=盤 \d+×\d+  スワップあり)', swap_txt):
    m = re.match(r'盤 (\d+)×\1  スワップあり', blk)
    if not m:
        continue
    n = int(m.group(1))
    t = re.search(r'スワップありで先手が勝てる初手 (\d+) / (\d+)（引き分け (\d+)）'
                  r'  後手がスワップを選ぶ初手 (\d+)', blk)
    swaps[n] = (num(t.group(1)), num(t.group(2)), num(t.group(3)), num(t.group(4)))
for n in (3, 4, 5):
    win, tot, draw, swapped = swaps[n]
    check('%d×%d スワップありで先手の勝ちは0' % (n, n), win == 0, str(win))
    check('%d×%d のスワップ行が記事にある' % (n, n), '0 / %d' % tot in ART_HTML)
    check('%d×%d スワップを選ぶ数＝勝てる初手の数' % (n, n), swapped == firsts[n]['win'],
          '%d vs %d' % (swapped, firsts[n]['win']))
    row = None
    for tr in re.findall(r'<tr>(.*?)</tr>', ART_HTML, re.S):
        cells = [re.sub(r'<[^>]+>', '', c).strip()
                 for c in re.findall(r'<td[^>]*>(.*?)</td>', tr, re.S)]
        if len(cells) == 4 and cells[0] == '%d×%d' % (n, n) and cells[2].startswith('0 /'):
            row = cells
    check('%d×%d のスワップ表の行がある' % (n, n), row is not None)
    if row:
        check('%d×%d スワップを選ぶ初手' % (n, n), num(row[3]) == swapped,
              '記事 %s / 計算 %d' % (row[3], swapped))

# ───────────────────────────────────────────────────────────
# 5. 何手で決まるか（out_short_small.txt）
# ───────────────────────────────────────────────────────────
short_txt = read('out_short_small.txt')
for blk in re.split(r'(?=盤 \d+×\d+\n空の盤)', short_txt):
    m = re.match(r'盤 (\d+)×\1\n空の盤', blk)
    if not m:
        continue
    n = int(m.group(1))
    seq = re.search(r'手順: (.+)', blk).group(1).strip()
    fin = re.search(r'(\d+)手目で決まった', blk)
    check('%d×%d の決着手数が記事にある' % (n, n), '%s手目' % fin.group(1) in ART_HTML,
          fin.group(1))
    check('%d×%d の手順が記事にある' % (n, n), seq in ART_HTML, seq)

# deep の「決まる手」と short の手数が合っているか
deep_txt = read('out_deep_small.txt')
deep = dict((int(n), num(k)) for n, k in
            re.findall(r'盤 (\d+)×\d+\n結果 \S+  評価値 \d+\n決まる手 (\d+)手目', deep_txt))
for n, k in deep.items():
    m = re.search(r'盤 %d×%d\n空の盤.*?(\d+)手目で決まった' % (n, n), short_txt, re.S)
    if m:
        check('%d×%d deep と short の手数が一致' % (n, n), num(m.group(1)) == k,
              'short %s / deep %d' % (m.group(1), k))

# ───────────────────────────────────────────────────────────
# 6. かべ（out_walls_small.txt）
# ───────────────────────────────────────────────────────────
walls_txt = read('out_walls_small.txt')
for blk in re.split(r'(?=盤 \d+×\d+  かべの位置を総当たり)', walls_txt):
    m = re.match(r'盤 (\d+)×\1  かべの位置を総当たり', blk)
    if not m:
        continue
    n = int(m.group(1))
    res = re.findall(r'かべ \S+\s+(\S+)\s+局面', blk)
    win = res.count('先手の勝ち')
    draw = res.count('引き分け')
    lose = res.count('後手の勝ち')
    check('%d×%d かべの総数' % (n, n), win + draw + lose == n * n,
          '%d+%d+%d' % (win, draw, lose))
    check('%d×%d かべで後手の勝ちは0' % (n, n), lose == 0, str(lose))
    row = row_cells(ART_HTML, '%d×%d（かべ%d通り）' % (n, n, n * n))
    check('%d×%d のかべ表の行がある' % (n, n), row is not None)
    if row:
        check('%d×%d かべ 先手の勝ち' % (n, n), num(row[1]) == win,
              '記事 %s / 計算 %d' % (row[1], win))
        check('%d×%d かべ 引き分け' % (n, n), num(row[2]) == draw,
              '記事 %s / 計算 %d' % (row[2], draw))
        check('%d×%d かべ 後手の勝ち' % (n, n), num(row[3]) == lose,
              '記事 %s / 計算 %d' % (row[3], lose))

# ───────────────────────────────────────────────────────────
# 7. 枝刈りの効き目（out_tune5.txt）
# ───────────────────────────────────────────────────────────
tune = read('out_tune5.txt')
NAME = {'ぜんぶ入り': 'ぜんぶ入り',
        '仮想連結なし': 'ブリッジを使わない',
        '並べ替えなし': '手を並べ替えない',
        '置換表なし': '置換表を使わない',
        '仮想連結も並べ替えもなし': 'ブリッジも並べ替えも無し',
        'どれも無し': 'どれも無し'}
for line in tune.splitlines():
    m = re.match(r'(\S+)\s+(\d+)局面\s+([\d.]+)秒\s+(.*)', line)
    if not m:
        continue
    key, nodes, sec, verdict = m.group(1), num(m.group(2)), m.group(3), m.group(4).strip()
    label = NAME.get(key)
    check('tune の項目名 %s を知っている' % key, label is not None, key)
    if not label:
        continue
    row = row_cells(ART_HTML, label)
    check('記事に tune の行「%s」がある' % label, row is not None)
    if not row:
        continue
    check('%s の時間' % label, row[2] == sec + '秒', '記事 %s / 計算 %s秒' % (row[2], sec))
    if verdict == '上限で打ち切り':
        check('%s は打ち切り表記' % label, '打ち切り' in row[1], row[1])
    else:
        check('%s の局面数' % label, num(row[1]) == nodes,
              '記事 %s / 計算 %d' % (row[1], nodes))
        check('%s の答えが先手の勝ち' % label, verdict == '先手の勝ち', verdict)

# ───────────────────────────────────────────────────────────
# 8. 検算（out_check.txt）
# ───────────────────────────────────────────────────────────
chk = read('out_check.txt')
lines = [l for l in chk.splitlines() if l.startswith('[OK]') or l.startswith('[NG]')]
check('検算が16項目', len(lines) == 16, '%d項目' % len(lines))
check('検算が全部 OK', all(l.startswith('[OK]') for l in lines),
      '\n'.join(l for l in lines if not l.startswith('[OK]')))
check('記事が検算16項目と書いている', '16項目' in ART_HTML or '[16]' in ART_HTML)
m = re.search(r'4辺 (\d+)局面', chk)
check('素朴な読みの局面数が記事にある',
      m is not None and '9億7472万3638' in ART_HTML and num(m.group(1)) == 974723638,
      m.group(1) if m else 'なし')
m = re.search(r'\[4\].*?(\d+)局面', chk)
check('埋まった盤 14万局面', m is not None and num(m.group(1)) == 140000,
      m.group(1) if m else 'なし')
m = re.search(r'\[3\].*?(\d+)局面', chk)
check('勝ち判定の照合 12万局面', m is not None and num(m.group(1)) == 120000,
      m.group(1) if m else 'なし')
m = re.search(r'\[6\].*?(\d+)局面', chk)
check('180度回転 8万局面', m is not None and num(m.group(1)) == 80000,
      m.group(1) if m else 'なし')

# ───────────────────────────────────────────────────────────
# 9. ゲーム画面との照合（out_crosscheck.txt）
# ───────────────────────────────────────────────────────────
cc = read('out_crosscheck.txt')
m = re.search(r'Python で照合\s+(\d+)局 のべ(\d+)手\s+ちがい (\d+)', cc)
check('Python 照合の行がある', m is not None)
if m:
    check('Python 照合にちがいが無い', num(m.group(3)) == 0, m.group(3))
    row = row_cells(ART_HTML, 'Python で書き直したルールと')
    check('記事に Python 照合の行がある', row is not None)
    if row:
        check('Python 照合 局数', num(row[1]) == num(m.group(1)),
              '記事 %s / 実測 %s' % (row[1], m.group(1)))
        check('Python 照合 手数', num(row[2]) == num(m.group(2)),
              '記事 %s / 実測 %s' % (row[2], m.group(2)))
m = re.search(r'C の解析と照合\s+(\d+)局 のべ(\d+)手\s+ちがい (\d+)', cc)
check('C 照合の行がある', m is not None)
if m:
    check('C 照合にちがいが無い', num(m.group(3)) == 0, m.group(3))
    row = row_cells(ART_HTML, '記事の解析プログラムと（8辺までの16局）')
    check('記事に C 照合の行がある', row is not None)
    if row:
        check('C 照合 手数', num(row[2]) == num(m.group(2)),
              '記事 %s / 実測 %s' % (row[2], m.group(2)))
m = re.search(r'かべあり (\d+)局 / 引き分け (\d+)局', cc)
check('かべありの局数が取れる', m is not None)
if m:
    check('記事のかべあり局数', 'かべありは%d局' % num(m.group(1)) in ART_HTML, m.group(1))
    check('記事の引き分け局数', 'そのうち%d局' % num(m.group(2)) in ART_HTML, m.group(2))

# ───────────────────────────────────────────────────────────
# 10. CPU の強さ（out_bench_match.txt / out_bench_agree.txt）
# ───────────────────────────────────────────────────────────
match = read('out_bench_match.txt')
SIZE = {'s': '5×5', 'm': '7×7'}
LV = {'1': 'よわい', '2': 'ふつう', '3': 'つよい'}
by_size = {}
for size, lv, w, l in re.findall(r'でたらめ相手 (\S+) レベル(\d)\s+(\d+)勝(\d+)敗', match):
    if size not in SIZE:
        continue
    by_size.setdefault(SIZE[size], {})[lv] = '%s勝%s敗' % (w, l)
for sz, d in by_size.items():
    found = False
    for tr in re.findall(r'<tr>(.*?)</tr>', ART_HTML, re.S):
        cells = [re.sub(r'<[^>]+>', '', c).strip()
                 for c in re.findall(r'<td[^>]*>(.*?)</td>', tr, re.S)]
        if len(cells) == 5 and cells[1] == sz and 'でたらめ' in cells[0]:
            found = True
            for k, lv in enumerate('123'):
                check('でたらめ相手 %s レベル%s' % (sz, lv), cells[2 + k] == d[lv],
                      '記事 %s / 実測 %s' % (cells[2 + k], d[lv]))
    check('記事にでたらめ相手 %s の行がある' % sz, found)
for a, c, w, l in re.findall(r'レベル(\d)対(\d)（7×7）\s+(\d+)勝(\d+)敗', match):
    label = '%s 対 %s' % (LV[a], LV[c])
    row = row_cells(ART_HTML, label)
    check('記事に「%s」の行がある' % label, row is not None)
    if row:
        check('%s の結果' % label, row[1] == '%s勝%s敗' % (w, l),
              '記事 %s / 実測 %s勝%s敗' % (row[1], w, l))

agree = read('out_bench_agree.txt')
used = num(re.search(r'使った局面 (\d+)', agree).group(1))
check('記事に使った局面数がある', '%d局面' % used in ART_HTML, str(used))
for lv, hit, tot, pct in re.findall(r'レベル(\d)\s+(\d+)/(\d+)\s+([\d.]+)%', agree):
    want = '%s/%s（%s%%）' % (hit, tot, pct)
    check('記事に一致率 %s %s がある' % (LV[lv], want), want in ART_HTML, want)
    check('一致率のバーの幅 %s' % LV[lv], 'width:%s%%' % pct in ART_HTML, pct)

# ───────────────────────────────────────────────────────────
# 11. 読み切れていないものを、読み切ったように書いていないか
# ───────────────────────────────────────────────────────────
for bad in ('6×6は先手の勝ち', '6×6は後手の勝ち', '7×7は先手の勝ち', '11×11は先手の勝ち'):
    check('「%s」と書いていない' % bad, bad not in ART_HTML)
in_article('読み切れていません', '6×6を読み切れていないと書いてある')
check('6×6 は未完のまま', '読み切れていない' in read('out_solve6.txt')
      and '先手の勝ち' not in read('out_solve6.txt'),
      '読み切れているなら記事を書き直すこと')
# 打ち切ったところまでの局面数が、記事の数字と合っているか
def jp(n):
    oku, rest = divmod(n, 100000000)
    man, small = divmod(rest, 10000)
    out = ''
    if oku: out += '%d億' % oku
    if man: out += '%d万' % man
    if small or not out: out += '%d' % small
    return out
for f, label in (('out_solve6.txt', '6×6'), ('out_solve5_wall12.txt', '5×5かべ')):
    txt = read(f)
    check('%s は未完と書いてある' % label, '読み切れていない' in txt)
    m = re.search(r'(\d+)局面', txt)
    check('%s の進み具合が読める' % label, m is not None)
    if m:
        want = jp(num(m.group(1))) + '局面'
        check('%s の局面数が記事にある（%s）' % (label, want), want in ART_HTML, want)

print()
print('OK %d件 / NG %d件' % (ok, ng))
sys.exit(1 if ng else 0)
