#!/bin/sh
# 全部やり直す（重みは net.bin。学習からやり直すなら ./train 2 900 64 0.1 net.bin のあと、続きを 0.04 で900秒）。4並列で約13分
cd "$(dirname "$0")" || exit 1
gcc -O3 -march=native -ffast-math -o bg main.c -lm || exit 1; gcc -O3 -march=native -ffast-math -o dump dump.c -lm || exit 1
{ for i in 1 2 3 4; do echo "$i self 90"; done; for i in 5 6 7 8; do echo "$i race 60"; done; for k in s r b; do echo "9 plan 45 $k"; done
for r in "2 1" "3 1" "4 1" "5 1" "6 1" "3 2" "4 2" "5 2" "6 2" "4 3" "5 3" "6 3" "5 4" "6 4" "6 5"; do echo "11 open 100 $r 3"; done; } | xargs -P 4 -I{} sh -c './bg {}' | sort > out.txt
node crosscheck.cjs > out_crosscheck.txt; cat out_crosscheck.txt
