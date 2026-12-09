#!/usr/bin/env bash
# 大富豪のショート動画（1080x1920 / 約37秒）を作り直す。
#
#   ./build.sh [作業ディレクトリ]
#
# 必要なもの:
#   ffmpeg / node + Playwright(chromium) / Python + PIL + numpy / 日本語フォント
#   フォントが無ければ: apt-get install -y fonts-noto-cjk
#   numpy が無ければ venv を作って渡す:
#     python3 -m venv --system-site-packages .venv && .venv/bin/pip install numpy
#     PY=.venv/bin/python ./build.sh
set -euo pipefail
cd "$(dirname "$0")"
HERE="$PWD"

WORK="${1:-build}"
PUBLIC="$HERE/../../../hub/public"
PY="${PY:-python3}"
PORT="${PORT:-8891}"

if [ ! -f "$PUBLIC/play/daifugo/index.html" ]; then
  echo "$PUBLIC にゲームが見つからない" >&2
  exit 1
fi
mkdir -p "$WORK"

# 1. ゲームをそのまま配って、見どころの盤面を1場面ずつ録画する。
#    ビルド後の dist ではなく public で足りる（/play/ は素のまま配られる）
python3 -m http.server "$PORT" --directory "$PUBLIC" >/dev/null 2>&1 &
SRV=$!
trap 'kill "$SRV" 2>/dev/null || true' EXIT
sleep 2
rm -rf "$WORK/take"
"$PY" scenes.py
OUT="$WORK/take" PORT="$PORT" node record.cjs

# 2. 前後のカード・ルール一覧・背景・テロップ（PIL）
"$PY" frames.py "$WORK"

# 3. BGM（numpy で合成。音源ファイルは使わない）
"$PY" audio.py "$WORK/bgm.wav" "$WORK/take"

# 4. 場面をつなぎ、全部を合成
"$PY" compose.py "$WORK" "$WORK/take" daifugo-short.mp4 "$WORK/bgm.wav"
cp "$WORK/seq/count/0068.png" cover.png
echo "done: daifugo-short.mp4"
