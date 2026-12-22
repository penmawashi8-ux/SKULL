#!/bin/sh
# 記事に載せた out_*.txt を作り直す。
#
#   sh run-all.sh
#
# 5×5の初手全部（first 5）とスワップ（swap 5）は数分かかる。
# 検算（check）は4×4の素朴なミニマックスを回すので、やはり数分かかる。
#
# 読み切れていないもの（6×6、5×5のまん中かべ）はここには入れていない。
# 走らせたければ最後のコメントを参照。
set -e
cd "$(dirname "$0")"

gcc -O2 -Wall -o hex hex.c

echo '=== 盤を数える ==='
: > out_board.txt
for n in 3 4 5 7 11; do
  ./hex board $n | grep -v '^ *[.RB]' >> out_board.txt
  echo >> out_board.txt
done

echo '=== 読み切り（1〜5辺）==='
: > out_solve_small.txt
for n in 1 2 3 4 5; do
  HEX_TT=24 ./hex solve $n | tail -3 >> out_solve_small.txt
  echo >> out_solve_small.txt
done

echo '=== 最初の1手（3辺・4辺）==='
: > out_first_small.txt
for n in 3 4; do
  HEX_TT=24 ./hex first $n >> out_first_small.txt
  echo >> out_first_small.txt
done

echo '=== 最初の1手（5辺・数分）==='
HEX_TT=26 ./hex first 5 > out_first5.txt

echo '=== スワップ（3辺・4辺）==='
: > out_swap_small.txt
for n in 3 4; do
  HEX_TT=24 ./hex swap $n >> out_swap_small.txt
  echo >> out_swap_small.txt
done

echo '=== スワップ（5辺・数分）==='
HEX_TT=26 ./hex swap 5 > out_swap5.txt

echo '=== いちばん短い決着 ==='
: > out_short_small.txt
for n in 2 3 4; do
  HEX_TT=25 ./hex short $n >> out_short_small.txt
  echo >> out_short_small.txt
done

echo '=== 何手で決まるか ==='
: > out_deep_small.txt
for n in 2 3 4; do
  HEX_TT=24 ./hex deep $n >> out_deep_small.txt
  echo >> out_deep_small.txt
done

echo '=== 勝ち筋を1つたどる ==='
: > out_pv_small.txt
for n in 3 4 5; do
  HEX_TT=25 ./hex pv $n >> out_pv_small.txt
  echo >> out_pv_small.txt
done

echo '=== かべの位置を総当たり ==='
: > out_walls_small.txt
for n in 3 4; do
  HEX_TT=24 ./hex walls $n >> out_walls_small.txt
  echo >> out_walls_small.txt
done

echo '=== 枝刈りの効き目（10億局面で打ち切り）==='
HEX_TT=26 HEX_CAP=1000000000 ./hex tune 5 > out_tune5.txt

echo '=== 検算（数分）==='
./hex check > out_check.txt 2>&1

echo '=== 記事との照合 ==='
python3 -I audit.py

# 読み切れていないもの（走らせても何時間も終わらない）:
#   HEX_TT=27 HEX_PROGRESS=1 ./hex solve 6         > out_solve6.txt
#   HEX_TT=26 HEX_PROGRESS=1 ./hex solve 5 12      > out_solve5_wall12.txt
#
# ゲーム画面との照合と CPU の強さは README.md を参照（ブラウザが要る）。
