# 宣伝ショート 99本（1080×1920・30fps・17〜25秒）

サイトの100本のうち、競馬ゲームだけは作っていない（ほかのゲームとは分けているため）。

動画は `video/`、投稿用の文章は `POSTS.md`。画面はすべて実際のゲームを動かして撮ったもの。

## 作り方

1. `python3 -m http.server 8891 -d hub/public` でゲームを配る。BOMB だけは `bomb-game` を組み立てて 8824 で配る
2. `python3 voice.py <作業> [ゲーム…]` 声（VOICEVOX エンジンを 50021 で起動しておく）
3. `node rec.cjs <ゲーム> <作業>/<ゲーム>` 録画。台本は下の表。謀略・ページワン・ぶたのしっぽ・ポコっとライトは、公開中のサイトを開いて録る
4. `node icons.cjs <アイコン>` 終わりのカード用のアイコン
5. `python3 compose.py <作業> <音> <アイコン> <出力> <ゲーム>` 組み立て（`SOUND=1` で音だけ）
6. `python3 sheet.py <作業> 一覧.png [ゲーム…]` 録画の見わたし

| 台本 | 中身 |
|---|---|
| `plays.cjs` | 最初の15本。全部の台本をここでまとめる |
| `plays-board.cjs` | 盤のゲーム（`lib/table.js` のもの）26本 |
| `plays-cards.cjs` | 札とサイコロ（`lib/cardtable.js` のもの）33本 |
| `plays-solo.cjs` | 1つずつ作りがちがうゲーム 20本 |
| `plays-ext.cjs` | 別に作った4本と大富豪 |
| `autoplay.cjs` | 盤と札のゲームを裏で何局も打ち、台詞に合う場面をさがして再現する |

台詞に合う場面は `hero` / `hero2`（条件の式）で選ぶ。録ったら `sheet.py` で、台詞と画面が合っているか必ず見る。

## 音の素材（リポジトリには入れない。素材だけの再配布が禁止のため）

| 使いどころ | 素材 |
|---|---|
| 声 | VOICEVOX:ずんだもん（クレジット必須） |
| 音楽 | 魔王魂 acoustic10 / acoustic27 / piano30 / neorock57 https://maou.audio/rule/ |
| 効果音 | 効果音ラボ https://soundeffect-lab.info/agreement/ |

音楽は1日5曲までしか落とせない。音量は -14 LUFS にそろえる。

## 数字の出どころ

動画と説明文に出る割合や手数は `hub/analysis/` の各ゲームの計算と、サイトの解析記事の数字。

## YouTube への自動投稿

- `video/` と `POSTS.md` に足して main に push すると、まだ出していない動画が全部、空いている時刻に予約される（`upload.py`）。1日3本、時刻は `auto.json` の `times`（日本時間）。
- YouTube の1日の上限で入りきらなかった分は、毎日 18:47 の回で続きから入る。
- 止めるときは `auto.json` の `enabled` を false。入れた予約は YouTube Studio で消す。
- 鍵は GitHub の Secrets の `YT_CLIENT_ID` `YT_CLIENT_SECRET` `YT_REFRESH_TOKEN`。範囲は `youtube.upload` と `youtube.readonly`。ファイルには書かない。
- どこまで出したかは、チャンネルの動画のタグ（`bgc-<名前>`）とタイトルで決める。タグを消したうえにタイトルも変えると、もう一度出てしまう。
- 動画を足すときは、`video/` に入れて `POSTS.md` に同じ形で書くだけ。
- 直したら `python3 upload_test.py`（にせの YouTube で試す）。
