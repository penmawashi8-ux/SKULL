# 宣伝ショート 15本（1080×1920・30fps・19〜25秒）

動画は `video/`、投稿用の文章は `POSTS.md`。画面はすべて実際のゲームを動かして撮ったもの。

## 作り方

1. `python3 -m http.server 8891 -d hub/public` でゲームを配る。BOMB だけは `bomb-game` を組み立てて 8824 で配る
2. `python3 voice.py <作業> [ゲーム…]` 声（VOICEVOX エンジンを 50021 で起動しておく）
3. `node rec.cjs <ゲーム> <作業>/<ゲーム>` 録画。台本と局面は `plays.cjs`
4. `node icons.cjs <アイコン>` 終わりのカード用のアイコン
5. `python3 compose.py <作業> <音> <アイコン> <出力> <ゲーム>` 組み立て（`SOUND=1` で音だけ）
6. `python3 sheet.py <作業> 一覧.png [ゲーム…]` 録画の見わたし

## 音の素材（リポジトリには入れない。素材だけの再配布が禁止のため）

| 使いどころ | 素材 |
|---|---|
| 声 | VOICEVOX:ずんだもん（クレジット必須） |
| 音楽 | 魔王魂 acoustic10 / acoustic27 / piano30 / neorock57 https://maou.audio/rule/ |
| 効果音 | 効果音ラボ https://soundeffect-lab.info/agreement/ |

音楽は1日5曲までしか落とせない。音量は -14 LUFS にそろえる。

## 数字の出どころ

動画に出る割合や手数は `hub/analysis/` の各ゲームの計算と、サイトの解析記事の数字。
