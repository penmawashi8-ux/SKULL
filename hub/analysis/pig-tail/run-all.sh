#!/bin/sh
# 全部やり直す（4コアで2分ほど）
set -e; cd "$(dirname "$0")"; T=$(mktemp -d)
g++ -O2 -std=c++17 -pthread match.cpp -o $T/match; g++ -O2 exact.cpp -o $T/exact
$T/exact > out_exact.txt; $T/match 70000 > out_match.txt; $T/match read 400 > out_read.txt
node crosscheck.cjs 2000 "$@" > out_crosscheck.txt; rm -r $T
