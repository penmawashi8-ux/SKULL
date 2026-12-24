# shimabiraki（しまびらき）

このサイトのオリジナルゲーム。同じルールの先行研究は無い。似たゲーム（カタン）の研究
- Szita, Chaslot, Spronck（2009）… https://link.springer.com/doi/10.1007/978-3-642-12993-3_3
- Deep Catan … https://www.lamsade.dauphine.fr/~cazenave/papers/DeepCatan.pdf

- ルールとCPUは、ゲーム本体の `public/play/shimabiraki/engine.js` をそのまま使う
- `sim.cjs` … duel（くせのあるCPUとの対戦）/ stat（番・めあて・はじめのマス）/ dump（check.py 用）
- `check.py` … 決まりだけを見て別に書いたルールで、対局を1手ずつたどり直す
- `make-article.py` … 出力から記事を作る。`--check` で食いちがいを見る
- `sh run-all.sh` で全部やり直す（4並列で約6分）
