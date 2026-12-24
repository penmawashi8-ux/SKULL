#!/bin/sh
# 全部やり直す（4コアで20分ほど。ほとんどが crosscheck）。crosscheck は public/ を 127.0.0.1:8807 で開いておくこと。
set -e; cd "$(dirname "$0")"; T=$(mktemp -d)
for f in match luck worth tan site; do g++ -O3 -march=native -std=c++17 -pthread $f.cpp -o $T/$f; done
$T/tan 300000 > out_tan.txt
$T/worth 1920000 4 > out_worth.txt
$T/luck 6400000 > out_luck.txt
$T/match 200000 6400 30 > out_match.txt
node crosscheck.cjs 1000 $T/site > out_crosscheck.txt
T2=$(node crosscheck.cjs 800 $T/site "12 12 12" | grep 画面); printf "== 差が2倍をこえた組み合わせだけ、別に打ち直し\n%s\n" "$T2" >> out_crosscheck.txt
rm -r $T
