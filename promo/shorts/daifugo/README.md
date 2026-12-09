# 大富豪のショート動画

`daifugo-short.mp4` — 1080×1920 / 約38秒 / H.264 + AAC / 約5.7MB。
YouTube ショート、TikTok、X のどれにもそのまま上げられる。

| 秒 | 中身 |
| --- | --- |
| 0.0–2.3 | フック「大富豪の ローカルルール 何種類 知ってる？」 |
| 2.3–4.7 | 「44種」カウントアップ →「ぜんぶONにして、1戦。」 |
| 4.7–28.7 | **実機の録画**。全ルールONで1戦まるごと（0.69倍速）＋テロップ8枚 |
| 28.7–33.7 | 44種の名前が順に埋まっていく →「44種、全部入り」 |
| 33.7–37.9 | エンドカード（boardgamecat.com） |

真ん中は合成でも再現でもなく、`/play/daifugo/` を Playwright で実際に動かした
録画。テロップの文言は、そのとき画面に出ていた帯（`banners.json`）に合わせてある。

## 作り直す

```sh
cd hub && npm run build          # dist が要る
cd ../promo/shorts/daifugo
./build.sh                       # → daifugo-short.mp4 / cover.png
```

numpy が入っていない環境では venv を作って渡す:

```sh
python3.12 -m venv --system-site-packages .venv
.venv/bin/pip install numpy
PY=.venv/bin/python ./build.sh
```

必要なもの: `ffmpeg` / `node` + Playwright(chromium) / Python 3.12 + PIL + numpy。

| ファイル | 役割 |
| --- | --- |
| `record.cjs` | 全ルールONの1戦を録画し、帯の切り替わりを `banners.json` に残す |
| `frames.py` | 前後のカード・ルール一覧・背景・テロップを PIL で描く |
| `audio.py` | BGMと効果音を numpy で合成する（音源ファイルは使わない） |
| `compose.py` | ffmpeg で全部つなぐ |
| `build.sh` | 上を順に回す |

`seed=11` 固定。革命・Jバック・8切り・5飛び・7渡し・10捨て・しばり・
Qボンバーが1戦の中で出る並びを、1〜24 を回して選んだもの。録画の開始位置は
毎回わずかにずれるので、`compose.py` が `banners.json` の最初の帯を見て
合わせ直す。

BGMは numpy で波形から合成しているので、権利関係で引っかかるものは入っていない。
音量は YouTube の基準に合わせて −14 LUFS 付近へそろえてある。

## 投稿文（案）

タイトル（どれか）

- 大富豪のローカルルール、44種ぜんぶONで1戦やってみた
- 【カオス】ローカルルール44種ぜんぶONの大富豪
- 革命・Jバック・2桁封じが同時に起きる大富豪

説明文

```
ローカルルールを44種そろえた大富豪を、ぜんぶONにして1戦やってみました。
革命・8切り・Jバック・しばり・7渡し・クイーンボンバー…全部同時に効きます。

無料・登録なし・ブラウザですぐ遊べます。
https://boardgamecat.com/games/daifugo

ルールは1つずつON/OFFできるので、いつもの大富豪の形にも寄せられます。
自分で効果を組み合わせたオリジナルルールも作れます。

#大富豪 #大貧民 #トランプ #ボードゲーム #ブラウザゲーム #暇つぶし #ボドゲ広場
```

`cover.png` はサムネイル用（本編2.3秒あたりの「44種」のところ）。
