# coup（謀略）

先行研究（2026年12月に検索）
- Keane, Keyser, Kedziora "Strategy Masking" (2025) — https://arxiv.org/abs/2501.05501 （Coup の3人戦。うそを減らしても勝率はほぼ変わらず、増やすと下がる）
- Huynh "CoupVisor" (2026) — https://arxiv.org/abs/2608.15868 （宣言が本当かの確率と、疑うかの助言）
- シンシナティ大学の学位論文 "Deep Reinforcement Learning in the Imperfect-Information Game Coup" は検索結果で存在を見ただけで、本文は読めていない

ここで計算したのは、人数ごとのうその損得、疑いかた、残り1枚どうしの一騎打ちのつり合い（近似）。

- `duel.cpp` … 一騎打ちのつり合い（モンテカルロCFR）と、弱点をねらう相手での確認、手計算との検算
- `duel_sum.py` … 捨て札15通りを、出やすさで重みをつけてまとめる
- `cp.hpp` … 2〜6人のルールと打ちかた。CPU は Coup/lib/cpu-ai.ts の写し（site=2 は直す前）
- `match.cpp` … 打ちかたの比較
- `site.cpp` `crosscheck.cjs` … 公開しているゲームのコードを動かして照合。直す前のCPUは Coup の 94aa2e5 の lib で確かめた
- `make-article.py` … 出力から記事を作る。`--check` で食いちがいを見る。全部やり直すなら `sh run-all.sh`

終わらない勝負: うそをつかない人どうしが同じ手をくり返すと終わらないことがある（6人のCPU相手で0.1%ほど）。負けに数えた。
