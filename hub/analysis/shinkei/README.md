# shinkei（神経衰弱）

先行研究: Zwick & Paterson, The Memory Game (1991/1993) — https://wrap.warwick.ac.uk/60875/
2人・完全記憶・組数の差を最大にする最善手はこの論文で証明済み。野田 (2001–2003)、篠田 (2008)、荒川 (2022) も参照。
ここで足したのは、泥棒セブン入りの計算と、サイトのCPUと同じ忘れかたをする場合の実験。

- `solve.py` … 分数で厳密に解く。`check-paper.py` で論文の Table 1・2 と照合
- `play.py` `main.py` `seven.py` … 打ちかたの比較、泥棒セブン
- `brute.py` … 札のならびを全部持つ、独立した検算（2・3組）
- `sim.cjs` … 忘れる場合。`crosscheck.cjs` で本物のゲーム画面と勝率を照合
- `make-article.py` … 出力から記事を作る。`--check` で食いちがいを見る。全部やり直すなら `sh run-all.sh`
