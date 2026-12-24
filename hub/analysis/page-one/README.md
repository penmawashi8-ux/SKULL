# page-one（ページワン）

先行研究
- ページワンの勝ち方を計算したものは見つからなかった（2026年12月に検索）
- Gaur "How long is a game of Uno?" (2026) — https://arxiv.org/abs/2610.14076 （6章: 48通りの打ちかたの総当たり。いちばん多い色を指定する効果が最大）

ここで計算したのは、親のときの出しかた、引いた人を見る効果、AとK・ジョーカーを残す効果、手札の運、ルールごとの差。

- `po.hpp` … ルールと打ちかた。CPU は Card/page-one/src/lib/cpuAI.ts の写し
- `match.cpp` … 打ちかたとルールの比較
- `luck.cpp` … 手札の運とラウンドの長さ
- `draw.cpp` … 出せない確率と引く枚数の式を、実際に配って確かめる
- `site.cpp` `crosscheck.cjs` … 公開しているゲームのコードを動かして、勝つ割合と点を照合
- `strong.cjs` … CPU「つよい」の強さを、ゲームのコードで測る
- `make-article.py` … 出力から記事を作る。`--check` で食いちがいを見る。全部やり直すなら `sh run-all.sh`
