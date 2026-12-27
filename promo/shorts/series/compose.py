#!/usr/bin/env python3
"""録画・声・音楽・効果音を1本のショートに組み立てる。

  python3 compose.py <作業フォルダ> <音の素材フォルダ> <アイコンPNG> <出力フォルダ> <ゲーム>

作業フォルダには rec.cjs の rec.json / f/*.jpg と、voice.py の v*.wav / dur.json が入っている。
音の素材はリポジトリに入れない（再配布になるため）。README を参照。
"""
import json, os, re, subprocess, sys, math
import numpy as np
from PIL import Image, ImageDraw, ImageFont
W, H, FPS, SR = 1080, 1920, 30, 48000
PAPER, DOT, CARD, INK, MID, POP, ACC = (255,243,214), (241,221,174), (255,250,240), (74,53,36), (92,71,51), (255,210,119), (196,44,52)
FB = '/usr/share/fonts/opentype/noto/NotoSansCJK-Black.ttc'
if not os.path.exists(FB): FB = '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
work, snd, icons, out, game = sys.argv[1:6]
w = f'{work}/{game}'
here = os.path.dirname(os.path.abspath(__file__))
PLAY = json.loads(subprocess.check_output(['node', '-e', f"const g=require('{here}/plays.cjs')['{game}'];console.log(JSON.stringify({{title:g.title,caps:g.segs.map(s=>s.cap)}}))"], env={**os.environ, 'NODE_PATH': subprocess.check_output(['npm','root','-g'], text=True).strip()}))
rec, dur = json.load(open(w+'/rec.json')), json.load(open(w+'/dur.json'))
_M = {'neorock57': 'kaisen bomb connect4 minishogi shogi chess xiangqi janggi makruk chaturanga gunjin surakarta fanorona tablut asalto brazilian checkers speed daifugo coup reversi mine liarsdice',
      'piano30': 'obake koikoi go9 renju gomoku hanaawase roppyakken oichokabu chinchiro musashi hasami solitaire freecell spider bridge minibridge hearts spades blackjack poker ur poko-light twotenjack',
      'acoustic27': 'kabe machinami blokus backgammon ludo pachisi sugoroku gofish babanuki neko picross yacht 2048 pig-tail page-one dominoes jungle foxhounds chinesecheckers crazyeights uno tripeaks owari casino dobon'}
