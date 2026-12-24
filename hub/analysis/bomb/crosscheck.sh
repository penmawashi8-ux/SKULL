#!/bin/sh
# 検算: ゲーム本体の gameStore.ts をそのまま動かして、強気な人（いつもりんごを置き、全部の枚数を言う）と戦わせる。
# match.cpp の「強気」と同じ打ち方なので、優勝率が合うはず。  sh crosscheck.sh 試合数
set -e; cd "$(dirname "$0")"; G=../../../bomb-game; T=$(mktemp -d); node $G/node_modules/.bin/rolldown $G/src/store/gameStore.ts --file $T/store.mjs --format esm --platform node --transform.define import.meta.env.VITE_SUPABASE_URL:undefined --transform.define import.meta.env.VITE_SUPABASE_ANON_KEY:undefined > /dev/null
for d in normal hard; do for n in 2 3 4 5 6; do echo "$d $n"; done; done | xargs -P 4 -L 1 node crosscheck.mjs $T/store.mjs $1 | sort; rm -r $T
