#!/bin/sh
# 記事に載せた out_*.txt を作り直す。
#
#   sh run-all.sh
#
# 重いのは 7×7 の読み切り（5マスまで）と 8×8 で、どちらも何時間かかかる。
# 1マスめの読み切りは BLK_LIMIT 秒で打ち切る（既定 5400 秒＝90分）。
# 急ぐときは SKIP_SLOW=1 を付けると、重いものを飛ばす。
#
#   SKIP_SLOW=1 sh run-all.sh
set -e
cd "$(dirname "$0")"

gcc -O2 -Wall -o blokus blokus.c

echo '=== ピースを作る ==='
./blokus pieces 5 v > out_pieces.txt

echo '=== 盤に置ける場所の数 ==='
: > out_place.txt
for n in 5 6 7 8 11 14; do
  ./blokus place $n 5 >> out_place.txt
  echo >> out_place.txt
done

echo '=== スタート地点（ゲーム本体との照合用）==='
: > out_startpos.txt
for n in 5 6 7 8 11 14; do ./blokus startpos $n >> out_startpos.txt; done

echo '=== 両方のスタート地点を踏めるピース ==='
: > out_bothstart.txt
for n in 5 6 7 8 11 14; do ./blokus bothstart $n >> out_bothstart.txt; echo >> out_bothstart.txt; done

echo '=== 最初の1個の置きかたの数 ==='
: > out_firstcount.txt
for n in 5 6 7 8 11 14; do
  ./blokus firstcount $n 5 >> out_firstcount.txt
  echo >> out_firstcount.txt
done

echo '=== 真似っこが通じるか ==='
: > out_mirror.txt
for n in 5 6 7 8; do
  for mc in 3 4 5; do
    ./blokus mirror $n $mc >> out_mirror.txt
    ./blokus mirrorplay $n $mc | tail -2 >> out_mirror.txt
    echo >> out_mirror.txt
  done
done

echo '=== 読み切り（重い）==='
: > out_solve.txt
for n in 4 5 6 7 8; do
  gaveup=
  for mc in 1 2 3 4 5; do
    printf '%d×%d %dマスまで: ' "$n" "$n" "$mc" >> out_solve.txt
    # 同じ盤でピースを減らしても終わらなかったなら、増やせばもっと重い。試さない。
    if [ -n "$gaveup" ]; then echo '試していない' >> out_solve.txt; continue; fi
    if [ -n "$SKIP_SLOW" ] && [ "$n" -ge 7 ] && [ "$mc" -ge 4 ]; then
      echo '飛ばした' >> out_solve.txt
      continue
    fi
    out=$(timeout "${BLK_LIMIT:-5400}" env BLK_TT=27 ./blokus solve "$n" "$mc" 2>/dev/null | tail -2 | tr '\n' ' ')
    if [ -z "$out" ]; then echo '打ち切り' >> out_solve.txt; gaveup=1
    else echo "$out" >> out_solve.txt; fi
  done
done

echo '=== 最初に置くピースごとの最善 ==='
BLK_TT=24 ./blokus firstpiece 5 5 > out_firstpiece5.txt 2>/dev/null
BLK_TT=26 ./blokus firstpiece 6 5 > out_firstpiece6.txt 2>/dev/null

echo '=== 読み切った手順 ==='
BLK_TT=25 ./blokus pv 5 5 > out_pv5.txt 2>/dev/null

echo '=== ローカルルール「つけたし」 ==='
: > out_token.txt
for n in 5 6; do
  for mc in 3 4 5; do
    BLK_TT=26 timeout 7200 ./blokus tokencmp $n $mc >> out_token.txt 2>/dev/null \
      || echo "  $n×$n ${mc}マス 打ち切り" >> out_token.txt
  done
done

echo '=== 検算 ==='
./blokus check > out_check.txt 2>&1

echo '=== 記事の図を作り直す ==='
python3 -I make-figs.py

echo '=== 記事との照合 ==='
python3 -I audit.py

# ゲーム画面との照合と CPU の強さは、ブラウザが要るので別口。README.md を参照。
#   cd ../../public && python3 -m http.server 8807 &
#   node browser/crosscheck.cjs > /tmp/blk-log.json
#   python3 -I browser/compare.py /tmp/blk-log.json > out_crosscheck.txt
#   BLK_GAMES=24 node browser/bench.cjs > out_bench.txt
