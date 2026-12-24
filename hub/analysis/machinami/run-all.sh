#!/bin/sh
# 全部やり直す。4並列で約2分。1行=1つの実験
cd "$(dirname "$0")" || exit 1
gcc -O3 -march=native -o machinami main.c -lm && gcc -O2 -o dump dump.c -lm || exit 1
cat <<'L' | awk '{print NR, $0}' | xargs -P 4 -I{} sh -c 'set -- {}; ./machinami "$@"' > out.txt
duel 25 2 0.25 2 1 6
duel 25 2 0.5 2 1 6
duel 25 2 0.75 2 1 6
duel 25 2 1.25 2 1 6
duel 25 2 1.5 2 1 6
duel 25 2 1 1 1 6
duel 25 1 1 0 1 6
duel 50 3 1 1 1 6
duel 50 3 1 2 1 6
seat 25 2 5
seat 25 2 6
seat 25 2 7
seat 25 3 6
seat 25 4 6
what 25
L
sort -o out.txt out.txt; node crosscheck.cjs 3000 > out_crosscheck.txt; cat out.txt out_crosscheck.txt