BGM = next(((m, 0) for m, g in _M.items() if game in g.split()), ('acoustic10', 0))
GAIN = {'pop':.30,'tap':.22,'switch':.22,'bomb':.50,'fanfare':.40,'jajan':.45,'impact':.5,'levelup':.35,'taiko':.6,'title':.4,'curse':.4,'kotsu':.6,'koma':.6,'hyoshigi':.55,'donpafu':.45,'ok':.35,'roll':.4}
ALIAS = {'tap':'pop','koma':'hyoshigi','flip':'switch','card':'switch','place':'switch'}
CROP = {'mancala': (.215, .80)}      # 上下の空きを落とす（高さの割合）
_f = {}
def font(s): return _f.setdefault(s, ImageFont.truetype(FB, s, index=0))
def paper():
    im = Image.new('RGB', (W, H), PAPER); d = ImageDraw.Draw(im)
    for y in range(0, H+26, 26):
        for x in range(0, W+26, 26):
            o = 13 if (y//26) % 2 else 0; d.ellipse([x+o-3, y-3, x+o+3, y+3], fill=DOT)
    return im
def plate(d, box, fill=CARD, r=28, sh=9, line=INK, b=5):
    x0, y0, x1, y1 = box; d.rounded_rectangle([x0+sh, y0+sh, x1+sh, y1+sh], r, fill=line); d.rounded_rectangle(box, r, fill=fill, outline=line, width=b)
def ctext(d, cx, y, t, s, fill=INK, **k): d.text((cx, y), t, font=font(s), fill=fill, anchor='mm', **k)
def runs(line): return [(p[1:-1], ACC) if p[0] == '[' else (p, INK) for p in re.findall(r'\[[^\]]*\]|[^\[\]]+', line)]
def caption(cap):
    im = Image.new('RGBA', (W, 250), (0,0,0,0)); d = ImageDraw.Draw(im); y = 62
    for line in cap:
        R = runs(line); s = 100
        while sum(font(s).getlength(t) for t, _ in R) > W-90: s -= 2
        x = (W - sum(font(s).getlength(t) for t, _ in R))/2
        for t, c in R: d.text((x, y), t, font=font(s), fill=c, anchor='lm', stroke_width=9, stroke_fill=CARD); x += font(s).getlength(t)
        y += 122
    return im
def scaled(im, k): return im if k == 1 else im.resize((max(1, int(im.width*k)), max(1, int(im.height*k))), Image.BILINEAR)
def put(base, im, cx, cy): base.paste(im, (int(cx-im.width/2), int(cy-im.height/2)), im)
def pop(n): return [.72, .95, 1.07, 1.03, 1][min(n, 4)]
# ── 場面の長さ。動きが声より長いときは、その場面だけ少し速く回す ──
segs, T = [], 0.0
n = len(rec['segs'])
for i, (a, b) in enumerate(rec['segs']):
    L = min(b-a, max(dur[i]+.12, (b-a)/1.7)); L = max(L, dur[i]+.12); segs.append(dict(a=a, b=b, t=T, L=L, k=max(1, (b-a)/L))); T += L
END = dur[n] + .55; TOT = T + END
if os.environ.get('INFO'): print(game, round(TOT, 1), [round(s['k'], 2) for s in segs]); sys.exit()
bg = paper(); d = ImageDraw.Draw(bg); f0 = font(40); t = f'ボドゲ広場｜{PLAY["title"]}'; tw = f0.getlength(t)
plate(d, [(W-tw)/2-34, 96, (W+tw)/2+34, 168], POP, 36, 6); ctext(d, W/2, 131, t, 40)
c0, c1 = CROP.get(game, (0, 1)); GW = 940 if game != 'mancala' else 1000; GH = int(GW/900*1140*(c1-c0)); GX = (W-GW)//2
GY = 440 if game != 'mancala' else 560
d.rounded_rectangle([GX-10+10, GY-10+10, GX+GW+20, GY+GH+20], 34, fill=INK); d.rounded_rectangle([GX-10, GY-10, GX+GW+10, GY+GH+10], 34, fill=INK)
mask = Image.new('L', (GW, GH), 0); ImageDraw.Draw(mask).rounded_rectangle([0, 0, GW-1, GH-1], 26, fill=255)
caps = [caption(c) for c in PLAY['caps']]
fr = rec['fr']; ft = [x[0] for x in fr]; cache = {}
def shot(t):
    j = max(0, int(np.searchsorted(ft, t, 'right'))-1); nm = fr[j][1]
    if cache.get('n') != nm:
        im = Image.open(nm if os.path.isabs(nm) else (f'{w}/{nm}' if os.path.exists(f'{w}/{nm}') else f'{w}/f/{nm}')).convert('RGB')
        im = im.crop((0, int(im.height*c0), im.width, int(im.height*c1))).resize((GW, GH), Image.LANCZOS); cache.update(n=nm, im=im)
    return cache['im']
# ── 終わりのカード ──
names = [x[:-4] for x in sorted(os.listdir(icons)) if x.endswith('.png') and x[:-4] not in ('g-board-app', 'racing-board')]
names = [x for x in names if x != game]
def ico(nm, s, r):
    im = Image.open(f'{icons}/{nm}.png').convert('RGBA').resize((s, s), Image.LANCZOS); p = Image.new('RGBA', (s+14, s+14), (0,0,0,0)); q = ImageDraw.Draw(p)
    q.rounded_rectangle([7, 7, s+13, s+13], r, fill=INK); q.rounded_rectangle([0, 0, s+6, s+6], r, fill=CARD, outline=INK, width=4); p.alpha_composite(im, (3, 3)); q.rounded_rectangle([0, 0, s+6, s+6], r, outline=INK, width=4); return p
grid = [ico(x, 132, 26) for x in names[:28]]; big = ico(game, 250, 46)
def end_static():
    im = paper(); q = ImageDraw.Draw(im); ctext(q, W/2, 1560, 'VOICEVOX:ずんだもん　音楽:魔王魂　効果音:効果音ラボ', 30, MID); return im
E0 = end_static()
def layer(h, fn):
    im = Image.new('RGBA', (W, h), (0,0,0,0)); fn(ImageDraw.Draw(im), im); return im
L1 = layer(330, lambda q, im: (im.alpha_composite(big, (70, 30)), q.text((370, 110), PLAY['title'], font=font(min(76, int(640/max(1, len(PLAY['title']))*1.0))), fill=ACC, anchor='lm', stroke_width=8, stroke_fill=CARD), q.text((370, 215), 'ほか、ぜんぶ無料！', font=font(68), fill=INK, anchor='lm', stroke_width=8, stroke_fill=CARD)))
def pill(k):
    def fn(q, im):
        plate(q, [70, 14, 1000, 154], CARD, 70, 10, INK, 7); q.ellipse([112, 52, 162, 102], outline=INK, width=10); q.line([155, 96, 180, 121], fill=INK, width=12)
        q.text((220, 82), 'ボドゲ広場'[:k], font=font(86), fill=INK, anchor='lm')
        if k >= 5: q.rounded_rectangle([760, 34, 978, 134], 50, fill=ACC); q.text((869, 82), '検索', font=font(62), fill=CARD, anchor='mm')
    return layer(180, fn)
P = [pill(k) for k in range(6)]
L3 = layer(130, lambda q, im: (plate(q, [70, 8, 1000, 108], POP, 26, 8), ctext(q, 535, 56, '登録なし・ダウンロードなし', 56)))
L4 = layer(80, lambda q, im: ctext(q, 540, 40, 'boardgamecat.com', 60, INK))
def end(n):
    im = E0.copy()
    if n >= 0: put(im, scaled(L1, pop(n)), W/2, 300)
    if n >= 8: put(im, scaled(P[min(5, (n-8)//3)], pop(n-8)), W/2, 555)
    if n >= 28: put(im, scaled(L3, pop(n-28)), W/2, 725)
    if n >= 34: put(im, L4, W/2, 832)
    for i, g in enumerate(grid):
        r, c = divmod(i, 7); s = 4 + r*3 + c
        if n >= s: put(im, scaled(g, pop(n-s)), 114+c*142, 965+r*142)
    return im
# ── 映像 ──
os.makedirs(out, exist_ok=True); vtmp = f'{w}/silent.mp4'
ff = subprocess.Popen(['cat'] if os.environ.get('SOUND') else ['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-c:v','libx264','-preset','veryfast','-crf','21','-pix_fmt','yuv420p','-threads','1',vtmp], stdin=subprocess.PIPE, stdout=subprocess.DEVNULL)
N = 0 if os.environ.get('SOUND') else round(TOT*FPS)   # SOUND=1 で音だけ作り直す
for i in range(N):
    t = i/FPS; k = next((j for j, s in enumerate(segs) if t < s['t']+s['L']), None)
    if k is None: im = end(i-math.ceil(T*FPS))
    else:
        s = segs[k]; m = i-math.ceil(s['t']*FPS); im = bg.copy(); g = shot(min(s['b'], s['a']+(t-s['t'])*s['k']))
        im.paste(g, (GX, GY), mask); put(im, scaled(caps[k], 1 if k == 0 else pop(m)), W/2, 296)
    ff.stdin.write(im.tobytes())
ff.stdin.close(); assert ff.wait() == 0
# ── 音 ──
def load(p):
    r = subprocess.run(['ffmpeg','-v','error','-i',p,'-f','f32le','-ac','2','-ar',str(SR),'-'], capture_output=True, check=True); return np.frombuffer(r.stdout, np.float32).reshape(-1, 2).copy()
M = int(TOT*SR)+SR; voice, se = np.zeros((M, 2), np.float32), np.zeros((M, 2), np.float32)
def add(buf, x, t, g=1.0):
    a = int(t*SR); x = x[:max(0, M-a)]; buf[a:a+len(x)] += x*g
for i in range(n+1): 
    v = load(f'{w}/v{i}.wav'); a = np.abs(v).max(1); r = np.sqrt((v[a > .02]**2).mean()); add(voice, v, (segs[i]['t'] if i < n else T)+(.0 if i == 0 else .06), .16/r)
used = set()
def eff(name, t, g=1.0):
    p = f'{snd}/se_{ALIAS.get(name, name)}.mp3'; x = load(p); x = x/np.abs(x).max(); a = np.abs(x).max(1); j = int(np.argmax(a > .05)); add(se, x[max(0, j-200):], t, GAIN.get(name, .35)*g); used.add(name)
for t, name in rec['se']:
    for s in segs:
        if s['a']-.01 <= t <= s['b']+.01: eff(name, s['t']+(t-s['a'])/s['k'])
for s in segs[1:]: eff('switch', s['t'], .7)
eff('jajan' if game not in ('koikoi', 'minishogi') else 'taiko', T, .8); eff('ok', T+28/FPS, .7)
b = load(f'{snd}/maou_bgm_{BGM[0]}.mp3')[int(BGM[1]*SR):][:M]; b = b/np.sqrt((b**2).mean())*.047
if len(b) < M: b = np.pad(b, ((0, M-len(b)), (0, 0)))
env = np.convolve((np.abs(voice).max(1) > .01).astype(np.float32)[::480], np.ones(25)/25, 'same'); env = np.interp(np.arange(M), np.arange(len(env))*480, np.clip(env*1.6, 0, 1))
b *= (1-.5*env)[:, None]; fo = int(.5*SR); e = int(TOT*SR); b[e-fo:e] *= np.linspace(1, .25, fo)[:, None]
x = (voice+se+b)[:e]; x[-2400:] *= np.linspace(1, 0, 2400)[:, None]
raw = f'{w}/mix.wav'; subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ac','2','-ar',str(SR),'-i','-',raw], input=x.astype(np.float32).tobytes(), check=True)
q = subprocess.run(['ffmpeg','-hide_banner','-i',raw,'-af','loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json','-f','null','-'], capture_output=True, text=True).stderr
j = json.loads(q[q.rindex('{'):])
dst = f'{out}/{game}.mp4'
subprocess.run(['ffmpeg','-v','error','-y','-i',vtmp,'-i',raw,'-af',f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']},aresample=48000",'-c:v','copy','-c:a','aac','-b:a','160k','-movflags','+faststart','-shortest',dst], check=True)
print(game, f'{TOT:.1f}秒', f'{os.path.getsize(dst)/1e6:.1f}MB', '最大速度', round(max(s['k'] for s in segs), 2), '音', BGM[0], sorted(used))
