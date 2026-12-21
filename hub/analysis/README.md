# analysis

ブログの解析記事に出ている数字を出したプログラム。

記事に数字を書くときは、必ずここに計算を置いて、同じ数字が出ることを
確かめられるようにする。手で入れた数字や、出典のあいまいな数字は書かない。

| ディレクトリ | 記事 |
| --- | --- |
| `15puzzle/` | [8パズルの全181,440局面を数えた](../public/blog/15puzzle-complete-analysis.html) |
| `hitblow/` | [ヒットアンドブローは10回で必ず当たる](../public/blog/hitblow-complete-analysis.html) |
| `connect4/` | [四目並べを読み切る](../public/blog/connect4-complete-analysis.html) |

## 動かし方

Python 3 と numpy があれば動く。サイトのビルドからは呼ばれない。

```
python3 15puzzle/solve.py          # results.json を書き出す
python3 hitblow/solve.py           # 6通りすべて
python3 hitblow/solve.py 4 uniq    # 1通りだけ
HB_CAP=400 python3 hitblow/solve.py 5 rep   # 1場面で試す手を減らす
```

ゲーム側のルールを変えたときは、ここも合わせて直し、記事の数字を
取り直すこと。各 `solve.py` の冒頭に、どの実装に合わせてあるかを書いてある。
