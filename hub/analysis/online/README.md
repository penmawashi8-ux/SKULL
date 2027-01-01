# online

オンライン対戦を、ブラウザ2つで実際につないで確かめる。
ビルドのたびに走る `scripts/check-online.mjs` は名前が合っているかを見るだけなので、
オンライン対応のゲームを足したり直したりしたら、こちらも動かすこと。

```
npm i peer && node -e "require('peer').PeerServer({port:9000,path:'/',host:'127.0.0.1'})"
(cd hub/public && python3 -m http.server 8807)
node online-test.cjs blokus        # 部屋コード
node online-test.cjs blokus quick  # 野良マッチ
node online-test.cjs minishogi     # ミニ将棋。シャッフル配置で最後まで指す
node online-test.cjs koikoi        # 花札。2画面で3局を最後まで打つ
```

## 総点検（2026年12月）で使ったもの

- `finger.js` … ページに差しこむ「指」。押せそうな所をくじで選ぶ
- `live-robot.cjs` … 全ゲームを指のタップだけで遊ばせる。`cpu` / `pvp` / `online` / `quick`。`FAST=1` で演出を縮める
- `nasty.cjs` … いじわる試験。途中で抜ける、突然落ちる、3人目が来る、でたらめな通信、連打、再戦など
- `multi-online.cjs` … 多人数の4ゲームを、2〜4人の部屋で最後まで。全員の順位が同じかを見る
- `online-test.cjs` … 2画面で最後まで指し、盤が同じかを毎手見る。`LIVE=1` で公開中のサイト、`LAG=1500` で電波の悪い相手

手元で使うときは `BASE=http://127.0.0.1:8891/play/` と
`Q='&peerhost=127.0.0.1&peerport=9000&peerpath=/&peersecure=0'` を付ける。

### 見つかって直したもの

- 四目並べ：勝ちを決めた最後の1手が相手に届かず、負けた側が待ち続けた
- 大富豪：9戻しで渡した札の知らせを捨てていて、全員が止まった
- 海戦ゲーム：2人目がソナーを使うと「通信がずれました」で終わった
- 五目並べ：クラッシュマスの演出中に続けて置けて、番がずれた
- 7並べ：ほかの人がみんな抜けても、1人で最後まで続いた
- バックギャモン・海戦ゲーム：相手が抜けても、何も出ずに止まった
- 新しめの7本：オンラインで「もう一度あそぶ」を押すとメニューに戻った
- 共通：前の対局の結果が次の盤に出る、相手の画面が落ちても気づかない、入った側から勝手に盤を初期化できる
- 共通：満員の部屋に来た人・回線がつながらない人の画面が「つないでいます…」のまま変わらない

ほかの道具：`solo-win.cjs`（1人用のクリア画面）、`cpu-finish.cjs`（CPU戦を最後まで）、
`site-robot.cjs`（別の住所のゲームを押しまくる）、`bomb-online.cjs`（`LIVE=1` で公開中のBOMB）。

- `LIVE=1 X=20 node record-frames.cjs <bomb|coup|page-one|pig-tail|poko-light|keiba> <秒>` … 枠の中の6本を最後まで遊び、「あなたの記録」に1回だけ入るかを見る
- `node party.cjs <ゲーム> <秒>` … 合図の帯・表彰台・紙吹雪が出るかを見て、写真を撮る（手元の 8807 で）
- `LIVE=1 X=10 node record-tab.cjs <ゲーム> <秒>` … 別タブで開いた6本の結果が、記録に1回だけ入るかを見る
- `node old-rooms.cjs <buta|pageone> <ポート>` … 1日以上前の部屋だけが消えるかを見る
