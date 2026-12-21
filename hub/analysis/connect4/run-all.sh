#!/bin/sh
# 四目並べ解析：記事に載せた out_*.txt を全部作り直す。
#   sh run-all.sh
# 7列×6段の 4本（solve/first/rocks/pv）は合わせて数時間かかる。
set -e
cd "$(dirname "$0")"

gcc -O2 -Wall -o c4 c4.c

SMALL='4 4
5 4
6 4
7 4
4 5
5 5
6 5
7 5
4 6
5 6
6 6
4 7
5 7'

echo '== 検算 =='
./c4 check > out_check.txt 2>&1

echo '== 盤を数える =='
./c4 board 7 6   > out_board76.txt
./c4 board 7 6 3 > out_board76rock.txt

echo '== 小さい盤を読み切る =='
: > out_solve_small.txt
echo "$SMALL" | while read w h; do
  C4_TT=25 ./c4 solve "$w" "$h" >> out_solve_small.txt
  echo >> out_solve_small.txt
done

echo '== 小さい盤：最初の1手ごと =='
: > out_first_small.txt
for cfg in "5 4" "6 4" "7 4" "5 6"; do
  C4_TT=25 ./c4 first $cfg >> out_first_small.txt
  echo >> out_first_small.txt
done

echo '== 小さい盤：最善手順をたどる =='
: > out_pv_small.txt
for cfg in "5 4" "6 4" "7 4" "6 6"; do
  C4_TT=25 ./c4 pv $cfg >> out_pv_small.txt
  echo >> out_pv_small.txt
done

echo '== 小さい盤：いわの位置を総当たり =='
: > out_rocks_small.txt
echo "$SMALL" | while read w h; do
  C4_TT=25 ./c4 rocks "$w" "$h" >> out_rocks_small.txt
  echo >> out_rocks_small.txt
done

echo '== 到達できる局面を数える =='
: > out_count.txt
for cfg in "4 4" "5 4" "4 5" "4 6" "5 5" "6 4"; do
  ./c4 count $cfg >> out_count.txt
  echo >> out_count.txt
done

echo '== 枝刈りなしの素朴な読みと突き合わせ =='
: > out_cmp44.txt
./c4 cmp 4 4   >> out_cmp44.txt
./c4 cmp 4 4 1 >> out_cmp44.txt

echo '== 7列×6段（ここから長い） =='
C4_TT=27 ./c4 solve 7 6 > out_solve76.txt
C4_TT=27 ./c4 first 7 6 > out_first76.txt
C4_TT=27 ./c4 rocks 7 6 > out_rocks76.txt
C4_TT=27 ./c4 pv    7 6 > out_pv76.txt

echo '== ゲーム本体との突き合わせ・CPUの測定 =='
node crosscheck.cjs > out_crosscheck.txt 2>&1
node cpubench.cjs   > out_cpubench.txt   2>&1

echo '== 記事の数字と突き合わせ =='
python3 -I audit.py

echo 'done'
