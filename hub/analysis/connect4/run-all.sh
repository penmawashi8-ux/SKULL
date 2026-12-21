#!/bin/sh
# 記事に出した数字を全部出し直す。出力はこのディレクトリの out_*.txt。
# 7列×6段は1つにつき10〜20分かかる。
set -e
cd "$(dirname "$0")"
gcc -O2 -Wall -o c4 c4.c

./c4 check            > out_check.txt 2>&1 || true
./c4 board 7 6        > out_board76.txt
./c4 board 7 6 3      > out_board76rock.txt

# 小さい盤（置換表は 2^25 で統一）
: > out_solve_small.txt
for b in "5 4" "6 4" "7 4" "4 5" "5 5" "6 5" "4 6" "5 6" "6 6" "7 5"; do
  C4_TT=25 ./c4 solve $b >> out_solve_small.txt
  echo >> out_solve_small.txt
done
: > out_first_small.txt
for b in "5 4" "6 4" "7 4" "5 6"; do
  C4_TT=25 ./c4 first $b >> out_first_small.txt
  echo >> out_first_small.txt
done
: > out_rocks_small.txt
for b in "5 4" "6 4" "7 4" "4 5" "6 5" "5 6"; do
  C4_TT=25 ./c4 rocks $b >> out_rocks_small.txt
  echo >> out_rocks_small.txt
done
: > out_pv_small.txt
for b in "5 4" "6 4" "7 4" "6 6"; do
  C4_TT=25 ./c4 pv $b >> out_pv_small.txt
  echo >> out_pv_small.txt
done
C4_TT=22 ./c4 cmp 4 4    > out_cmp44.txt
C4_TT=22 ./c4 cmp 4 4 1 >> out_cmp44.txt

# 到達局面の数
: > out_count.txt
for b in "4 4" "5 4" "4 5" "4 6" "5 5"; do
  ./c4 count $b >> out_count.txt
  echo >> out_count.txt
done
C4_CNT=29 ./c4 count 6 4 >> out_count.txt || echo "6列×4段は表が足りなかった" >> out_count.txt

# 本家の盤（置換表は 2^27）
C4_TT=27 ./c4 solve 7 6 > out_solve76.txt
C4_TT=27 ./c4 pv 7 6    > out_pv76.txt
C4_TT=27 ./c4 first 7 6 > out_first76.txt
C4_TT=27 ./c4 rocks 7 6 > out_rocks76.txt
