# sevens（7並べ）

先行研究
- 石川・藤田「7並べにおける行動戦略」(2018) — https://ipsj.ixsq.nii.ac.jp/records/186880 （4人・パス3回。評価値法がいちばん強い）
- 深川「後退解析を用いた完全情報七並べの解析」(2012) — https://www.alg.cei.uec.ac.jp/itohiro/Games/120308/120308-12.pdf
- 「二人一般化七並べの戦略」(2020) — https://www.ieice.org/iss/jpn/Publications/issposter_2020/data/pdf/ISS-P-027.pdf （2列の証明。本文は開けず、検索結果に出た要旨だけで確認）

ここで足したのは、止める回数・条件・時期の比較、席と7の枚数、2人の読み切り。

- `sev.hpp` … ルールと打ちかた。CPUはゲーム画面の写し
- `paper.cpp` … 2018年の論文の表A·1を打ち直す
- `hold.cpp` … 止める回数・条件・時期を変えてCPU3人と対戦（自分が先頭）
- `worth.cpp` … 同じ局面で「出す」「止める」をくらべる
- `luck.cpp` … 席・7の枚数・失格の連鎖
- `two.cpp` … 2人の読み切りと、「自分の列を優先」の検算
- `site.cpp` `crosscheck.cjs` … 本物のゲーム画面と平均順位を照合
- `make-article.py` … 出力から記事を作る。`--check` で食いちがいを見る。全部やり直すなら `sh run-all.sh`
