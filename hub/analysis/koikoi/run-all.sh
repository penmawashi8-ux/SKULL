#!/bin/sh
# すべての out_*.txt を作り直す（4並列でおよそ2分）。FMA を切るのは JS 版と小数の計算順までそろえるため
cd "$(dirname "$0")" && gcc -O3 -march=native -ffp-contract=off -Wall -Wno-misleading-indentation -o koikoi koikoi.c -lm || exit 1
{ echo "base 3000000 1 > out_base.txt"; echo "koi 3000000 2 > out_koi.txt"; echo "cards 2000000 3 > out_cards.txt"
  echo "styles 300000 4 > out_styles.txt"; echo "ktune 20000 13 > out_ktune.txt"; echo "rules 1000000 6 > out_rules.txt"
  echo "deal 60000000 5 > out_deal.txt"; for s in 7 8 9; do echo "mc 1500 $s 200 > mc$s.tmp"; done; } | xargs -P4 -I{} sh -c './koikoi {}'
cat mc7.tmp mc8.tmp mc9.tmp > out_mc.txt; rm mc?.tmp
{ echo "RULE=0,1,1 ./koikoi koi 1500000 21 > a.tmp"; echo "RULE=1,0,1 ./koikoi koi 1500000 22 > b.tmp"; echo "RULE=1,1,0 ./koikoi koi 1500000 23 > c.tmp"; } | xargs -P3 -I{} sh -c '{}'
for x in "a 花見・月見なし" "b こいこい返しなし" "c 7点2倍なし"; do set -- $x; echo "== $2"; grep 合計 $1.tmp; done > out_koirule.txt; rm ?.tmp
python3 exact.py > out_exact.txt
node crosscheck.cjs 3000 > out_crosscheck.txt
python3 make-article.py
cat out_exact.txt out_crosscheck.txt
