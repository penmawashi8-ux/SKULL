# reversi（リバーシ）

先行研究
- Takizawa, Othello is Solved (2023) — https://arxiv.org/abs/2310.19387 （8×8は引き分け。ここでは解いていない）
- Feinstein (1993) — https://www.maths.nottingham.ac.uk/plp/pmzjff/Othello/6x6sol.html （6×6）
- 竹下・池田 (2015) — https://miyazaki-u.repo.nii.ac.jp/records/4739 （4×4〜4×10、6×6）

ここで足したのは、攻略の決まりの比較と「おかわりマス」の計算。

- `rev.hpp` … 盤と読み切り。全滅のときだけ空きマスを勝った側に足す（論文と同じ）
- `check.cpp` `six.cpp` … 論文・既知の手順数・素朴な読みとの照合
- `stars.cpp` … 星4つの置きかた全通り（4×6、4×8。最初に置ける4マスには出さない）
- `early.cpp` … 星のせいで、相手が一度も打たないうちに全滅する割合。中央4×4に星を出さない理由
- `saikyo.cjs` … CPU「最強」（ゲーム画面の readPick をそのまま使う）の強さと読みの検算
- `match.cpp` … 打ちかたどうしの対戦（先手と後手は半分ずつ）。CPUはゲーム画面の写し
- `site.sh` … サイトと同じく、人がいつも先手のときの勝率
- `rules.cpp` … 残り14マスの読み切りで、決まりごとの損を測る
- `crosscheck.cjs` … 本物のゲーム画面と勝率を照合
- `make-article.py` … 出力から記事を作る。`--check` で食いちがいを見る。全部やり直すなら `sh run-all.sh`
