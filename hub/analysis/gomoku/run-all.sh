#!/bin/sh
# 全部やり直す（4コアで3時間ほど。ほとんどが必勝手順の計算と検算。メモリは10GB使う）。crosscheck は public/ を 127.0.0.1:8807 で開いておくこと。
# ./run-all.sh quick なら、必勝手順の計算をとばす。
set -e; cd "$(dirname "$0")"; T=$(mktemp -d)
for f in unit solve check match three; do g++ -O3 -march=native -std=c++17 -pthread $f.cpp -o $T/$f; done
$T/unit > out_unit.txt
$T/match 20000 1 > out_match.txt
{ $T/three 20000 6 1; $T/three 20000 6 2 3; } > out_three.txt
node crosscheck.cjs 400 $T/match > out_crosscheck.txt
if [ "$1" != quick ]; then
  export BITS=26 QP=100 DW=1 VL=300 T; L="0 1 2 3 4 5 12 13 14 15 16 24 25 26 27 36 37 38 48 49"
  printf '%s\n' $L | xargs -P4 -I{} sh -c 'DUMP=$T/p_{} $T/solve 1200 60 {} > $T/s_{}.txt'
  for w in $L; do cat $T/s_$w.txt; done > out_second.txt
  ls $T | sed -n 's/^p_//p' | xargs -P2 -I{} sh -c '$T/check $T/p_{} 60 {} > $T/c_{}.txt'
  cat $T/c_*.txt > out_check.txt
fi
rm -r $T
