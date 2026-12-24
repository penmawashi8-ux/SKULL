#!/bin/sh
# 全部やり直す。4並列で約2分。1行=1つの実験（中身 秒 盤 離す 撃ちかた 置きかた）
cd "$(dirname "$0")" || exit 1
gcc -O3 -march=native -o kaisen main.c -lm || exit 1
cat <<'L' | awk '{print NR, $0}' | xargs -P 4 -I{} sh -c './kaisen {}' > out.txt
shots 10 8 0 0 0
shots 10 8 0 1 0
shots 10 8 0 2 0
shots 20 8 0 3 0
shots 60 8 0 4 0
shots 20 8 0 3 1
shots 20 8 0 3 2
shots 20 8 0 3 3
shots 20 8 1 3 0
shots 10 10 0 0 0
shots 10 10 0 1 0
shots 10 10 0 2 0
shots 30 10 0 3 0
shots 60 10 0 4 0
shots 30 10 0 3 1
shots 30 10 0 3 2
shots 30 10 0 3 3
first 15 8 0 3 0
first 15 8 0 3 1
first 8 8 0 0 0
duel 10 8 0 3 2
duel 8 8 0 2 1
map 10 8 0
L
sort -o out.txt out.txt; for a in "0 0" "5 0" "10 0" "15 0" "5 1"; do echo $a; done | xargs -P 4 -I{} sh -c "node sonar.cjs 24 {}" | sort > out_sonar.txt; node crosscheck.cjs > out_crosscheck.txt; cat out.txt out_crosscheck.txt
