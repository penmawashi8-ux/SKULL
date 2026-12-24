#!/bin/sh
# 全部やり直す（4コアで7分ほど）。--learn を付けると CPU の表も作り直す
set -e; cd "$(dirname "$0")"; T=$(mktemp -d)
for f in duel duelplay export2 learn match stats fit; do g++ -O3 -march=native -std=c++17 -pthread $f.cpp -o $T/$f; done
if [ "$1" = "--learn" ]; then
  $T/export2 3000 > $T/t2; $T/learn 3 55 33 > $T/t3 & $T/learn 4 60 34 s > $T/t4 & $T/learn 5 60 35 s > $T/t5 & $T/learn 6 60 36 s > $T/t6 & wait
  cat $T/t[2-6] > $T/all; python3 pack.py $T/all 5
fi
$T/duel 10000 > out_duel.txt; $T/match out_table.txt 200000 > out_match.txt; $T/stats out_table.txt 100000 > out_stats.txt; $T/duelplay 5000 200000 out_table.txt > out_duelplay.txt
sh crosscheck.sh 8000 > out_crosscheck.txt; rm -r $T
