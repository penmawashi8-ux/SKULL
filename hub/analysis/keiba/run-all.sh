#!/bin/sh
# 全部やり直す（4コアで5分ほど）
set -e; cd "$(dirname "$0")"; T=$(mktemp -d)
for f in race plan tie; do g++ -O3 -march=native -std=c++17 -pthread $f.cpp -o $T/$f; done
$T/race 1200000 > out_race.txt; $T/plan 1000000 > out_plan.txt; $T/tie 1600000 > out_tie.txt
python3 style.py "$@" > out_style.txt; python3 crosscheck.py 24000 "$@" > out_crosscheck.txt; rm -r $T
