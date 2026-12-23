#!/bin/sh
# 全部やり直す（4コアで1時間半ほど。ほとんどが 6×6 と 4×8）。crosscheck は public/ を 127.0.0.1:8807 で開いておくこと。
set -e; cd "$(dirname "$0")"; T=$(mktemp -d)
for f in check six stars match rules; do g++ -O3 -march=native -std=c++17 -pthread $f.cpp -o $T/$f & done; wait
$T/check > out_check.txt
[ "$1" = quick ] || { $T/six 0; $T/six 1; } > out_six.txt
{ $T/match 20000 0 1; $T/match 20000 4 2; } > out_match.txt
{ $T/rules 4000 14 0 1; $T/rules 4000 14 4 2; } > out_rules.txt
sh site.sh $T/match > out_site.txt
node crosscheck.cjs 200 $T/match > out_crosscheck.txt
{ $T/stars 4 4 0; $T/stars 4 6 0; $T/stars 4 8 10626; } > out_stars.txt
rm -r $T
