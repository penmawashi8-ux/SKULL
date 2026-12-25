#!/usr/bin/env python3
"""台本を読み上げて、場面ごとの秒数を書く。VOICEVOX を 127.0.0.1:50021 で動かしておく。
  python3 voice.py <作業フォルダ> [ゲーム…]"""
import json, os, subprocess, sys, urllib.parse, urllib.request, wave
from concurrent.futures import ThreadPoolExecutor
B = 'http://127.0.0.1:50021'; SP = 3          # ずんだもん（ノーマル）
CTA = '『ボドゲ広場』で、今すぐ無料！ 登録なしで、遊べるのだ！'
def post(u, d=b'', h={}): return urllib.request.urlopen(urllib.request.Request(B + u, d, h, method='POST')).read()
def say(t, out):
    q = json.loads(post('/audio_query?speaker=%d&text=%s' % (SP, urllib.parse.quote(t.replace('『', '').replace('』', '')))))
    q.update(speedScale=1.3, prePhonemeLength=.03, postPhonemeLength=.05, intonationScale=1.2, pauseLengthScale=.75, outputSamplingRate=48000)
    open(out, 'wb').write(post('/synthesis?speaker=%d' % SP, json.dumps(q).encode(), {'Content-Type': 'application/json'}))
    w = wave.open(out); return w.getnframes() / w.getframerate(), q['kana']
if __name__ == '__main__':
    work = sys.argv[1]; P = json.loads(subprocess.check_output(['node', '-e', "const P=require('./plays.cjs');console.log(JSON.stringify(Object.fromEntries(Object.entries(P).map(([k,v])=>[k,v.segs.map(s=>s.say)]))))"]))
    names = sys.argv[2:] or list(P)
    def one(n):
        d = os.path.join(work, n); os.makedirs(d, exist_ok=True); r = [say(t, '%s/v%d.wav' % (d, i)) for i, t in enumerate(P[n] + [CTA])]
        json.dump([round(x[0] + .12, 3) for x in r], open(d + '/dur.json', 'w')); return n, sum(x[0] + .12 for x in r), [x[1] for x in r]
    with ThreadPoolExecutor(2) as ex:
        for n, t, k in ex.map(one, names): print(n, '%.1f秒' % t, *(['\n   ' + x for x in k] if os.environ.get('KANA') else []))
