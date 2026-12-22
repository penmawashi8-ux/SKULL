#!/bin/sh
# 記事に出ている数字を全部作り直す。scipy の入った Python を PY で渡す。
# 使い方: PY=/path/to/venv/bin/python sh run-all.sh
set -e
cd "$(dirname "$0")"
PY=${PY:-python3}
gcc -O3 -march=native -Wall -o obake obake.c -lpthread -lm
$PY verify-lp.py 1 40 > out_verify.txt
{ for x in "3 3 25" "4 4 25" "5 5 13" "6 6 13"; do set -- $x; echo "== $1x$2"; ./obake stats $1 $2 $3 100; done; } > out_stats.txt
{ for x in "4 4 25" "6 6 13"; do set -- $x; echo "== $1x$2"; ./obake bluff $1 $2 $3 4; ./obake bluff $1 $2 $3 100; done; } > out_bluff.txt
{ echo "走るほうが赤の割合 0/12〜12/12 での値（4手・100手）"
  for t in 4 100; do for r in 0 1 2 3 4 5 6 7 8 9 10 11 12; do echo "3 24 23 31 $(awk "BEGIN{print $r/12}") 0.5"; done | ./obake vals 6 6 13 $t | tr '\n' ' '; echo; done; } > out_example.txt
{ for x in "3 3 25 100" "4 4 25 100" "6 6 13 240"; do set -- $x; echo "== $1x$2 $4手"; ./obake bound $1 $2 $3 $4; done; } > out_bound.txt
node browser/crosscheck.cjs > /tmp/obake-log.json; python3 browser/compare.py /tmp/obake-log.json > out_crosscheck.txt; rm -f /tmp/obake-log.json
T=$(mktemp -d); i=0
for x in "t 1 0 400" "t 2 1 400" "t 3 2 400" "s 1 0 200" "s 2 1 200" "s 3 2 100" "l 1 0 200" "l 2 1 200" "l 3 2 100"; do
  i=$((i+1)); node browser/bench.cjs $x > $T/$i & [ $((i % 3)) = 0 ] && wait
done; wait; cat $T/* > out_bench.txt; rm -r $T
python3 make-article.py
