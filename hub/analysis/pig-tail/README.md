# pig-tail（ぶたのしっぽ）

先行研究: 2026年12月に日本語と英語で検索したが、解析した論文や記録は見つからなかった。

- `bt.hpp` … ルールと打ちかた。CPU は Card リポジトリ buta/src/lib/cpuAI.ts の写し（OLDHARD は直す前の「強い」、best() がいまの「強い」）
- `match.cpp` … 打ちかたの比較。`match 70000` と、先を試す打ち手の `match read 400`
- `exact.cpp` … めくるだけのときに山を引き取る回数の平均を正確に出す（検算）
- `crosscheck.cjs` … 公開しているゲームのコードを動かして照合。Card リポジトリ（buta で npm install 済み）が要る
- `make-article.py` … 出力から記事を作る。`--check` で食いちがいを見る。全部やり直すなら `sh run-all.sh`
