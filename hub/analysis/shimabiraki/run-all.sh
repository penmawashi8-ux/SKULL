#!/bin/sh
# 全部やり直す。4並列で約6分。1行=1つの実験
cd "$(dirname "$0")" || exit 1
cat <<'L' | awk '{print NR, $0}' | xargs -P 4 -I{} sh -c 'node sim.cjs {}' > out.txt
stat 150 20 2
stat 110 20 3
stat 110 20 4
duel 90 20 2:m 2:a
duel 90 20 2:b 2:a
duel 90 20 2:m 2:b
duel 90 20 2: 2:m
duel 90 20 2: 2:g
duel 90 20 2: 2:v
duel 90 20 2: 2:s
duel 60 20 2: 1:
duel 40 20 1: 0:
stat 150 20 2
L
sort -o out.txt out.txt
for p in 2 3 4; do node sim.cjs $p dump 99 20 $p | python3 check.py & done > out_check.txt; wait; cat out_check.txt
