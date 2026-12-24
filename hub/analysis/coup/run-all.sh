#!/bin/sh
# 全部やり直す（4コアで12分ほど）。crosscheck には Coup リポジトリ（npm install 済み）が要る。duel は秒数で区切るので、数字は毎回少し動く。
set -e; cd "$(dirname "$0")"; T=$(mktemp -d); C=$(cd "${1:-../../../../Coup}" && pwd)
for f in match site duel; do g++ -O2 -std=c++17 -pthread $f.cpp -o $T/$f; done
$T/match 100000 > out_match.txt
for x in "0 4" "1 1" "2 3"; do $T/duel 1 $x 0 1 t; done > out_check.txt
for a in 0 1 2 3 4; do for b in $(seq $a 4); do echo "60 $a $b 0"; echo "20 $a $b 1"; echo "20 $a $b 2"; done; done | xargs -P 4 -L 1 sh -c '$0 $1 $2 $3 $4 > '$T'/d$2$3$4' $T/duel
cat $T/d* > out_duel.txt
mkdir -p $T/old/lib; ln -s "$C/node_modules" $T/old/node_modules
for f in game-engine cpu-ai; do git -C "$C" show 94aa2e5:lib/$f.ts > $T/old/lib/$f.ts; done
node crosscheck.cjs 12000 $T/site "$C" > $T/1 & node crosscheck.cjs 12000 $T/site $T/old $T/old/lib/cpu-ai.ts 2 > $T/2; wait
cat $T/1 $T/2 > out_crosscheck.txt; rm -r $T
