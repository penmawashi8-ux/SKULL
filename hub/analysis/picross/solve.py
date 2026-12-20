#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""ボドゲ広場のお絵かきロジックの解析。

絵は決まった24問（5×5が9問、8×8が7問、10×10が8問）なので、
全部の問題を1問ずつ丸ごと調べられる。
絵のデータは実装 (hub/public/play/picross/index.html) の PICS をそのまま写した。

測るもの
  1. ヒントの数字から決まる答えが1つだけか（全通り数え上げ）
  2. 1行1列ずつ見るだけで解けるか（線だけの解き方）
  3. 何も塗っていない状態で、最初から確定できるマスの数
  4. ヒントの数字の内訳

使い方:
  python3 solve.py          全問を調べる
"""

import json
import os
from functools import lru_cache

PICS = {
    5: [
        ('ハート', '.#.#.|#####|#####|.###.|..#..'),
        ('ひし形', '..#..|.###.|#####|.###.|..#..'),
        ('十字', '..#..|..#..|#####|..#..|..#..'),
        ('矢印', '..#..|.###.|#.#.#|..#..|..#..'),
        ('コップ', '#####|#...#|#...#|.###.|..#..'),
        ('木', '..#..|.###.|#####|..#..|..#..'),
        ('魚', '...#.|####.|#####|####.|...#.'),
        ('かたつむり', '.###.|#...#|#.##.|#...#|.###.'),
        ('しずく', '..#..|.###.|#####|#####|.###.'),
    ],
    8: [
        ('ねこ', '#......#|##....##|########|#.#..#.#|########|#.####.#|##....##|.######.'),
        ('きのこ', '..####..|.######.|########|########|..####..|...##...|...##...|..####..'),
        ('いえ', '...##...|..####..|.######.|########|#.####.#|#.#..#.#|#.#..#.#|########'),
        ('かさ', '...#....|.#####..|#######.|########|...#....|...#....|...#.##.|....##..'),
        ('ふね', '...#....|...##...|...###..|...#....|...#....|########|.######.|..####..'),
        ('おんぷ', '....###.|....#..#|....###.|....#...|....#...|.####...|######..|.####...'),
        ('ちょうちょ', '.##..##.|########|########|...##...|...##...|########|########|.##..##.'),
    ],
    10: [
        ('ねこ', '#........#|##......##|#.#....#.#|##########|#.##..##.#|##########|#.######.#|#..####..#|##......##|.########.'),
        ('ペンギン', '...####...|..######..|.#.####.#.|.##.##.##.|.########.|.##....##.|.##....##.|.########.|..######..|..##..##..'),
        ('さかな', '..........|...##.....|..####...#|.######.##|##########|##########|.######.##|..####...#|...##.....|..........'),
        ('ちょうちょ', '.###..###.|##########|##########|###.##.###|...####...|...####...|###.##.###|##########|##########|.###..###.'),
        ('ヨット', '....#.....|....##....|....###...|....####..|....#####.|....#.....|....#.....|##########|.########.|..######..'),
        ('ロケット', '....##....|...####...|...####...|..######..|..#.##.#..|..######..|.########.|##.####.##|...####...|....##....'),
        ('コーヒー', '..........|..#.#.#...|..#.#.#...|.########.|.######.##|.######.##|.######.##|.#####.##.|..####....|.########.'),
        ('ゾウ', '..#####...|.#######..|#########.|#.#####.#.|#########.|#######.#.|#.####..#.|#.####..#.|#.####..#.|..#..#....'),
    ],
}

UNKNOWN, FILL, BLANK = 0, 1, 2


def clue_of(line):
    """1行（1列）の数字を出す。実装の clueOf と同じ。"""
    out, run = [], 0
    for v in line:
        if v:
            run += 1
        elif run:
            out.append(run)
            run = 0
    if run:
        out.append(run)
    return out if out else [0]


def parse(pat, n):
    ans = []
    for r in pat.split('|'):
        for c in r:
            ans.append(1 if c == '#' else 0)
    assert len(ans) == n * n
    rows = [ans[y * n:y * n + n] for y in range(n)]
    cols = [[ans[y * n + x] for y in range(n)] for x in range(n)]
    return ans, [clue_of(r) for r in rows], [clue_of(c) for c in cols]


@lru_cache(maxsize=None)
def placements(clue, n):
    """数字 clue を長さ n の1行に置く並べ方を全部返す（1=塗る, 0=塗らない）。"""
    clue = [c for c in clue if c]
    if not clue:
        return (tuple([0] * n),)
    out = []

    def rec(idx, pos, cur):
        if idx == len(clue):
            out.append(tuple(cur + [0] * (n - len(cur))))
            return
        need = sum(clue[idx:]) + (len(clue) - idx - 1)
        for start in range(pos, n - need + 1):
            nxt = cur + [0] * (start - len(cur)) + [1] * clue[idx]
            rec(idx + 1, start + clue[idx] + 1, nxt + ([0] if idx + 1 < len(clue) else []))

    rec(0, 0, [])
    return tuple(out)


def count_solutions(row_c, col_c, n, limit=3):
    """ヒントの数字に合う盤を全部数える。limit で打ち切る。"""
    rows = [placements(tuple(c), n) for c in row_c]
    # 列ごとの、途中までの並びが成り立つかを調べる表
    col_pl = [placements(tuple(c), n) for c in col_c]

    found = []

    def ok_prefix(grid, depth):
        """上から depth 行まで決めたとき、どの列もまだ成立しうるか。"""
        for x in range(n):
            pref = tuple(grid[y][x] for y in range(depth))
            if not any(p[:depth] == pref for p in col_pl[x]):
                return False
        return True

    def rec(y, grid):
        if len(found) >= limit:
            return
        if y == n:
            found.append([row[:] for row in grid])
            return
        for p in rows[y]:
            grid.append(list(p))
            if ok_prefix(grid, y + 1):
                rec(y + 1, grid)
            grid.pop()
            if len(found) >= limit:
                return

    rec(0, [])
    return found


def line_step(state, clue, n):
    """1行ぶん。今わかっていることに合う並べ方を全部集めて、共通部分を取る。"""
    cands = []
    for p in placements(tuple(clue), n):
        good = True
        for i in range(n):
            if state[i] == FILL and p[i] != 1:
                good = False
                break
            if state[i] == BLANK and p[i] != 0:
                good = False
                break
        if good:
            cands.append(p)
    if not cands:
        return None
    out = list(state)
    for i in range(n):
        vals = {p[i] for p in cands}
        if len(vals) == 1:
            out[i] = FILL if vals.pop() == 1 else BLANK
    return out


def line_solve(row_c, col_c, n, one_round=False):
    """1行1列ずつ見るだけで、どこまで決まるか。

    one_round=True なら、何も塗っていない状態から1周だけ回す。
    """
    st = [[UNKNOWN] * n for _ in range(n)]
    rounds = 0
    while True:
        changed = False
        for y in range(n):
            r = line_step(st[y], row_c[y], n)
            assert r is not None, '矛盾した行'
            if r != st[y]:
                st[y] = r
                changed = True
        for x in range(n):
            col = [st[y][x] for y in range(n)]
            r = line_step(col, col_c[x], n)
            assert r is not None, '矛盾した列'
            if r != col:
                for y in range(n):
                    st[y][x] = r[y]
                changed = True
        rounds += 1
        if one_round or not changed:
            break
    decided = sum(1 for y in range(n) for x in range(n) if st[y][x] != UNKNOWN)
    return st, decided, rounds


def first_move(row_c, col_c, n):
    """何も塗っていない状態で、行だけ・列だけを1回見て確定するマスの数。"""
    st = [[UNKNOWN] * n for _ in range(n)]
    for y in range(n):
        st[y] = line_step(st[y], row_c[y], n)
    cnt_row = sum(1 for y in range(n) for x in range(n) if st[y][x] != UNKNOWN)
    st2 = [[UNKNOWN] * n for _ in range(n)]
    for x in range(n):
        col = line_step([UNKNOWN] * n, col_c[x], n)
        for y in range(n):
            st2[y][x] = col[y]
    cnt_col = sum(1 for y in range(n) for x in range(n) if st2[y][x] != UNKNOWN)
    both = sum(1 for y in range(n) for x in range(n)
               if st[y][x] != UNKNOWN or st2[y][x] != UNKNOWN)
    return cnt_row, cnt_col, both


def main():
    res = {}
    multi = []
    not_line = []
    for n in (5, 8, 10):
        print('■ %d×%d（%d問）' % (n, n, len(PICS[n])))
        rows = []
        for name, pat in PICS[n]:
            ans, row_c, col_c = parse(pat, n)
            sols = count_solutions(row_c, col_c, n, limit=3)
            # 数え上げた解に、本物の答えが入っていることを確かめる
            truth = [ans[y * n:y * n + n] for y in range(n)]
            assert truth in sols, '本物の答えが数え上げに入っていない: ' + name
            st, decided, rounds = line_solve(row_c, col_c, n)
            solved = decided == n * n
            if solved:
                got = [[1 if st[y][x] == FILL else 0 for x in range(n)] for y in range(n)]
                assert got == truth, '線だけで解けたのに答えが違う: ' + name
            fr, fc, fb = first_move(row_c, col_c, n)
            filled = sum(ans)
            clue_n = sum(len(c) for c in row_c if c != [0]) + sum(len(c) for c in col_c if c != [0])
            rows.append({
                'name': name, 'solutions': len(sols), 'line_solvable': solved,
                'decided': decided, 'rounds': rounds,
                'first_row': fr, 'first_col': fc, 'first_both': fb,
                'filled': filled, 'clues': clue_n,
            })
            mark = '○' if solved else '×'
            uniq = '1つ' if len(sols) == 1 else ('%d以上' % len(sols))
            print('  %-6s 答え %-5s 線だけで %s（%d/%dマス・%d周）  1手目 行%d/列%d/合わせて%d  塗るマス%d'
                  % (name, uniq, mark, decided, n * n, rounds, fr, fc, fb, filled))
            if len(sols) != 1:
                multi.append((n, name, len(sols)))
            if not solved:
                not_line.append((n, name, decided))
        res[str(n)] = rows
        print()

    tot = sum(len(PICS[n]) for n in PICS)
    print('── まとめ ──')
    print('全 %d問' % tot)
    print('答えが1つだけ: %d問 / 2つ以上: %d問' % (tot - len(multi), len(multi)))
    for n, name, c in multi:
        print('  %d×%d %s: %d通り以上' % (n, n, name, c))
    print('線だけで解ける: %d問 / 止まる: %d問' % (tot - len(not_line), len(not_line)))
    for n, name, d in not_line:
        print('  %d×%d %s: %d/%dマスまで（のこり%dマスは行と列を見るだけでは決まらない）'
              % (n, n, name, d, n * n, n * n - d))
        pat = dict(PICS[n])[name]
        ans, row_c, col_c = parse(pat, n)
        st, _, _ = line_solve(row_c, col_c, n)
        left = [(y, x) for y in range(n) for x in range(n) if st[y][x] == UNKNOWN]
        print('    決まらないマス（行,列）:',
              ', '.join('(%d,%d)' % (y + 1, x + 1) for (y, x) in left))
        # 1マスだけ仮に決めれば、あとは行と列を見るだけで解けるか
        rescued = 0
        for (y, x) in left:
            for v in (FILL, BLANK):
                st2 = [row[:] for row in st]
                st2[y][x] = v
                ok = True
                while True:
                    changed = False
                    for yy in range(n):
                        r = line_step(st2[yy], row_c[yy], n)
                        if r is None:
                            ok = False
                            break
                        if r != st2[yy]:
                            st2[yy] = r
                            changed = True
                    if not ok:
                        break
                    for xx in range(n):
                        col = [st2[yy][xx] for yy in range(n)]
                        r = line_step(col, col_c[xx], n)
                        if r is None:
                            ok = False
                            break
                        if r != col:
                            for yy in range(n):
                                st2[yy][xx] = r[yy]
                            changed = True
                    if not ok or not changed:
                        break
                dec = ok and all(st2[yy][xx] != UNKNOWN for yy in range(n) for xx in range(n))
                if dec or not ok:
                    rescued += 1
        print('    1マスだけ仮に決めて行と列を見ると片がつく組み合わせ: %d / %d'
              % (rescued, 2 * len(left)))

    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'results.json')
    with open(out, 'w') as f:
        json.dump(res, f, ensure_ascii=False, indent=1)
    print('->', out)


if __name__ == '__main__':
    main()
