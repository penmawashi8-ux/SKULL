#!/usr/bin/env python3
"""大富豪ショート動画の静止画パーツを書き出す（PIL）。

出力（すべて OUT 以下）:
  seq/intro/*.png    フック
  seq/count/*.png    「44種」カウントアップ
  seq/wall/*.png     ルール名 44 個が埋まっていく
  seq/end/*.png      エンドカード
  bg.png             実機録画の下敷きになる背景
  cap/NN.png         実機録画に重ねるテロップ（透過）

フォントは Noto Sans CJK JP。ffmpeg 側は compose.sh。
"""
import json
import math
import os
import subprocess
import sys

from PIL import Image, ImageDraw, ImageFont

W, H = 1080, 1920
FPS = 30

# ボドゲ広場の配色（theme-b.css と大富豪の --g-strong）
PAPER = (255, 243, 214)
DOT = (241, 221, 174)
CARD = (255, 250, 240)
INK = (74, 53, 36)
INK_MID = (92, 71, 51)
POP = (255, 210, 119)
STRONG = (161, 54, 146)
PALE = (240, 219, 237)

FONT_B = "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc"
FONT_R = "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc"
_cache = {}


def f(size, bold=True):
    key = (size, bold)
    if key not in _cache:
        _cache[key] = ImageFont.truetype(FONT_B if bold else FONT_R, size, index=0)
    return _cache[key]


# ── 下地 ────────────────────────────────────────────────
def paper(w=W, h=H):
    im = Image.new("RGB", (w, h), PAPER)
    d = ImageDraw.Draw(im)
    step = 26
    for y in range(0, h + step, step):
        for x in range(0, w + step, step):
            ox = step // 2 if (y // step) % 2 else 0
            d.ellipse([x + ox - 3, y - 3, x + ox + 3, y + 3], fill=DOT)
    return im


def plate(d, box, fill=CARD, radius=28, shadow=8, border=5, line=INK):
    """サイトのカード（太い墨の枠＋ずれた影）"""
    x0, y0, x1, y1 = box
    if shadow:
        d.rounded_rectangle([x0 + shadow, y0 + shadow, x1 + shadow, y1 + shadow],
                            radius=radius, fill=line)
    d.rounded_rectangle(box, radius=radius, fill=fill, outline=line, width=border)


def tw(d, s, font):
    a = d.textbbox((0, 0), s, font=font)
    return a[2] - a[0], a[3] - a[1]


