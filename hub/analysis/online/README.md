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
