# gomoku（五目並べ）

先行研究
- Allis, van den Herik, Huntjens, Go-Moku and Threat-Space Search — https://www.renju.se/rif/proof/Go-Moku.pdf （15×15は先手必勝）
- Allis, Searching for Solutions (1994) — https://project.dke.maastrichtuniversity.nl/games/files/phd/SearchingForSolutions.pdf
- Hsu, Ko, Hsueh, Wu (2018) 8×8以下は引き分け — https://en.wikipedia.org/wiki/M,n,k-game のまとめで確認（原論文は未読）
- 神保 (2014) 数理解析研究所講究録1915 — 小さい盤は引き分けだろうという予想と研究計画

11×11の答えは見つからなかった。ここで足したのは、11×11の一部の証明、三の止めかた、CPU戦、クラッシュマス。

- `gomo.hpp` … 盤と、四の連続（VCF）の読み
- `solve.cpp` … 証明数探索。`DUMP=ファイル` で黒の手の表を書き出す
- `check.cpp` … 書き出した表を、別に書いた素朴なプログラムで確かめる
- `prove.py` … 詰まった局面を細かく分けて解く。真ん中の近くで試したが解けなかった（`out_prove_pilot.txt`。記事の「さらに1時間」）
- `unit.cpp` … 五・四の表の検算
- `play.hpp` `match.cpp` … 打ちかたどうしの対戦。CPUはゲーム画面の写し
- `three.cpp` … 三はどちら側を止めるか
- `crosscheck.cjs` … 本物のゲーム画面と勝率を照合
- `make-article.py` … 出力から記事を作る。`--check` で食いちがいを見る。全部やり直すなら `sh run-all.sh`
