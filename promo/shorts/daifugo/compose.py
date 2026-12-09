#!/usr/bin/env python3
"""ショート動画を組み立てる（ffmpeg）。

  python3 compose.py <作業ディレクトリ> <実機録画.webm> <出力.mp4> [音声.wav]

作業ディレクトリは frames.py が書き出したもの（bg.png / cap / seq）。
"""
import json
import os
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

FPS = 30
W, H = 1080, 1920

# 録画の頭がどれだけ切れるかは実行ごとに変わる。first_banner() が
# 同期用の黒フレームからその差を測り、記録の秒を映像の秒に直す。
CROP = "crop=540:585:0:0"             # 録画の下の余白を落とす
GAME_H = 1170
GAME_Y = 330

from frames import highlight_cuts, highlight_spans, reel_len  # noqa: E402

VIDEO = ["-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20",
         "-preset", "medium", "-r", str(FPS)]


def run(args):
    r = subprocess.run(args)
    if r.returncode:
        sys.exit("ffmpeg failed: %s" % " ".join(args[:6]))


def seq(work, name, out):
    run(["ffmpeg", "-v", "error", "-y", "-framerate", str(FPS),
         "-i", os.path.join(work, "seq", name, "%04d.png"),
         *VIDEO, out])


def banners():
    p = os.path.join(os.path.dirname(os.path.abspath(__file__)), "banners.json")
    return json.load(open(p))


def first_banner(webm):
    """banners.json の最初の帯が、映像の何秒目にあたるかを割り出す。

    録画の頭がどれだけ切れるかは実行ごとに変わるので、record.cjs が
    開始直前に入れた「真っ黒な1瞬」を映像から探して基準にする。
    """
    b = banners()
    num, den = subprocess.run(
        ["ffprobe", "-v", "error", "-select_streams", "v:0",
         "-show_entries", "stream=avg_frame_rate", "-of", "csv=p=0", webm],
        capture_output=True, text=True).stdout.strip().split("/")
    fps = float(num) / float(den)
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-t", "8", "-i", webm,
         "-vf", "scale=1:1,format=gray", "-f", "rawvideo", "-"],
        capture_output=True).stdout
    dark = [i for i, v in enumerate(raw) if v < 40]
    if not dark:
        sys.exit("同期用の黒いフレームが見つからない。record.cjs を回し直す")
    mark_video = dark[0] / fps - 0.5 / fps
    lag = b["markAt"] / 1000.0 - mark_video
    return b["log"][0][0] / 1000.0 - lag


def reel(work, webm, out):
    """見どころだけを、ゆっくり＋決定的な瞬間で静止、の形につなぐ。

    帯が 0.1 秒で次に書き換わる場面があり、速度を落としただけでは読めない。
    そこで各ハイライトは「寄っていく → gf で止める → 続き」の3つに割る。
    """
    base = first_banner(webm)
    cuts = highlight_cuts()
    freezes = []
    for i, h in enumerate(cuts):
        fp = os.path.join(work, "freeze%d.png" % i)
        run(["ffmpeg", "-v", "error", "-y", "-ss", "%.3f" % (base + h["gf"]),
             "-i", webm, "-frames:v", "1", fp])
        freezes.append(fp)

    args = ["ffmpeg", "-v", "error", "-y", "-i", webm]
    for i, h in enumerate(cuts):
        args += ["-loop", "1", "-framerate", str(FPS), "-t", "%.3f" % h["hold"],
                 "-i", freezes[i]]

    n = len(cuts)
    outs = ["m%d" % i for i in range(2 * n)]
    fc = ["[0:v]split=%d%s" % (2 * n, "".join("[s%d]" % i for i in range(2 * n)))]
    chain = []
    for i, h in enumerate(cuts):
        k = 1.0 / h["speed"]
        for j, (a, b) in enumerate(((h["g0"], h["gf"]), (h["gf"], h["g1"]))):
            tag = outs[2 * i + j]
            fc.append("[s%d]trim=start=%.3f:end=%.3f,setpts=(PTS-STARTPTS)*%.5f,"
                      "fps=%d,setsar=1[%s]"
                      % (2 * i + j, base + a, base + b, k, FPS, tag))
        fc.append("[%d:v]fps=%d,setsar=1[h%d]" % (i + 1, FPS, i))
        chain += ["[%s]" % outs[2 * i], "[h%d]" % i, "[%s]" % outs[2 * i + 1]]
    fc.append("%sconcat=n=%d:v=1:a=0,%s,scale=%d:%d:flags=lanczos[reel]"
              % ("".join(chain), 3 * n, CROP, W, GAME_H))
    args += ["-filter_complex", ";".join(fc), "-map", "[reel]", *VIDEO, out]
    run(args)


def play(work, reel_mp4, out):
    """見どころの映像に、下敷きとテロップを重ねる。"""
    total = reel_len()
    caps = sorted(os.listdir(os.path.join(work, "cap")))
    args = ["ffmpeg", "-v", "error", "-y",
            "-loop", "1", "-framerate", str(FPS), "-t", "%.3f" % total,
            "-i", os.path.join(work, "bg.png"),
            "-i", reel_mp4]
    for c in caps:
        args += ["-i", os.path.join(work, "cap", c)]
    fc = ["[0:v][1:v]overlay=0:%d:shortest=1[v0]" % GAME_Y]
    last = "v0"
    for i, (a, b) in enumerate(highlight_spans()):
        tag = "v%d" % (i + 1)
        fc.append("[%s][%d:v]overlay=0:0:enable='between(t,%.2f,%.2f)'[%s]"
                  % (last, i + 2, a + 0.02, b - 0.02, tag))
        last = tag
    args += ["-filter_complex", ";".join(fc), "-map", "[%s]" % last,
             "-t", "%.3f" % total, *VIDEO, out]
    run(args)


def main():
    work, webm, out = sys.argv[1], sys.argv[2], sys.argv[3]
    wav = sys.argv[4] if len(sys.argv) > 4 else None
    tmp = os.path.join(work, "parts")
    os.makedirs(tmp, exist_ok=True)
    parts = []
    for name in ("intro", "count"):
        p = os.path.join(tmp, name + ".mp4")
        seq(work, name, p)
        parts.append(p)
    r = os.path.join(tmp, "reel.mp4")
    reel(work, webm, r)
    p = os.path.join(tmp, "play.mp4")
    play(work, r, p)
    parts.append(p)
    for name in ("wall", "end"):
        p = os.path.join(tmp, name + ".mp4")
        seq(work, name, p)
        parts.append(p)

    lst = os.path.join(tmp, "list.txt")
    with open(lst, "w") as fh:
        for p in parts:
            fh.write("file '%s'\n" % os.path.abspath(p))
    silent = os.path.join(tmp, "silent.mp4")
    run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0",
         "-i", lst, "-c", "copy", silent])

    if wav:
        # YouTube は -14 LUFS あたりを基準に音量をそろえるので、そこへ合わせる
        run(["ffmpeg", "-v", "error", "-y", "-i", silent, "-i", wav,
             "-af", "loudnorm=I=-14:TP=-1.5:LRA=11",
             "-c:v", "copy", "-c:a", "aac", "-b:a", "160k",
             "-shortest", "-movflags", "+faststart", out])
    else:
        run(["ffmpeg", "-v", "error", "-y", "-i", silent,
             "-c", "copy", "-movflags", "+faststart", out])
    print("wrote", out)


if __name__ == "__main__":
    main()
