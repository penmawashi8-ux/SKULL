#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""記事に載せるピースの図を out_pieces.txt から作る。

    python3 -I make-figs.py

形を手で書くと必ずどこかで写しまちがえるので、プログラムの出力から
そのまま SVG を組み立てて、記事の <!-- fig:pieces --> の中身を差し替える。
audit.py は、できあがった SVG を読み返してプログラムの出力と突き合わせる。
"""
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ART = os.path.join(HERE, '..', '..', 'public', 'blog', 'blokus-complete-analysis.html')

U = 12          # 1マスの大きさ(px)
GAP = 1


def load_shapes(path):
    """out_pieces.txt から {名前: [行, ...]} を読む。"""
    res, cur = {}, None
    for ln in open(path, encoding='utf-8'):
        m = re.match(r'\s{2}(\S+)\s+(\d)マス\s+向き', ln)
        if m:
            cur = m.group(1)
            res[cur] = []
            continue
        if cur and re.match(r'^\s{4}[■・]+\s*$', ln):
            res[cur].append(ln.strip())
        elif cur and ln.strip():
            cur = None
    return res


def svg(name, rows, note=''):
    h, w = len(rows), max(len(r) for r in rows)
    W, H = w * U + (w - 1) * GAP, h * U + (h - 1) * GAP
    out = ['<figure class="pc">',
           '<svg viewBox="0 0 %d %d" width="%d" height="%d" role="img" aria-label="ピース%s" '
           'data-piece="%s" data-rows="%d" data-cols="%d">' % (W, H, W, H, name, name, h, w)]
    for r, line in enumerate(rows):
        for c, ch in enumerate(line):
            if ch == '■':
                out.append('<rect x="%d" y="%d" width="%d" height="%d" rx="2" />'
                           % (c * (U + GAP), r * (U + GAP), U, U))
    out.append('</svg>')
    out.append('<figcaption>%s%s</figcaption>' % (name, note))
    out.append('</figure>')
    return ''.join(out)


def main():
    SH = load_shapes(os.path.join(HERE, 'out_pieces.txt'))
    if len(SH) != 21:
        print('out_pieces.txt から21個読めなかった（%d個）' % len(SH))
        return 1

    # 図1: 5マスのピース12個
    names5 = ['I', 'L', 'Y', 'P', 'U', 'V', 'T', 'N', 'F', 'W', 'Z', 'X']
    fig1 = '<div class="pcrow">' + ''.join(svg(n, SH[n]) for n in names5) + '</div>'

    # 図2: 5×5で勝てる3個。値は out_firstpiece5.txt から取る。
    fp = {}
    for m in re.finditer(r'\s+(\S+) \dマス\s+置きかた \d+通り\s+いちばん良い差 ([+-]\d+)',
                         open(os.path.join(HERE, 'out_firstpiece5.txt'), encoding='utf-8').read()):
        fp[m.group(1)] = int(m.group(2))
    win = sorted((k for k, v in fp.items() if v > 0), key=lambda k: -fp[k])
    if not win:
        print('out_firstpiece5.txt に勝てるピースが無い')
        return 1
    fig2 = '<div class="pcrow pcbig">' + ''.join(
        svg(n, SH[n], '<b>%+d</b>' % fp[n]) for n in win) + '</div>'

    raw = open(ART, encoding='utf-8').read()
    for tag, body in (('pieces', fig1), ('winners', fig2)):
        pat = re.compile(r'(<!-- fig:%s -->).*?(<!-- /fig:%s -->)' % (tag, tag), re.S)
        if not pat.search(raw):
            print('記事に <!-- fig:%s --> が無い' % tag)
            return 1
        raw = pat.sub(lambda m: m.group(1) + body + m.group(2), raw)
    open(ART, 'w', encoding='utf-8').write(raw)
    print('図を入れ直した: 5マス%d個 / 勝てるピース%s' % (len(names5), ''.join(win)))
    return 0


if __name__ == '__main__':
    sys.exit(main())
