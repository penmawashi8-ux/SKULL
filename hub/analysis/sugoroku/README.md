# sugoroku（すごろく）

先行研究（2026年12月に検索）
- Ciarcia, Insko "Limit cases and strategy in Chutes & Ladders" (2026) — https://arxiv.org/abs/2603.06695 （1人がゴールするまで平均39.5984回）
- Thanatipanonda, Zeilberger "A Multi-Computational Exploration of Some Games of Pure Chance" (2019) — https://arxiv.org/abs/1909.11546 （2人のとき先に振る人が勝つ割合 0.5087744562 と 0.5112590928）

- `su.hpp` … ルールと盤の作りかた（元は public/play/sugoroku/index.html）
- `race.cpp` … 席ごとの勝つ割合、首位と最下位の逆転、指示を抜いた盤
- `board.cpp` … 終わらない盤の数えあげ。canGoal と noLock がそろえば、どの局面からもゴールする道が残る
  （相手はみな、いまの相手の位置をよけて番を終えられる。その間に1人がゴールまで進める）
- `exact.cpp` … 指示のないコースの式での計算（検算）
- `crosscheck.cjs` … 公開しているページのプログラムをそのまま動かして照合
- 5人・6人は `node crosscheck.cjs 2500 77003 5,6`（種 77003・154006・231009）→ `out_many.txt`。始めた人を1番と数える
- `choose.cjs` … 「2個からえらぶ」で、選び方がどれだけ勝ちに効くか
- `make-article.py` … 出力から記事を作る。`--check` で食いちがいを見る。全部やり直すなら `sh run-all.sh`

## みんなのルールの検算

`node house-test.cjs 700`（約40秒）。公開しているページの本体と `house.js` の simulate の勝率・周回数の突き合わせ、でたらめなルールの組が必ず終わること、おかしなデータを捨てることを見る。
