#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""ゲーム画面の記録を、ここで別に書いたルールと突き合わせる。

crosscheck.cjs が出した JSON を読み、1手ずつ
  ・その手が本当に置けるか
  ・置ける手の数が一致するか（C の解析プログラムとも）
  ・盤と点が合っているか
を確かめる。ちがいが1つでもあれば失敗。

    node browser/crosscheck.cjs > /tmp/blk-log.json
    python3 -I browser/compare.py /tmp/blk-log.json
"""
import json
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
BLOKUS = os.environ.get('BLOKUS_BIN') or os.path.join(HERE, '..', 'blokus')


def start_index(n):
    k = 4 if n >= 13 else (3 if n >= 10 else 1)
    return [k * n + k, (n - 1 - k) * n + (n - 1 - k)]


def can_place(B, n, who, shape, dr, dc, first, start, use_token):
    """ブラウザ側とは別に、ここでゼロから書いたルール判定。"""
    touch = False
    for r0, c0 in shape:
        r, c = r0 + dr, c0 + dc
        if not (0 <= r < n and 0 <= c < n):
            return False
        if B[r * n + c] != -1:
            return False
    if first:
        return any((r0 + dr) * n + (c0 + dc) == start for r0, c0 in shape)
    for r0, c0 in shape:
        r, c = r0 + dr, c0 + dc
        side = False
        for ar, ac in ((r - 1, c), (r + 1, c), (r, c - 1), (r, c + 1)):
            if 0 <= ar < n and 0 <= ac < n and B[ar * n + ac] == who:
                side = True
        if side:
            if not use_token:
                return False
            touch = True
        for ar, ac in ((r - 1, c - 1), (r - 1, c + 1), (r + 1, c - 1), (r + 1, c + 1)):
            if 0 <= ar < n and 0 <= ac < n and B[ar * n + ac] == who:
                touch = True
    return touch


def main():
    path = sys.argv[1] if len(sys.argv) > 1 else '/tmp/blk-log.json'
    data = json.load(open(path, encoding='utf-8'))
    games = data['games']
    if data.get('errs'):
        print('ブラウザでエラーが出ている:', data['errs'][:3])
        return 1

    diff_py = 0
    diff_c = 0
    plies = 0
    c_plies = 0
    draws = 0
    tok_used = 0
    have_c = os.path.exists(BLOKUS)
    c_start_checks = 0

    # スタート地点は、ブラウザ・ここ・C の3つが一致していなければならない。
    # 盤が大きいと C の読み切りは動かないが、スタート地点だけは全部の大きさで聞ける。
    c_starts = {}
    if have_c:
        for n in sorted({g['n'] for g in games}):
            o = subprocess.run([BLOKUS, 'startpos', str(n)],
                               capture_output=True, text=True).stdout.split()
            if len(o) == 3:
                c_starts[n] = [int(o[1]), int(o[2])]
                c_start_checks += 1

    for g in games:
        n = g['n']
        start = start_index(n)
        if start != g['start']:
            print('スタート地点が食いちがう（ここ と ブラウザ）', n, start, g['start'])
            diff_py += 1
        if n in c_starts and c_starts[n] != g['start']:
            print('スタート地点が食いちがう（C と ブラウザ）', n, c_starts[n], g['start'])
            diff_c += 1
        B = [-1] * (n * n)
        score = [0, 0]
        first = [True, True]
        maxcell = 4 if g['small'] else 5
        for ply in g['plies']:
            plies += 1
            # 盤が一致しているか
            if B != ply['board'] or score != ply['score'] or \
               [bool(x) for x in ply['first']] != first:
                print('盤がずれた', n, g['size'], plies)
                diff_py += 1
                B = ply['board'][:]
                score = ply['score'][:]
                first = [bool(x) for x in ply['first']]
            who = ply['who']
            # ブラウザが出した手が、ここのルールでも置けるか
            for m in ply['moves']:
                sh = [tuple(a) for a in m['sh']]
                ok = can_place(B, n, who, sh, m['dr'], m['dc'], first[who], start[who], bool(m['tok']))
                if not ok:
                    diff_py += 1
            # 手の数を、C の解析プログラムとも突き合わせる
            if have_c and n <= 8:
                bs = ''.join('.' if v == -1 else str(v) for v in B)
                rem0 = sum(1 << i for i in ply['rem'][0])
                rem1 = sum(1 << i for i in ply['rem'][1])
                out = subprocess.run(
                    [BLOKUS, 'legalcount', str(n), str(maxcell),
                     '1' if (g['token'] and ply['token'][who]) else '0', str(who),
                     '1' if first[who] else '0', str(rem0), str(rem1), bs],
                    capture_output=True, text=True)
                try:
                    cn = int(out.stdout.strip().splitlines()[-1])
                except Exception:
                    cn = -1
                c_plies += 1
                if cn != ply['nmoves']:
                    print('手の数がちがう', n, g['size'], 'C', cn, 'ブラウザ', ply['nmoves'])
                    diff_c += 1
            pl = ply.get('played')
            if pl is None:
                continue
            sh = [tuple(a) for a in pl['sh']]
            if not can_place(B, n, who, sh, pl['dr'], pl['dc'], first[who], start[who], bool(pl['tok'])):
                print('打った手が置けない', n, g['size'], plies)
                diff_py += 1
            if pl['tok']:
                tok_used += 1
            for r0, c0 in sh:
                B[(r0 + pl['dr']) * n + (c0 + pl['dc'])] = who
            score[who] += len(sh)
            first[who] = False
        if B != g['final']['board'] or score != g['final']['score']:
            print('終わりの盤がちがう', n, g['size'])
            diff_py += 1
        if score[0] == score[1]:
            draws += 1

    print('Python で照合  %d局 のべ%d手  ちがい %d' % (len(games), plies, diff_py))
    if have_c:
        print('C の解析と照合  のべ%d手  ちがい %d' % (c_plies, diff_c))
        print('スタート地点を照合した盤  %d通り' % c_start_checks)
    else:
        print('C の解析プログラムが無いので、そちらは照合していない')
    print('つけたしを使った手 %d  引き分け %d局' % (tok_used, draws))
    return 1 if (diff_py or diff_c) else 0


if __name__ == '__main__':
    sys.exit(main())
