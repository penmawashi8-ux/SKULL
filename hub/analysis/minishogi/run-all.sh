#!/bin/sh
# 全部やり直す。3並列で約1時間半。QUICK=1 なら1/10の時間で流れだけ確かめる
cd "$(dirname "$0")" || exit 1
gcc -O3 -march=native -o minishogi main.c -lm && gcc -O3 -march=native -o perft perft.c || exit 1
q() { [ -n "$QUICK" ] && echo $(($1 / 10 + 1)) || echo "$1"; }
j=0; run() { o=$1; m=$2; s=$(q "$3"); shift 3; : > "out_$o.txt"; for i in 1 2 3; do j=$((j + 1)); ./minishogi $j $m $s "$@" > "part_$i.txt" & done; wait; cat part_1.txt part_2.txt part_3.txt > "out_$o.txt"; rm part_?.txt; }
run self3a self 40 3 3 1; run self3b self 40 3 3 0
run setup setup 420 4 1
./minishogi 0 prove 25 1 0 3 > p0.txt & ./minishogi 0 prove 25 1 1 3 > p1.txt & ./minishogi 0 prove 25 1 2 3 > p2.txt & wait; cat p?.txt > out_prove.txt; rm p?.txt
python3 fair.py 1; run fair pick 500 4 1 fair.txt; sed -i "s/^pick/fair/" out_fair.txt; python3 fair.py
run self5a self 130 5 5 1; run self5b self 130 5 5 0
run first first 240 5 1
run self7a self 1500 7 7 1; run self7b self 1000 7 7 0
python3 sum.py
node stat.cjs > out_stat.txt; node crosscheck.cjs > out_crosscheck.txt; python3 make-article.py --check
