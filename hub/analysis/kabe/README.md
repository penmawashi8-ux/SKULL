# kabe（かべで通せんぼ）

先行研究: Grant Slatton, Solving Quoridor https://grantslatton.com/solving-quoridor （5×5 は4枚まで後手の勝ち、5枚から先手の勝ち。形の数 2,532,560）

- `solve.c` … 小さい盤を最後まで解く。`./solve 広さ 先手のかべ 後手のかべ [書き出す局面の数]`。5×5の5枚ずつは約90秒
- `check.cjs` … ゲーム本体（`public/play/kabe/engine.js`）との照合。moves=できる手 / value=別の解きかたとの一致 / cpu=CPUの正解率
- `plan.cjs` … かべの使いかたにくせのあるCPUとの対局
- `duel.cjs` … CPUの強さどうしの対局
- `make-article.py` … 出力から記事を作る。`--check` で食いちがいを見る
- `sh run-all.sh` で全部やり直す
