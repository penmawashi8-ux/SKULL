# bomb（BOMB）

先行研究（2026年12月に検索。どれも本文は開けず、公開されている概要・検索結果の要約で確認）
- Baffier, Suppakitpaisarn, Gragera "A bounds-driven analysis of 'Skull and Roses' cards game" (GPW 2013) — https://www.researchgate.net/publication/258994233
- Ditu（フローニンゲン大学の卒業研究）— https://fse.studenttheses.ub.rug.nl/33905/
- 爆弾を伏せる割合のつり合いを求めたものは見つからなかった

- `duel.cpp` … 2人戦を終わりから順に解く（CFR+）。画面と同じく、相手には枚数だけが見える
- `duelplay.cpp` … 解いた割合を、ゲームの進行（`bm.hpp`）で実際に戦わせる
- `export2.cpp` … 2人戦の答えを CPU の表の形にする
- `learn.cpp` … 3人以上の打ち方を自分どうしの対戦で学ぶ。`out_value.txt` は優勝の見込みの重み（`fit.cpp` が作る）
- `pack.py` … 表を小さくして `out_table.txt` と `bomb-game/src/lib/cpuTable.ts` に書き出す
- `match.cpp` / `stats.cpp` … 対戦の成績とようす
- `crosscheck.sh`（`crosscheck.mjs`）… ゲーム本体の gameStore.ts を動かして照合。bomb-game で npm install 済みのこと
- `make-article.py` … 出力から記事を作る。`--check` で食いちがいを見る。全部やり直すなら `sh run-all.sh`

学習（learn）は時間で打ち切るので、やり直すと表の数字は少し変わる。
