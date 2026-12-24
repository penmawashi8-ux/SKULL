#!/bin/sh
# 全部やり直す（4コアで30〜40分）。crosscheck は public/ を 127.0.0.1:8807 で開いておくこと。
set -e; cd "$(dirname "$0")"; T=$(mktemp -d)
for f in paper luck worth hold two site; do g++ -O3 -march=native -std=c++17 -pthread $f.cpp -o $T/$f; done
$T/paper 40000 60 > out_paper.txt
$T/luck 960000 12800 > out_luck.txt
$T/worth 640000 4 > out_worth.txt
$T/hold 200000 2400 > out_hold.txt
$T/two 1000 > out_two.txt
node crosscheck.cjs 500 $T/site > out_crosscheck.txt
rm -r $T
