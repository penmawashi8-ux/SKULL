#!/bin/sh
# 全部やり直す（4コアで5分ほど）。crosscheck には Card リポジトリの page-one（npm install 済み）が要る。
set -e; cd "$(dirname "$0")"; T=$(mktemp -d); C=${1:-../../../../Card/page-one}
for f in match luck draw site; do g++ -O3 -march=native -std=c++17 -pthread $f.cpp -o $T/$f; done
$T/draw 16000000 > out_draw.txt
$T/luck 3200000 > out_luck.txt
$T/match 320000 12800 40 > out_match.txt
node crosscheck.cjs 15000 $T/site "$C" 3 > $T/3 & node crosscheck.cjs 15000 $T/site "$C" 4 > $T/4; wait
cat $T/3 $T/4 > out_crosscheck.txt; rm -r $T
node strong.cjs 40000 "$C" > out_strong.txt
rm -r $T
