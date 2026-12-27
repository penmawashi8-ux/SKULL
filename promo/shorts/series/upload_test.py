"""upload.py を、手元に立てたにせの YouTube で試す。python3 upload_test.py"""
import json
import os
import subprocess
import sys
import tempfile
import threading
import shutil
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE)); sys.dont_write_bytecode = True
import upload  # noqa: E402
S = {}


class H(BaseHTTPRequestHandler):
    def log_message(self, *a): pass

    def out(self, code, body, **head):
        self.send_response(code)
        for k, v in head.items(): self.send_header(k, v)
        self.end_headers(); self.wfile.write(json.dumps(body).encode())

    def body(self): return self.rfile.read(int(self.headers.get('Content-Length', 0)))

    def err(self, code, reason): self.out(code, {'error': {'message': reason, 'errors': [{'reason': reason}]}})

    def do_GET(self):
        u = urlparse(self.path); q = {k: v[0] for k, v in parse_qs(u.query).items()}
        assert self.headers['Authorization'] == 'Bearer T'
        if u.path.endswith('/channels'):
            return self.out(200, {'items': [{'id': 'UC1', 'snippet': {'title': '試験'}, 'contentDetails': {'relatedPlaylists': {'uploads': 'UU1'}}}]})
        if u.path.endswith('/playlistItems'):
            if S['empty404'] and not S['v']: return self.err(404, 'playlistNotFound')
            i = int(q.get('pageToken', 0)); ids = list(S['v'])
            return self.out(200, {'items': [{'contentDetails': {'videoId': x}} for x in ids[i:i + 3]], **({'nextPageToken': str(i + 3)} if i + 3 < len(ids) else {})})
        return self.out(200, {'items': [S['v'][x] for x in q['id'].split(',')]})

    def do_POST(self):
        b = self.body()
        if self.path == '/token':
            return self.out(400, {'error': S['tokenerr']}) if S['tokenerr'] else self.out(200, {'access_token': 'T'})
        if S['quota'] is not False and len(S['v']) >= S['quota']: return self.err(403, 'quotaExceeded')
        S['meta'] = json.loads(b); self.out(200, {}, Location=f'http://127.0.0.1:{PORT}/put')

    def do_PUT(self):
        b = self.body(); vid = f'v{len(S["v"])}'; S['bytes'] = len(b)
        S['v'][vid] = {'id': vid, 'snippet': S['meta']['snippet'], 'status': {'uploadStatus': 'processed', 'privacyStatus': 'private', **({} if S['lock'] else {'publishAt': S['meta']['status']['publishAt']})}}
        self.out(200, {'id': vid})


srv = HTTPServer(('127.0.0.1', 0), H); PORT = srv.server_port
threading.Thread(target=srv.serve_forever, daemon=True).start()
tmp = Path(tempfile.mkdtemp()); shutil.copytree(HERE, tmp / 's'); D = tmp / 's'


def run(mode, conf=True, chan='UC1', keys=True, keep=False, **st):
    if not keep: S.clear(); S.update(v={}, tokenerr='', quota=False, lock=False, empty404=False)
    S.update(st)
    (D / 'auto.json').write_text(json.dumps({'enabled': conf, 'channel': chan, 'category': '20', 'times': ['21:00', '12:00', '18:00']}))
    e = {**os.environ, 'YT_API': f'http://127.0.0.1:{PORT}', 'YT_TOKEN_URL': f'http://127.0.0.1:{PORT}/token', 'YT_WAIT': '0', 'no_proxy': '*'}
    for k in ('YT_CLIENT_ID', 'YT_CLIENT_SECRET', 'YT_REFRESH_TOKEN'): e[k] = 'himitsu\n' if keys else ''
    r = subprocess.run([sys.executable, str(D / 'upload.py'), mode], env=e, capture_output=True, text=True)
    assert 'Traceback' not in r.stderr, r.stderr
    assert 'himitsu' not in r.stdout
    return r.returncode, r.stdout


def ok(name, cond, r=''):
    print('○' if cond else '×', name)
    if not cond: print(r); sys.exit(1)


r = run('check', conf=False, chan=''); ok('見るだけでは投稿しない', r[0] == 0 and '試験' in r[1] and not S['v'], r)
r = run('post', conf=False); ok('始める前は投稿しない', r[0] == 0 and not S['v'], r)
r = run('post', chan='UC2'); ok('ちがうチャンネルには投稿しない', r[0] == 1 and not S['v'], r)
r = run('check', keys=False); ok('鍵が無いと分かる', r[0] == 1 and 'YT_CLIENT_ID' in r[1], r)
r = run('check', tokenerr='invalid_grant'); ok('鍵の期限切れが分かる', r[0] == 1 and '期限' in r[1], r)
n = len(list((D / 'video').glob('*.mp4')))
r = run('post', quota=4); ok('上限になったら、そこで止めて失敗にしない', r[0] == 0 and len(S['v']) == 4 and f'残り {n - 4}本は' in r[1], r)
r = run('post', keep=True, quota=False); ok('次の回で、残りを続きから入れる', r[0] == 0 and len(S['v']) == n, r)
at = [v['status']['publishAt'] for v in S['v'].values()]
jst = [upload.when(a) for a in at]
ok('同じ時刻に2本入らない・順番どおり', len(set(at)) == n and at == sorted(at))
ok('時刻は決めた3つだけ', {f'{x:%H:%M}' for x in jst} == {'12:00', '18:00', '21:00'}, jst)
ok('とちゅうに空きの日を作らない', (jst[-1].date() - jst[0].date()).days <= (n + 2) // 3)
size = (D / 'video' / 'kabe.mp4').stat().st_size
t = [v['snippet']['title'] for v in S['v'].values()]
ok('全部ちがう動画', len(set(t)) == n)
r = run('post', keep=True); ok('もう一度動いても増えない', r[0] == 0 and len(S['v']) == n and '入れ終わりました' in r[1], r)
r = run('post', lock=True); ok('予約にならなかったら失敗にする', r[0] == 1 and '予約になっていません' in r[1], r)
r = run('post', empty404=True, quota=1); ok('空のチャンネルでも動く', r[0] == 0 and len(S['v']) == 1 and S['bytes'] == size, r)
ok('すぐ公開では送らない', S['meta']['status']['privacyStatus'] == 'private')
v = {'x': {'snippet': {'title': t[0]}, 'status': {'privacyStatus': 'public'}}}
r = run('post', v=v, quota=2); ok('手で投稿したものは飛ばす', S['meta']['snippet']['title'] == t[1] and '公開にも予約にも' not in r[1], r)
now = upload.datetime(2026, 12, 27, 17, 40, tzinfo=upload.JST); g = upload.slots(['12:00', '18:00', '21:00'], {upload.datetime(2026, 12, 27, 21, 0, tzinfo=upload.JST)}, now)
ok('20分後は使わず、埋まった時刻も飛ばす', next(g) == upload.datetime(2026, 12, 28, 12, 0, tzinfo=upload.JST))
shutil.rmtree(tmp)
