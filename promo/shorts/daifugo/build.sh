#!/usr/bin/env bash
# 大富豪のショート動画（1080x1920 / 約38秒）を作り直す。
#
#   ./build.sh [作業ディレクトリ]
#
# 必要なもの: ffmpeg / node + playwright(chromium) / python3.12 + PIL + numpy。
# numpy が無い環境では venv を作って PY で渡す:
#   python3.12 -m venv --system-site-packages .venv && .venv/bin/pip install numpy
#   PY=.venv/bin/python ./build.sh
set -euo pipefail
cd "$(dirname "$0")"
HERE="$PWD"

WORK="${1:-build}"
HUB="$HERE/../../../hub"
PY="${PY:-python3.12}"
PORT="${PORT:-8891}"

if [ ! -d "$HUB/dist" ]; then
  echo "先に $HUB で npm run build してください" >&2
  exit 1
fi
mkdir -p "$WORK"

# 1. dist を配って、全ルールONの1戦を録画する（seed=11 固定）
python3 -m http.server "$PORT" --directory "$HUB/dist" >/dev/null 2>&1 &
SRV=$!
trap 'kill "$SRV" 2>/dev/null || true' EXIT
sleep 2
rm -rf "$WORK/take"
OUT="$WORK/take" PORT="$PORT" node record.cjs

# 2. テロップ・カード・背景（PIL）
"$PY" frames.py "$WORK"

# 3. BGM（numpy で合成。音源ファイルは使わない）
"$PY" audio.py "$WORK/bgm.wav"

# 4. 合成
"$PY" compose.py "$WORK" "$WORK"/take/*.webm daifugo-short.mp4 "$WORK/bgm.wav"
cp "$WORK/seq/count/0068.png" cover.png
echo "done: daifugo-short.mp4"
