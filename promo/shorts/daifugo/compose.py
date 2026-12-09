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

# 実機録画の使うところ。録画の開始は毎回わずかにずれるので、最初の帯が出た
# 時刻（banners.json）を手がかりに合わせる。映像の秒 = 記録の秒 − REC_LAG。
REC_LAG = 0.51
LEAD_IN = 0.10                        # 最初の帯の少し前から使う
CLIP_SPAN = 16.45                     # 使う長さ（テロップの秒はこれが前提）
CLIP_LEN = 24.0                       # ここまで引き伸ばす
CROP = "crop=540:585:0:0"             # 録画の下の余白を落とす
GAME_Y = 330
PLAY_OFFSET = 4.7                     # フック＋44種カードの長さ

# frames.py と同じ並び。テロップの出る秒（ショート全体の時刻）
from frames import CAPS  # noqa: E402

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


def clip_window():
    """banners.json の最初の帯から、録画のどこを使うかを決める。"""
    p = os.path.join(os.path.dirname(os.path.abspath(__file__)), "banners.json")
    first = json.load(open(p))["log"][0][0] / 1000.0
    start = first - REC_LAG - LEAD_IN
    return start, start + CLIP_SPAN


def play(work, webm, out):
    clip_in, clip_out = clip_window()
    caps = sorted(os.listdir(os.path.join(work, "cap")))
    args = ["ffmpeg", "-v", "error", "-y",
            "-loop", "1", "-framerate", str(FPS), "-t", str(CLIP_LEN),
            "-i", os.path.join(work, "bg.png"),
            "-i", webm]
    for c in caps:
        args += ["-i", os.path.join(work, "cap", c)]
    speed = CLIP_LEN / (clip_out - clip_in)
    fc = [
        "[1:v]trim=start=%s:end=%s,setpts=(PTS-STARTPTS)*%.6f,%s,"
        "scale=%d:%d:flags=lanczos,fps=%d[gp]" % (
            clip_in, clip_out, speed, CROP, W, 1170, FPS),
        "[0:v][gp]overlay=0:%d:shortest=1[v0]" % GAME_Y,
    ]
    last = "v0"
    for i, (a, b, _) in enumerate(CAPS):
        tag = "v%d" % (i + 1)
        fc.append("[%s][%d:v]overlay=0:0:enable='between(t,%.2f,%.2f)'[%s]"
                  % (last, i + 2, a - PLAY_OFFSET, b - PLAY_OFFSET, tag))
        last = tag
    args += ["-filter_complex", ";".join(fc), "-map", "[%s]" % last,
             "-t", str(CLIP_LEN), *VIDEO, out]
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
    p = os.path.join(tmp, "play.mp4")
    play(work, webm, p)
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
