"""ゲームごとのOG画像（public/og/*.png）を書き出す。

実行: node scripts/dump-og-data.mjs && python3 scripts/make-og.py
      → npm run og:build

これまで全76ページが同じ og-image.png を使っていた。TwitterやLINEに
URLを貼ると、どのゲームを貼っても同じ絵が出る。何のリンクか分からないので
クリックされにくいし、並べて貼ったときに見分けもつかない。
ゲームごとに1枚ずつ作る。

Vercel のビルドには Python も日本語フォントも無いので、ここで作った
PNGを public/og/ に置いて一緒にコミットする（アイコンの make-icons.py と同じやり方）。

見た目の決まりごとはサイトの他の部分と同じ:
  地は紙の色＋水玉、札は白、輪郭は太いこげ茶、影はぼかさず右下へずらす
  グラデーション・発光は使わない。ゲームごとの色は1色だけ差す
"""
import io
import json
import pathlib
from PIL import Image, ImageDraw, ImageFont

W, H = 1200, 630
PAPER = (255, 243, 214)   # #fff3d6
DOT = (241, 221, 174)     # #f1ddae
CARD = (255, 250, 240)    # #fffaf0
INK = (74, 53, 36)        # #4a3524
INK_MID = (92, 71, 51)    # #5c4733
POP = (255, 210, 119)     # #ffd277

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'public' / 'og'
FONT_BOLD = '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
FONT_REG = '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'


def font(path, size):
    # .ttc は複数書体の束。0番が日本語（JP）
    return ImageFont.truetype(path, size, index=0)


def hex2rgb(s):
    s = s.lstrip('#')
    return tuple(int(s[i:i + 2], 16) for i in (0, 2, 4))


def on_color(rgb):
    """その色の上に載せる文字の色。明るい色にはこげ茶、濃い色には紙の色。"""
    r, g, b = [c / 255 for c in rgb]
    lin = [v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4 for v in (r, g, b)]
    lum = 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2]
    # こげ茶との比と、紙の色との比を比べて読みやすいほうを選ぶ
    ink_lum = 0.0314
    to_ink = (max(lum, ink_lum) + 0.05) / (min(lum, ink_lum) + 0.05)
    to_paper = (1.0 + 0.05) / (lum + 0.05)
    return INK if to_ink >= to_paper else CARD


def wrap(draw, text, f, width):
    """日本語は単語の切れ目が無いので、1文字ずつ入るところまで足して折る。"""
    lines, cur = [], ''
    for ch in text:
        if ch == '\n':
            lines.append(cur)
            cur = ''
            continue
        t = cur + ch
        if draw.textlength(t, font=f) > width and cur:
            lines.append(cur)
            cur = ch
        else:
            cur = t
    if cur:
        lines.append(cur)
    return lines


def base_canvas():
    im = Image.new('RGB', (W, H), PAPER)
    d = ImageDraw.Draw(im)
    # 水玉。サイト本体は18px間隔だが、1200幅では細かすぎるので倍にする
    step, r = 36, 5
    for y in range(0, H + step, step):
        for x in range(0, W + step, step):
            d.ellipse([x - r, y - r, x + r, y + r], fill=DOT)
    return im, d


def card(d, box, accent):
    """白い札。影はぼかさず右下へ。上辺にゲームの色の帯を敷く。"""
    x0, y0, x1, y1 = box
    o = 12
    d.rounded_rectangle([x0 + o, y0 + o, x1 + o, y1 + o], 28, fill=INK)
    d.rounded_rectangle([x0, y0, x1, y1], 28, fill=CARD, outline=INK, width=6)
    d.rounded_rectangle([x0 + 6, y0 + 6, x1 - 6, y0 + 30], 12, fill=accent)


def draw_game(g):
    im, d = base_canvas()
    accent = hex2rgb(g['accent'])
    card(d, (70, 70, W - 70, H - 70), accent)

    x = 120
    y = 132

    # 英字の小見出しと、右上にサイト名
    f_en = font(FONT_BOLD, 26)
    en = ' '.join((g['nameEn'] or '').upper())  # 字間を空ける
    if en:
        d.text((x, y), en, font=f_en, fill=INK_MID)
    site = 'ボドゲ広場  boardgamecat.com'
    d.text((W - x - d.textlength(site, font=f_en), y), site, font=f_en, fill=INK_MID)
    y += 54

    # ゲーム名。長い名前は小さくして1行に収める
    size = 92
    f_name = font(FONT_BOLD, size)
    while d.textlength(g['name'], font=f_name) > W - 2 * x and size > 48:
        size -= 6
        f_name = font(FONT_BOLD, size)
    # 看板らしく、名前の後ろに黄色の影を置く
    d.text((x + 5, y + 5), g['name'], font=f_name, fill=POP)
    d.text((x, y), g['name'], font=f_name, fill=INK)
    y += size + 52

    # ひとこと
    f_tag = font(FONT_REG, 34)
    for line in wrap(d, g['tagline'], f_tag, W - 2 * x)[:2]:
        d.text((x, y), line, font=f_tag, fill=INK_MID)
        y += 50

    # 下の帯: 人数・時間・無料
    f_meta = font(FONT_BOLD, 28)
    chips = [g['players'], g['duration'], '無料・登録不要']
    cx = x
    cy = H - 70 - 100
    for i, c in enumerate(chips):
        w = d.textlength(c, font=f_meta) + 40
        last = i == len(chips) - 1
        fill = accent if last else CARD
        d.rounded_rectangle([cx, cy, cx + w, cy + 56], 28, fill=fill, outline=INK, width=4)
        tw = d.textlength(c, font=f_meta)
        d.text((cx + (w - tw) / 2, cy + 12), c, font=f_meta, fill=on_color(fill) if last else INK)
        cx += w + 16
    return im


def draw_list(l):
    im, d = base_canvas()
    card(d, (70, 70, W - 70, H - 70), hex2rgb('#8c6d21'))
    x, y = 120, 150
    f_en = font(FONT_BOLD, 26)
    d.text((x, y), ' '.join('GAME LIST'), font=f_en, fill=INK_MID)
    site = 'ボドゲ広場  boardgamecat.com'
    d.text((W - x - d.textlength(site, font=f_en), y), site, font=f_en, fill=INK_MID)
    y += 56
    f_name = font(FONT_BOLD, 84)
    d.text((x + 5, y + 5), l['label'], font=f_name, fill=POP)
    d.text((x, y), l['label'], font=f_name, fill=INK)
    y += 120
    f_tag = font(FONT_REG, 34)
    for line in wrap(d, l['lead'] or 'ブラウザですぐ遊べる無料ゲームをまとめました。', f_tag, W - 2 * x)[:2]:
        d.text((x, y), line, font=f_tag, fill=INK_MID)
        y += 50
    return im


def main():
    data = json.load(io.open(ROOT / '.og-data.json', encoding='utf-8'))
    OUT.mkdir(parents=True, exist_ok=True)
    n = 0
    for g in data['games']:
        draw_game(g).save(OUT / ('%s.png' % g['id']), optimize=True)
        n += 1
    for l in data['lists']:
        draw_list(l).save(OUT / ('list-%s.png' % l['slug']), optimize=True)
        n += 1
    total = sum(f.stat().st_size for f in OUT.glob('*.png'))
    print('og: %d枚を書き出し（合計 %.0f KB）' % (n, total / 1024))


if __name__ == '__main__':
    main()
