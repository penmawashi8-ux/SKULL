#!/usr/bin/env python3
"""ショート動画を組み立てる（ffmpeg）。

  python3 compose.py <作業ディレクトリ> <録画ディレクトリ> <出力.mp4> [音声.wav]

作業ディレクトリは frames.py が書き出したもの（bg.png / cap / seq）。
録画ディレクトリは record.cjs が場面ごとに書き出した webm 置き場。
"""
import os
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

FPS = 30
W, H = 1080, 1920
CROP = "crop=540:585:0:0"             # 録画の下の余白を落とす
GAME_H = 1170
GAME_Y = 330

from frames import scene_clips, reel_len, PLAY_IN  # noqa: E402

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


def reel(work, takes, out):
    """場面ごとの録画を、1本の見どころ映像につなぐ。

    各場面は「盤面を見せる → 札を選んで出す → 結果で静止 → 少し続ける」。
    静止を入れるのは、効果が出た瞬間の帯が一瞬で次に書き換わる場面がある
    ため。止める位置は「出す」を押した時刻（banners.json）から決める。
    """
    clips = scene_clips(takes)
    freezes = []
    for i, c in enumerate(clips):
        fp = os.path.join(work, "freeze%d.png" % i)
        run(["ffmpeg", "-v", "error", "-y", "-ss", "%.3f" % c["freeze"],
             "-i", c["video"], "-frames:v", "1", fp])
        freezes.append(fp)

    args = ["ffmpeg", "-v", "error", "-y"]
    for c in clips:
        args += ["-i", c["video"]]
    for i, c in enumerate(clips):
        args += ["-loop", "1", "-framerate", str(FPS), "-t", "%.3f" % c["hold"],
                 "-i", freezes[i]]

    n = len(clips)
    fc, chain = [], []
    for i, c in enumerate(clips):
        parts = ((c["start"], c["played"], 1.0 / c["pre_speed"]),
                 (c["played"], c["freeze"], 1.0),
                 (c["freeze"], c["end"], 1.0))
        for j, (a, b, k) in enumerate(parts):
            fc.append("[%d:v]trim=start=%.3f:end=%.3f,setpts=(PTS-STARTPTS)*%.5f,"
                      "fps=%d,setsar=1[m%d_%d]" % (i, a, b, k, FPS, i, j))
        fc.append("[%d:v]fps=%d,setsar=1[h%d]" % (n + i, FPS, i))
        chain += ["[m%d_0]" % i, "[m%d_1]" % i, "[h%d]" % i, "[m%d_2]" % i]
    fc.append("%sconcat=n=%d:v=1:a=0,%s,scale=%d:%d:flags=lanczos[reel]"
              % ("".join(chain), 4 * n, CROP, W, GAME_H))
    args += ["-filter_complex", ";".join(fc), "-map", "[reel]", *VIDEO, out]
    run(args)


def play(work, reel_mp4, takes, out):
    """見どころの映像に、下敷きとテロップを重ねる。"""
    total = reel_len(takes)
    caps = sorted(os.listdir(os.path.join(work, "cap")))
    args = ["ffmpeg", "-v", "error", "-y",
            "-loop", "1", "-framerate", str(FPS), "-t", "%.3f" % total,
            "-i", os.path.join(work, "bg.png"),
            "-i", reel_mp4]
    for c in caps:
        args += ["-i", os.path.join(work, "cap", c)]
    fc = ["[0:v][1:v]overlay=0:%d:shortest=1[v0]" % GAME_Y]
    last, t = "v0", 0.0
    for i, c in enumerate(scene_clips(takes)):
        tag = "v%d" % (i + 1)
        fc.append("[%s][%d:v]overlay=0:0:enable='between(t,%.2f,%.2f)'[%s]"
                  % (last, i + 2, t + 0.02, t + c["dur"] - 0.02, tag))
        last = tag
        t += c["dur"]
    args += ["-filter_complex", ";".join(fc), "-map", "[%s]" % last,
             "-t", "%.3f" % total, *VIDEO, out]
    run(args)


def main():
    work, takes, out = sys.argv[1], sys.argv[2], sys.argv[3]
    wav = sys.argv[4] if len(sys.argv) > 4 else None
    tmp = os.path.join(work, "parts")
    os.makedirs(tmp, exist_ok=True)
    parts = []
    for name in ("intro", "count"):
        p = os.path.join(tmp, name + ".mp4")
        seq(work, name, p)
        parts.append(p)
    r = os.path.join(tmp, "reel.mp4")
    reel(work, takes, r)
    p = os.path.join(tmp, "play.mp4")
    play(work, r, takes, p)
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
             # loudnorm は内部で 192kHz になるので、48kHz に戻してから渡す
             "-af", "loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000",
             "-c:v", "copy", "-c:a", "aac", "-b:a", "160k", "-ar", "48000",
             "-shortest", "-movflags", "+faststart", out])
    else:
        run(["ffmpeg", "-v", "error", "-y", "-i", silent,
             "-c", "copy", "-movflags", "+faststart", out])
    print("wrote", out)


if __name__ == "__main__":
    main()
