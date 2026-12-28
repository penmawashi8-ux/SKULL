#!/bin/sh
# 全部やり直す（4コアで3分ほど）
set -e; cd "$(dirname "$0")"; T=$(mktemp -d)
for f in race board; do g++ -O2 -std=c++17 -pthread $f.cpp -o $T/$f; done; g++ -O2 exact.cpp -o $T/exact
$T/exact > out_exact.txt; $T/race 1000000 > out_race.txt; $T/board 40000000 > out_board.txt
for i in 1 2 3; do node crosscheck.cjs 5000 $((i * 1000003)) > $T/c$i & done; wait
for i in 1 2 3; do node crosscheck.cjs 2500 $((i * 77003)) 5,6 > $T/m$i & done; wait; sort $T/m1 $T/m2 $T/m3 > out_many.txt
node choose.cjs 10000 > out_choose.txt
cat $T/c1 $T/c2 $T/c3 > out_crosscheck.txt; rm -r $T
