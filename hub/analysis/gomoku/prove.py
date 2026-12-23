# 1回で解けない局面を、黒の次の手を決めて白の返しごとに分け、それぞれを solve で解く。解けないものはさらに分ける。
# python3 prove.py 作業フォルダ 深さの上限 マス,マス,...（黒番） [...]
import sys, os, subprocess, threading, heapq, itertools, re, time
W, DEEP, roots = sys.argv[1], int(sys.argv[2]), [tuple(map(int, a.split(','))) for a in sys.argv[3:]]
os.makedirs(W, exist_ok=True); ENV = dict(os.environ, BITS='25', QP='100', DW='1', VL='300'); TH = 4; T0 = time.time()
cv = threading.Condition(); q = []; cnt = itertools.count()
def job(depth, env, seq, stop, sec='0'):   # 深い所から先に走らせる
    ev = threading.Event(); out = []
    with cv: heapq.heappush(q, (-depth, next(cnt), env, seq, sec, stop, ev, out)); cv.notify()
    return ev, out
def worker():
    while True:
        with cv:
            while not q: cv.wait()
            _, _, env, seq, sec, stop, ev, out = heapq.heappop(q)
        if any(x.is_set() for x in stop): out.append(''); ev.set(); continue   # 兄弟がだめだったので、もう要らない
        r = subprocess.run(['./gsolve', sec, *map(str, seq)], env={**ENV, **env}, capture_output=True, text=True); out.append(r.stdout); ev.set()
for _ in range(TH): threading.Thread(target=worker, daemon=True).start()
nm = lambda s: '_'.join(map(str, s)); rc = lambda m: f'{m // 11},{m % 11}'
def log(*a): print(f'{time.time() - T0:6.0f}秒', *a, flush=True)
def num(o): m = re.search(r'白の返し (\d+) のうち (\d+)', o); return (int(m[1]), int(m[2])) if m else (0, 0)
def prove(seq, d, stop=()):
    r = prove1(seq, d, stop)
    if not r and d and not any(x.is_set() for x in stop[:-1]): stop[-1].set()
    return r
def prove1(seq, d, stop):
    fn = f'{W}/{nm(seq)}'
    if os.path.exists(fn + '.ok'): return True
    if any(x.is_set() for x in stop): return False
    e, o = job(d, {'CAND': '1'}, seq, stop); e.wait(); cand = list(map(int, o[0].split()))
    js = [(m, job(d, {'ALL': '2', 'TAIL': '20', 'NEEDPASS': '1'}, seq + (m,), stop)) for m in cand]; rank = []
    for m, (e, o) in js: e.wait(); n, k = num(o[0]); rank.append((-k / n if n else 1, m))
    if any(x.is_set() for x in stop): return False
    rank = sorted(x for x in rank if x[0] <= -0.5); log('  ' * d, nm(seq), '候補', [(rc(m), round(-s, 2)) for s, m in rank[:5]])
    for s, m in rank[:3]:
        t = seq + (m,); js = [job(d, {'ALL': '15', 'PART': f'{i}/4', 'DUMP': f'{W}/{nm(t)}'}, t, stop) for i in range(4)]; left = []; tot = 0
        for e, o in js: e.wait(); tot += num(o[0])[0]; left += [int(a) * 11 + int(b) for a, b in re.findall(r'^(\d+),(\d+) 未定', o[0], re.M)]
        log('  ' * d, nm(t), f'白の返し {tot} のうち残り {len(left)}:', ' '.join(map(rc, left)))
        if not tot or len(left) > 45 or (left and d + 1 >= DEEP): continue
        if any(x.is_set() for x in stop): return False
        res = [None] * len(left); mine = stop + (threading.Event(),); th = [threading.Thread(target=lambda i=i, w=w: res.__setitem__(i, prove(t + (w,), d + 1, mine))) for i, w in enumerate(left)]
        [x.start() for x in th]; [x.join() for x in th]
        if all(res): open(fn + '.ok', 'w').write(str(m)); log('  ' * d, nm(seq), '★解けた', rc(m)); return True
        log('  ' * d, nm(t), 'だめ:', [rc(w) for w, r in zip(left, res) if not r])
    log('  ' * d, nm(seq), '解けない'); return False
rs = {}; th = [threading.Thread(target=lambda r=r: rs.__setitem__(r, prove(r, 0))) for r in roots]; [x.start() for x in th]; [x.join() for x in th]
for r in roots: log(nm(r), rs[r])
