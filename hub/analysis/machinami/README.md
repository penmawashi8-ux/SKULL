# machinami（まちなみタイル）

このサイトのオリジナルゲーム。同じルールの先行研究は無い。似たゲーム（カルカソンヌ）の研究
- Heyden（2009, マーストリヒト大学）… https://project.dke.maastrichtuniversity.nl/games/files/msc/MasterThesisCarcassonne.pdf
- arXiv 2009.12974 … https://arxiv.org/pdf/2009.12974

- `machi.h` … ルールとCPU（0でたらめ 1取るだけ 2渡さない 3渡さない＋次に来る1枚の平均）
- `main.c` … duel 2人の対戦 / seat 置く順番 / what 閉じたものの内訳と「あと1枚」
- `dump.c` `crosscheck.cjs` … ゲームの engine.js と1手ずつ照合し、CPUの強さの順も見る
- `make-article.py` … 出力から記事を作る。`--check` で食いちがいを見る
- `sh run-all.sh` で全部やり直す（4並列で約2分）
