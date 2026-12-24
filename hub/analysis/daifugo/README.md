# daifugo（大富豪）

先行研究
- 田頭・但馬・菊井「大貧民プログラムにおけるヒューリスティック戦略の評価」(2015) — https://ipsj.ixsq.nii.ac.jp/records/142573 （5人。強い札の温存は有効性が高くない）
- 坂田・大橋「大富豪におけるペア温存戦略基準の獲得」(2008) — https://ipsj.ixsq.nii.ac.jp/record/97691/files/IPSJ-GPWS2008010.pdf （弱い組は残し、強い組は崩す）
- 木谷・小野「2人単貧民の必勝判定とその拡張」 — https://www.kurims.kyoto-u.ac.jp/~kyodo/kokyuroku/contents/pdf/2088-04.pdf （1枚出しだけの2人用の必勝判定）
- 千里高校「二枚出しは強いのか＠大富豪」(2019年度) — https://osaka-senri-hs.net/ssh/images/r01_abstracts.pdf

ここで足したのは、強い札を手札何枚まで残すかの比較、ペアを崩す損、手札と席の運、ルールごとの差。

- `dai.hpp` … ルールと打ちかた。CPUはゲーム画面の写し
- `match.cpp` … 打ちかた・残す長さ・ルールを変えてCPU3人と対戦
- `worth.cpp` … 同じ局面で「出す」「パスして残す」をくらべる
- `luck.cpp` … 手札と席の運
- `tan.cpp` … 1枚出しだけの2人用。必勝判定を総当たりと照合し、最善手を数える
- `site.cpp` `crosscheck.cjs` … 本物のゲーム画面と平均順位を照合
- `make-article.py` … 出力から記事を作る。`--check` で食いちがいを見る。全部やり直すなら `sh run-all.sh`
