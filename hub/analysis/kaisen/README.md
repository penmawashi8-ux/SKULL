# kaisen（海戦ゲーム）

- `ks.h` / `main.c` … 4つの撃ちかた、かくしかた、先に撃つ人の勝率、船がいる確率の地図
- `sonar.cjs` … ソナー（当サイトのルール）を使う人と使わない人の対戦。ルールは `public/play/kaisen/engine.js`
- `dump.c` / `crosscheck.cjs` … ゲーム本体の「置ける場所の数えかた」と C 版が、全部のマスで同じかを見る
- `make-article.py` … 出力から記事を作る。`--check` で食いちがいを見る
- `sh run-all.sh` で全部やり直す（4並列で約4分）

先行研究: https://pubsonline.informs.org/do/10.1287/LYTX.2015.01.14/full/ 、 https://arxiv.org/abs/2004.07354
