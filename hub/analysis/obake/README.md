# obake（おばけ合戦＝ガイスターと同じ決まり）

両者とも青1・赤1だけの「最後の4個」を、正体が隠れたまま解く。
解きかたは `obake.c` の冒頭に書いてある（見込みの格子と凹包）。

| コマンド | 内容 |
| --- | --- |
| `obake solve W H G T` | T手で引き分け、として開始局面の値を追う |
| `obake stats W H G T` | 見えかた4通りの平均 |
| `obake bluff W H G T` | すみへ走る1個が赤である割合ごとの平均 |
| `obake bound W H G T` | 手数の上限なしの値をはさみうちにする（6×6・G=13 で約2分） |
| `obake vals W H G T` | 標準入力の局面の値。verify-lp.py と compare.py が使う |

- `verify-lp.py` … 線形計画での独立した検算（scipy が要る）
- `browser/crosscheck.cjs` → `browser/compare.py` … ゲームの `cpu.js` との照合。CPUが正体を盗み見ていないかも見る
- `browser/bench.cjs` … CPUの強さ
- `make-article.py` … `out_*.txt` から記事の本文と図を作る。`--check` で食いちがいを見る
- 全部やり直すなら `PY=scipyの入ったpython sh run-all.sh`（6分ほど）。そのあと `npm run blog:sync`

オンライン対戦の確認は `../online/` にある。