def center(d, s, cy, font, fill=INK, pop=None, cx=W // 2, off=6):
    """中央寄せで1行。pop を指定すると右下にその色の影（text-shadow 風）"""
    a = d.textbbox((0, 0), s, font=font, anchor="ls")
    x = cx - (a[2] - a[0]) / 2 - a[0]
    if pop:
        d.text((x + off, cy + off), s, font=font, fill=pop, anchor="ls")
    d.text((x, cy), s, font=font, fill=fill, anchor="ls")
    return a[2] - a[0]


def ease_out(t):
    return 1 - (1 - t) ** 3


def pop_in(t, over=0.18):
    """0→1 で少し行き過ぎてから戻る"""
    if t <= 0:
        return 0.0
    if t >= 1:
        return 1.0
    return 1 + over * math.sin(math.pi * t) - (1 - ease_out(t)) * 1.0 + (1 - ease_out(t))  # noqa


def scale_bounce(t):
    if t <= 0:
        return 0.0
    if t >= 1:
        return 1.0
    return ease_out(t) * (1 + 0.14 * math.sin(math.pi * t))


def paste_scaled(base, layer, cx, cy, s):
    if s <= 0.01:
        return
    w = max(1, int(layer.width * s))
    h = max(1, int(layer.height * s))
    r = layer.resize((w, h), Image.LANCZOS)
    base.paste(r, (int(cx - w / 2), int(cy - h / 2)), r)


def chunk(base, text, font, pad=(34, 18), fill=CARD, line=INK, tcol=INK, radius=22):
    """文字を載せた札を単体の RGBA 画像として作る（拡大アニメ用）"""
    d0 = ImageDraw.Draw(Image.new("RGB", (1, 1)))
    a = d0.textbbox((0, 0), text, font=font)
    w = a[2] - a[0] + pad[0] * 2
    h = a[3] - a[1] + pad[1] * 2
    im = Image.new("RGBA", (w + 10, h + 10), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    plate(d, [0, 0, w, h], fill=fill, radius=radius, shadow=8, border=5, line=line)
    d.text((pad[0] - a[0], pad[1] - a[1]), text, font=font, fill=tcol)
    return im


def save_seq(name, frames, out):
    p = os.path.join(out, "seq", name)
    os.makedirs(p, exist_ok=True)
    for i, im in enumerate(frames):
        im.convert("RGB").save(os.path.join(p, "%04d.png" % i))
    print("  %-6s %3d frames" % (name, len(frames)))


# ── A: フック ───────────────────────────────────────────
def seq_intro(sec=2.3):
    n = int(sec * FPS)
    base = paper()
    d = ImageDraw.Draw(base)
    center(d, "ボドゲ広場", 190, f(44, False), fill=INK_MID)
    out = []
    for i in range(n):
        im = base.copy()
        t = i / FPS
        if t > 0.05:
            s = scale_bounce(min(1, (t - 0.05) / 0.35))
            lay = Image.new("RGBA", (W, 200), (0, 0, 0, 0))
            dl = ImageDraw.Draw(lay)
            center(dl, "大富豪の", 130, f(86), fill=INK, pop=POP)
            paste_scaled(im, lay, W // 2, 640, s)
        if t > 0.35:
            s = scale_bounce(min(1, (t - 0.35) / 0.35))
            lay = Image.new("RGBA", (W, 230), (0, 0, 0, 0))
            dl = ImageDraw.Draw(lay)
            center(dl, "ローカルルール", 160, f(124), fill=STRONG, pop=POP)
            paste_scaled(im, lay, W // 2, 850, s)
        if t > 0.8:
            s = scale_bounce(min(1, (t - 0.8) / 0.4))
            lay = Image.new("RGBA", (W, 240), (0, 0, 0, 0))
            dl = ImageDraw.Draw(lay)
            center(dl, "何種類 知ってる？", 165, f(104), fill=INK, pop=POP)
            paste_scaled(im, lay, W // 2, 1120, s)
        if t > 1.35:
            al = min(1, (t - 1.35) / 0.3)
            lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
            dl = ImageDraw.Draw(lay)
            center(dl, "8切り　革命　スペ3返し　都落ち", 1420, f(46, False), fill=INK_MID)
            center(dl, "7渡し　しばり　Jバック　階段", 1500, f(46, False), fill=INK_MID)
            im = Image.alpha_composite(im.convert("RGBA"),
                                       Image.blend(Image.new("RGBA", (W, H), (0, 0, 0, 0)), lay, al))
        out.append(im)
    return out


# ── B: 44種 ─────────────────────────────────────────────
def seq_count(sec=2.4):
    n = int(sec * FPS)
    base = paper()
    d = ImageDraw.Draw(base)
    center(d, "ボドゲ広場の大富豪は", 480, f(66), fill=INK, pop=POP)
    out = []
    for i in range(n):
        im = base.copy()
        t = i / FPS
        p = min(1, max(0, (t - 0.15) / 0.85))
        v = int(round(ease_out(p) * 44))
        s = 1.0 + (0.22 if 1.00 < t < 1.14 else 0)
        lay = Image.new("RGBA", (W, 420), (0, 0, 0, 0))
        dl = ImageDraw.Draw(lay)
        center(dl, str(v), 300, f(300), fill=STRONG, pop=POP)
        paste_scaled(im, lay, W // 2, 900, s)
        if t > 1.0:
            s2 = scale_bounce(min(1, (t - 1.0) / 0.3))
            lay = Image.new("RGBA", (W, 160), (0, 0, 0, 0))
            dl = ImageDraw.Draw(lay)
            center(dl, "種", 110, f(110), fill=INK, pop=POP)
            paste_scaled(im, lay, W // 2 + 320, 975, s2)
        if t > 1.45:
            s3 = scale_bounce(min(1, (t - 1.45) / 0.3))
            lay = chunk(im, "ぜんぶONにして、1戦。", f(62), fill=STRONG, tcol=(255, 255, 255))
            paste_scaled(im, lay, W // 2, 1260, s3)
        out.append(im)
    return out


# ── D: ルール名の壁 ─────────────────────────────────────
SHORT = {
    "11バック（Jバック）": "Jバック",
    "5飛び（5スキップ）": "5飛び",
    "階段（シークエンス）": "階段",
    "しばり（マーク縛り）": "しばり",
    "8上がり禁止（8切り上がり禁止）": "8上がり禁止",
    "13バック（Kバック）": "Kバック",
    "クイーンボンバー（Qボンバー）": "Qボンバー",
    "次期エース（A切り）": "A切り",
    "連戦モード（3ラウンド・CPU戦）": "連戦モード",
    "カード交換（貢ぎ）": "カード交換",
    "革命中の3上がり禁止": "革命中の3禁止",
    "ジョーカー上がり禁止": "ジョーカー上がり禁止",
}


def seq_wall(names, sec=5.0):
    n = int(sec * FPS)
    names = [SHORT.get(x, x) for x in names]
    base = paper()
    d = ImageDraw.Draw(base)
    center(d, "収録しているローカルルール", 150, f(56), fill=INK_MID)

    # 2列に積む。札は先に作っておいて、出現アニメで貼る
    fn = f(38)
    cols = 2
    rows = (len(names) + cols - 1) // cols
    top, rowh = 230, 69
    chips = []
    for i, nm in enumerate(names):
        c, r = i % cols, i // cols
        ch = chunk(base, nm, fn, pad=(22, 11), fill=PALE if i % 2 else CARD, radius=18)
        cx = 280 + c * 520
        cy = top + r * rowh + 30
        chips.append((ch, cx, cy))
    out = []
    per = 0.055
    for i in range(n):
        im = base.copy()
        t = i / FPS
        for k, (ch, cx, cy) in enumerate(chips):
            s = scale_bounce(min(1, (t - 0.1 - k * per) / 0.22))
            paste_scaled(im, ch, cx, cy, s)
        if t > 0.1 + len(chips) * per + 0.3:
            s = scale_bounce(min(1, (t - (0.4 + len(chips) * per)) / 0.3))
            lay = chunk(im, "44種、全部入り", f(76), fill=STRONG, tcol=(255, 255, 255), pad=(42, 22))
            paste_scaled(im, lay, W // 2, 1830, s)
        out.append(im)
    return out


# ── E: エンドカード ─────────────────────────────────────
def seq_end(sec=4.2):
    n = int(sec * FPS)
    base = paper()
    d = ImageDraw.Draw(base)
    out = []
    for i in range(n):
        im = base.copy()
        t = i / FPS
        if t > 0.0:
            s = scale_bounce(min(1, t / 0.35))
            lay = Image.new("RGBA", (W, 260), (0, 0, 0, 0))
            dl = ImageDraw.Draw(lay)
            center(dl, "大富豪", 190, f(170), fill=STRONG, pop=POP)
            paste_scaled(im, lay, W // 2, 620, s)
        if t > 0.3:
            s = scale_bounce(min(1, (t - 0.3) / 0.3))
            lay = Image.new("RGBA", (W, 130), (0, 0, 0, 0))
            dl = ImageDraw.Draw(lay)
            center(dl, "ローカルルール44種・自作ルールも作れる", 90, f(50), fill=INK)
            paste_scaled(im, lay, W // 2, 820, s)
        if t > 0.6:
            s = scale_bounce(min(1, (t - 0.6) / 0.3))
            lay = chunk(im, "無料・登録なし・ブラウザですぐ", f(58), pad=(40, 22))
            paste_scaled(im, lay, W // 2, 1010, s)
        if t > 0.95:
            s = scale_bounce(min(1, (t - 0.95) / 0.35))
            lay = chunk(im, "boardgamecat.com", f(84), fill=STRONG,
                        tcol=(255, 255, 255), pad=(52, 28))
            paste_scaled(im, lay, W // 2, 1230, s)
        if t > 1.4:
            s = scale_bounce(min(1, (t - 1.4) / 0.3))
            lay = Image.new("RGBA", (W, 120), (0, 0, 0, 0))
            dl = ImageDraw.Draw(lay)
            center(dl, "ボドゲ広場", 80, f(62), fill=INK_MID)
            paste_scaled(im, lay, W // 2, 1420, s)
        out.append(im)
    return out


# ── C: 実機録画の下敷きとテロップ ───────────────────────
GAME = (0, 330, 1080, 1500)  # 録画を貼る矩形


def make_bg():
    im = paper()
    d = ImageDraw.Draw(im)
    # 録画が載る穴の後ろに影を敷いて、画面が浮いて見えるようにする
    d.rounded_rectangle([GAME[0] + 10, GAME[1] + 10, GAME[2] + 10, GAME[3] + 10],
                        radius=0, fill=INK)
    d.rectangle([GAME[0], GAME[1], GAME[2], GAME[3]], fill=CARD)
    center(d, "ボドゲ広場｜大富豪", 1650, f(62), fill=INK, pop=POP)
    center(d, "ローカルルール44種・ぜんぶON", 1740, f(48, False), fill=INK_MID)
    center(d, "boardgamecat.com", 1850, f(56), fill=STRONG)
    return im


# ── 見どころの切り出し ──────────────────────────────────
#
# 砂嵐・暗殺・スペ3返し・4止め・ジョーカー2枚出しは特定の手札がそろわないと
# 発動しない。scenes.py が組んだ盤面を record.cjs が1場面ずつ録画するので、
# ここではその録画のどこを使うかだけを決める。
#
# 各場面は「盤面を見せる → 札を選んで出す → 結果で静止 → 少し続ける」。
# 止める位置は「出す」を押した時刻から決めるので、撮り直してもずれない。

LEAD_IN = 0.20        # 同期用の黒が消えてから使い始めるまで
PRE_SPEED = 1.50      # 札を選んでいるところ（情報が薄い）は少し早送り
FREEZE_LAG = 0.60     # 「出す」から、最低でもこれだけは進めてから止める
FREEZE_AFTER = 0.35   # 決まり手の帯が出てから、止めるまで
FREEZE_HOLD = 0.90    # 止めておく秒数
PLAY_IN = 4.7         # フック＋44種カードの長さ


def scenes():
    p = os.path.join(os.path.dirname(os.path.abspath(__file__)), "scenes.json")
    return json.load(open(p))


def takes():
    p = os.path.join(os.path.dirname(os.path.abspath(__file__)), "banners.json")
    return json.load(open(p))["scenes"]


def _freeze_lag(tk):
    """どこで止めるか。帯の出る時刻は場面ごとに違うので録画の記録から決める。

    戻り値は (止めるまでの秒, 後ろに足す秒)。
    場が流れる役は、流れると同時に場が空になってしまうので、その手前
    ——札が場に乗っている一瞬——で止めて、帯はそのあと動きの中で見せる。
    """
    after = [e for e in tk["log"] if e[0] > tk["playAt"]]
    if not after:
        return FREEZE_LAG, 0.0
    first = after[0][0] - tk["playAt"]
    if "場が流れた" in after[0][1]:
        return max(FREEZE_LAG, first / 1000.0 - 0.20), 0.55
    lag = max(FREEZE_LAG, first / 1000.0 + FREEZE_AFTER)
    if len(after) > 1:                      # 次の帯に変わる前に止める
        lag = min(lag, max(FREEZE_LAG, (after[1][0] - tk["playAt"]) / 1000.0 - 0.10))
    return lag, 0.0


def _black(video):
    """同期用に入れた真っ黒な1瞬が、映像の何秒目にあるか。"""
    num, den = subprocess.run(
        ["ffprobe", "-v", "error", "-select_streams", "v:0",
         "-show_entries", "stream=avg_frame_rate", "-of", "csv=p=0", video],
        capture_output=True, text=True).stdout.strip().split("/")
    fps = float(num) / float(den)
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-t", "8", "-i", video,
         "-vf", "scale=1:1,format=gray", "-f", "rawvideo", "-"],
        capture_output=True).stdout
    dark = [i for i, v in enumerate(raw) if v < 40]
    if not dark:
        raise SystemExit("%s: 同期用の黒が見つからない" % video)
    return (dark[-1] + 1) / fps, fps


def scene_clips(take_dir):
    """各場面について、録画のどこを使い、どこで止めるかを返す。"""
    out = []
    for sc, tk in zip(scenes(), takes()):
        video = os.path.join(take_dir, tk["video"])
        black, _ = _black(video)
        # 映像の秒 = ページの秒 − lag
        lag = tk["markAt"] / 1000.0 - black
        played = tk["playAt"] / 1000.0 - lag
        lag_play, tail = _freeze_lag(tk)
        freeze = played + lag_play
        start = black + LEAD_IN
        end = freeze + sc["hold"] + tail
        out.append({
            "key": sc["key"], "cap": sc["cap"], "video": video,
            "start": start, "played": played, "freeze": freeze, "end": end,
            "hold": FREEZE_HOLD, "pre_speed": PRE_SPEED,
            "dur": ((played - start) / PRE_SPEED + (end - played)
                    + FREEZE_HOLD),
        })
    return out


def reel_len(take_dir):
    return sum(c["dur"] for c in scene_clips(take_dir))


def fit(d, s, size, limit=990):
    """横幅に収まるまで1段ずつ小さくする"""
    while size > 24:
        font = f(size)
        a = d.textbbox((0, 0), s, font=font)
        if a[2] - a[0] <= limit:
            return font
        size -= 3
    return f(size)


def make_caps(out):
    p = os.path.join(out, "cap")
    os.makedirs(p, exist_ok=True)
    for i, sc in enumerate(scenes()):
        im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        for j, ln in enumerate(sc["cap"]):
            center(d, ln, (150, 250)[j], fit(d, ln, 72 if j == 0 else 54),
                   fill=INK if j else STRONG, pop=POP)
        im.save(os.path.join(p, "%02d.png" % i))
    print("  cap    %3d" % len(scenes()))


def main():
    out = sys.argv[1]
    names = json.load(open(os.path.join(os.path.dirname(__file__), "rules.json")))
    os.makedirs(out, exist_ok=True)
    make_bg().save(os.path.join(out, "bg.png"))
    print("  bg.png")
    make_caps(out)
    save_seq("intro", seq_intro(), out)
    save_seq("count", seq_count(), out)
    save_seq("wall", seq_wall(names, 4.5), out)
    save_seq("end", seq_end(3.8), out)


if __name__ == "__main__":
    main()
