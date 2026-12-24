# backgammon（バックギャモン）

- `bg.h` … ルールとネット（入力200・隠れ層64）。`train.c` … 自分どうしの対局だけで覚える（TD学習）。重みは `net.bin`
- `export.py` … `net.bin` をゲームの `public/play/backgammon/net.js` にする
- `main.c` … self=先手の勝率など / open=最初の出目ごとの手 / race=競走 / plan=くせのある作戦 / duel=重みどうしの対局
- `dump.c` / `crosscheck.cjs` … ゲーム本体の動かしかた・評価と、C版が同じかを見る。CPUの強さの順も出す
- `make-article.py` … 出力から記事を作る。`--check` で食いちがいを見る
- `sh run-all.sh` で全部やり直す（重みの学習は含まない）

先行研究: https://en.wikipedia.org/wiki/TD-Gammon 、 https://en.wikipedia.org/wiki/Backgammon_opening_theory 、 https://bkgm.com/openings/rollouts.html
