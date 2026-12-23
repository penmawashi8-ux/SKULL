#!/bin/sh
# 全部やり直す（4コアで4分ほど）。crosscheck は public/ を 127.0.0.1:8807 で開いておくこと。
set -e; cd "$(dirname "$0")"
python3 check-paper.py > out_paper.txt & python3 main.py > out_main.txt & python3 seven.py > out_seven.txt & python3 brute.py > out_brute.txt & wait
T=$(mktemp -d); for i in 0 1 2 3; do node sim.cjs 100000 2 $i > $T/$i & done; wait; sort $T/* > out_sim.txt; rm -r $T
node crosscheck.cjs 500 > out_crosscheck.txt
python3 make-article.py
