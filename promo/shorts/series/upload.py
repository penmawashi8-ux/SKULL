#!/usr/bin/env python3
"""宣伝ショートを、YouTube の予約投稿に入れる。GitHub Actions（promo-shorts.yml）から動かす。

  python3 upload.py check   つなぎ先のチャンネルと、残りを表示するだけ
  python3 upload.py post    まだ出していない動画を全部、空いている時刻に1本ずつ予約する

順番と文章は POSTS.md、動画は video/。出す時刻は auto.json の times（日本時間）。
auto.json の enabled と channel がそろうまで投稿しない。
どこまで出したかはファイルに残さず、毎回チャンネルの動画を見て決める（印のタグ bgc-<名前> か、同じタイトル）。
だから、手で投稿したものや、途中で失敗したものがあっても、同じ動画を2回出さない。
"""
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

JST = timezone(timedelta(hours=9))
HERE = Path(__file__).resolve().parent
API = os.environ.get('YT_API', 'https://www.googleapis.com')
TOKEN = os.environ.get('YT_TOKEN_URL', 'https://oauth2.googleapis.com/token')
KEYS = ('YT_CLIENT_ID', 'YT_CLIENT_SECRET', 'YT_REFRESH_TOKEN')


class Stop(Exception):
    """そのまま画面に出せる、止まった理由"""


def say(text):
    print(text, flush=True)
    f = os.environ.get('GITHUB_STEP_SUMMARY')
    if f:
        with open(f, 'a', encoding='utf-8') as h:
            h.write(text + '\n\n')


def call(method, url, token=None, data=None, headers=None, timeout=60):
    h = dict(headers or {})
    if token:
        h['Authorization'] = 'Bearer ' + token
    req = urllib.request.Request(url, data=data, method=method, headers=h)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            body = r.read()
            return (json.loads(body) if body else {}), r.headers
    except urllib.error.HTTPError as e:
        raw = e.read().decode('utf-8', 'replace')
        try:
            err = json.loads(raw).get('error')
        except ValueError:
            err = None
        if isinstance(err, dict):
            reason = (err.get('errors') or [{}])[0].get('reason', '')
            raise Stop(f'YouTube に断られました（{e.code} {reason}）: {err.get("message", "")}') from None
        if err == 'invalid_grant':
            raise Stop('鍵 YT_REFRESH_TOKEN の期限が切れたか、取り消されています。取り直してください') from None
        if err in ('invalid_client', 'unauthorized_client'):
            raise Stop('YT_CLIENT_ID・YT_CLIENT_SECRET・YT_REFRESH_TOKEN の組み合わせが合っていません') from None
        raise Stop(f'通信に失敗しました（{e.code}）') from None


def posts():
    """POSTS.md を [{id, file, title, text}] にする"""
    out = []
    md = (HERE / 'POSTS.md').read_text(encoding='utf-8')
    for part in re.split(r'^## ', md, flags=re.M)[1:]:
        name = part.split('\n', 1)[0].strip()
        blocks = re.findall(r'^```\n(.*?)\n```', part, flags=re.S | re.M)
        if len(blocks) != 2:
            raise Stop(f'POSTS.md の {name} に、タイトルと説明文の2つがそろっていません')
        title, text = blocks[0].strip(), blocks[1].strip()
        file = HERE / 'video' / name
        if not file.exists():
            raise Stop(f'動画がありません: {name}')
        # YouTube の決まり: タイトル100字まで、説明文5000バイトまで、どちらも < > は使えない
        if not title or len(title) > 100 or len(text.encode()) > 5000 or re.search('[<>]', title + text):
            raise Stop(f'{name} のタイトルか説明文が、YouTube の決まりに合っていません')
        for credit in ('VOICEVOX:ずんだもん', '魔王魂', '効果音ラボ'):
            if credit not in text:
                raise Stop(f'{name} の説明文に「{credit}」がありません')
        out.append({'id': file.stem, 'file': file, 'title': title, 'text': text})
    if not out:
        raise Stop('POSTS.md に動画がありません')
    return out


def login():
    lack = [k for k in KEYS if not os.environ.get(k, '').strip()]
    if lack:
        raise Stop('GitHub の Secrets に鍵がありません: ' + '、'.join(lack))
    a, b, c = (os.environ[k].strip() for k in KEYS)
    body = urllib.parse.urlencode({'client_id': a, 'client_secret': b, 'refresh_token': c, 'grant_type': 'refresh_token'}).encode()
    res, _ = call('POST', TOKEN, data=body, headers={'Content-Type': 'application/x-www-form-urlencoded'})
    return res['access_token']


def channel(token):
    res, _ = call('GET', API + '/youtube/v3/channels?part=snippet,contentDetails&mine=true', token)
    if not res.get('items'):
        raise Stop('この鍵のアカウントには YouTube チャンネルがありません')
    c = res['items'][0]
    return c['id'], c['snippet']['title'], c['contentDetails']['relatedPlaylists']['uploads']


