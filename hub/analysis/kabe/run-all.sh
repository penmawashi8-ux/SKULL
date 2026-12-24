#!/bin/sh
# 全部やり直す。solve は約6分（4コア・メモリ12GB）、対局は4並列で約4分
cd "$(dirname "$0")" || exit 1
gcc -O3 -march=native -fopenmp -o solve solve.c || exit 1
{ for a in "3 0 0" "3 1 1" "3 2 2" "4 0 0" "4 1 1" "4 2 2" "4 3 3" "4 4 4"; do ./solve $a; done
for A in 0 1 2 3 4; do for B in 0 1 2 3 4; do ./solve 5 $A $B; done; done; ./solve 5 5 5; } | sort -u > out_solve.txt
{ node check.cjs moves 5 3 20000 & node check.cjs value 3 2 5000 & node check.cjs value 4 2 5000 & wait; for l in 1 2 3; do node check.cjs cpu 5 3 3000 $l & done; wait; } | sort > out_check.txt
for a in "- - 7" "- - 7 " "- - 9" "- - 9 " "- n 7" "- f 7" "- h 7" "- k 7" "- f 9" "- h 9" "- k 9" "- n 9"; do echo "$a"; done | xargs -P 4 -I{} sh -c 'node plan.cjs {} 55 25' | sort > out_plan.txt
