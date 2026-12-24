# keiba（バーチャル競馬）

先行研究（2026年12月に検索）
- Hanyu, Ishii, Otani, Teramoto "Are Final Market Prices Sufficient for Information Aggregation?" (2025) — https://arxiv.org/abs/2509.14645 （JRA。最終オッズが高いほど平均の払い戻しが下がる）
- 実際の競馬の数字は public/blog/keiba-kaishuritsu-2025.html（このサイトの集計）から引いている

- `kb.hpp` … レースと馬券のしくみ（元は gamekeiba リポジトリの backend）
- `race.cpp` … 人気・★・脚質・オッズごとの集計 / `plan.cpp` … 買い方の比較 / `tie.cpp` … 馬番の有利不利（直す前と今）
- `style.py` … 運をなくしたときのゴールまでの秒数
- `crosscheck.py` … 公開しているゲームのコードを動かして照合。gamekeiba リポジトリが要る
- `make-article.py` … 出力から記事を作る。`--check` で食いちがいを見る。全部やり直すなら `sh run-all.sh`