def uploaded(token, playlist):
    """チャンネルにある動画の、タグ・タイトル・予約の時刻（非公開も入る）"""
    ids, page = [], ''
    while True:
        q = urllib.parse.urlencode({'part': 'contentDetails', 'playlistId': playlist, 'maxResults': 50, **({'pageToken': page} if page else {})})
        try:
            res, _ = call('GET', f'{API}/youtube/v3/playlistItems?{q}', token)
        except Stop as e:
            if 'playlistNotFound' in str(e) and not ids:
                return set(), set(), set()   # まだ1本も出していないチャンネル
            raise
        ids += [i['contentDetails']['videoId'] for i in res.get('items', [])]
        page = res.get('nextPageToken', '')
        if not page:
            break
    tags, titles, taken = set(), set(), set()
    for i in range(0, len(ids), 50):
        q = urllib.parse.urlencode({'part': 'snippet,status', 'id': ','.join(ids[i:i + 50]), 'maxResults': 50})
        res, _ = call('GET', f'{API}/youtube/v3/videos?{q}', token)
        for v in res.get('items', []):
            tags |= set(v['snippet'].get('tags', []))
            titles.add(v['snippet']['title'].strip())
            st = v.get('status', {})
            if st.get('publishAt'):
                taken.add(when(st['publishAt']))
            elif st.get('privacyStatus', 'public') != 'public':
                say(f'公開にも予約にもなっていない動画があります: {v["snippet"]["title"]}')
    return tags, titles, taken


def when(text):
    return datetime.fromisoformat(text.replace('Z', '+00:00')).astimezone(JST).replace(second=0, microsecond=0)


def slots(times, taken, now):
    """空いている時刻を、近い順に出す。30分より近いものは、間に合わないので使わない"""
    day = now.astimezone(JST).date()
    while True:
        for t in sorted(times):
            h, m = map(int, t.split(':'))
            at = datetime(day.year, day.month, day.day, h, m, tzinfo=JST)
            if at > now + timedelta(minutes=30) and at not in taken:
                yield at
        day += timedelta(days=1)


def send(token, p, category, at):
    meta = {
        'snippet': {
            'title': p['title'], 'description': p['text'], 'categoryId': category, 'defaultLanguage': 'ja',
            'tags': ['ボードゲーム', 'ボドゲ', 'ブラウザゲーム', 'ボドゲ広場', 'bgc-' + p['id']],
        },
        # 予約は「非公開＋公開する時刻」で送る決まり
        'status': {'privacyStatus': 'private', 'publishAt': at.astimezone(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
                   'selfDeclaredMadeForKids': False},
    }
    video = p['file'].read_bytes()
    _, head = call('POST', API + '/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status', token,
                   json.dumps(meta).encode(), {'Content-Type': 'application/json; charset=UTF-8',
                                               'X-Upload-Content-Type': 'video/mp4', 'X-Upload-Content-Length': str(len(video))})
    # ここから先は、とちゅうで切れても送り直さない。届いていたら2本になるため。次の回に、チャンネルを見て決める
    res, _ = call('PUT', head['Location'], token, video, {'Content-Type': 'video/mp4'}, timeout=300)
    return res['id']


def confirm(token, sent):
    """受けつけられて、予約になったかを見る"""
    wait = float(os.environ.get('YT_WAIT', '20'))
    bad, left = [], dict(sent)
    for _ in range(6):
        time.sleep(wait)
        ids = list(left)
        for i in range(0, len(ids), 50):
            res, _h = call('GET', f'{API}/youtube/v3/videos?part=status&id={",".join(ids[i:i + 50])}', token)
            for v in res.get('items', []):
                st = v['status']
                if st.get('uploadStatus') in ('rejected', 'failed'):
                    bad.append(f'{left.pop(v["id"])}: {st.get("rejectionReason") or st.get("failureReason")}')
                elif st.get('uploadStatus') == 'processed':
                    title = left.pop(v['id'])
                    if not st.get('publishAt') and st.get('privacyStatus') != 'public':
                        bad.append(f'{title}: 予約になっていません')
        if not left:
            break
    if bad:
        raise Stop('YouTube Studio を見てください。' + ' ／ '.join(bad))
    say(f'{len(sent) - len(left)}本の予約を確かめました' + (f'（{len(left)}本は YouTube が処理中）' if left else ''))


def main(mode):
    conf = json.loads((HERE / 'auto.json').read_text(encoding='utf-8'))
    todo = posts()
    ready = conf['enabled'] and conf['channel']
    if mode == 'post' and not ready:
        say('自動投稿はまだ始めていません（auto.json の enabled と channel）')
        return
    token = login()
    cid, name, playlist = channel(token)
    say(f'つなぎ先のチャンネル: **{name}** （{cid}）')
    if mode == 'post' and cid != conf['channel']:
        raise Stop('決めたチャンネルとちがうので、投稿しません')
    tags, titles, taken = uploaded(token, playlist)
    left = [p for p in todo if 'bgc-' + p['id'] not in tags and p['title'] not in titles]
    say(f'投稿・予約ずみ {len(todo) - len(left)}本（うち、これから公開 {len(taken)}本） ／ 残り {len(left)}本')
    if not left:
        say('全部入れ終わりました。新しい動画を足すと、また始まります')
        return
    if mode != 'post':
        say(f'次の1本: {left[0]["title"]}')
        return
    sent, free = {}, slots(conf['times'], taken, datetime.now(timezone.utc))
    try:
        for p, at in zip(left, free):
            sent[send(token, p, conf['category'], at)] = p['title']
            say(f'{at:%m/%d %H:%M} に予約: {p["title"]}')
    except Stop as e:
        # 1日に送れる本数の上限。残りは、次の日の回で続きから入る
        if not re.search('quotaExceeded|uploadLimitExceeded|rateLimitExceeded', str(e)):
            raise
        say(f'今日送れる本数の上限になりました。残り {len(left) - len(sent)}本は、明日の回で続けます')
    if sent:
        confirm(token, sent)


if __name__ == '__main__':
    try:
        main(sys.argv[1] if len(sys.argv) > 1 else 'check')
    except (Stop, urllib.error.URLError, TimeoutError) as e:
        say(f'止まりました: {e}')
        sys.exit(1)
