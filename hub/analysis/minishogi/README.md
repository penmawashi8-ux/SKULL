# minishogi（ミニ将棋・5五将棋）

ルールは5五将棋の一般的な決まり（同じ局面4回は後手の勝ち、王手をかけ続けたらかけた側の負け）。

先行研究
- ルール … https://en.wikipedia.org/wiki/Minishogi
- 後手有利の実験（2022、JISE 38, 591-603）
- やねうら王の作者の記事（2026/01/05）… http://yaneuraou.yaneu.com/2026/01/05/the-end-of-55-shogi/ 後手の勝率約9割、1手目14通り中6通りは後手勝ちの証明。検索結果の抜粋で読んだ

ここで足したのは、読む深さと先後の有利、浅い読みでの1手目の良し悪し、うしろの1段を並べかえた120通りの公平さと必勝の並び。

- `ms.h` … ルールと探索。`main.c` … self自己対局 / first1手目 / setup並べ方 / pick選び直し / prove詰みの読み切り
- `perft.c` `verify.py` … 指せる手の検算。verify.py は pyffish（Fairy-Stockfish）と比べる。打ち歩詰めは相手の道具が手の一覧に残す作りなので、比べる側で除く
- `crosscheck.cjs` … ゲームの engine.js との照合と、CPUの強さの順。`stat.cjs` … 手数・持ち駒・王手の割合
- `fair.py` … 五分に近い並べ方を、別の種の対局で選び直す（`fair-list.txt` をゲームが使う）
- `make-article.py` … 出力から記事を作る。`--check` で食いちがいを見る
- `sh run-all.sh` で全部やり直す（3並列で約1時間半）
