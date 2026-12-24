/* かべで通せんぼ のルールとCPU。画面・解析・Worker で同じものを使う。
 * マス c=r*n+x。向き 0上 1右 2下 3左。かべは2マスぶんの長さで、4マスが集まる角 s=r*(n-1)+x に1つだけ置ける（1よこ 2たて）
 * 手は1つの数: 0〜99 は動く先のマス、100+s*2+(向き-1) はかべ。0番の人は下から上へ、1番の人は上から下へ進む */
(function (root) {
  'use strict';
  const WALLS = { 5: 3, 7: 6, 9: 10 }, OPP = [2, 3, 0, 1];
  function make(n, w) {
    const open = new Uint8Array(n * n); for (let c = 0; c < n * n; c++) open[c] = (c >= n ? 1 : 0) | (c % n < n - 1 ? 2 : 0) | (c < n * n - n ? 4 : 0) | (c % n ? 8 : 0);
    return { n: n, pos: [n * n - 1 - (n >> 1), n >> 1], left: [w, w], walls: new Uint8Array((n - 1) * (n - 1)), open: open, turn: 0 };
  }
  const copy = (g) => ({ n: g.n, pos: g.pos.slice(), left: g.left.slice(), walls: Uint8Array.from(g.walls), open: Uint8Array.from(g.open), turn: g.turn });
  const stepOf = (n) => [-n, 1, n, -1];
  /* ゴールの列からの歩数を、全部のマスについて数える。相手のコマは無いものとする */
  const Q = new Int16Array(100);
  function dist(g, p, d) {
    const n = g.n, st = stepOf(n), o = g.open; d = d || new Int16Array(n * n); d.fill(-1); let a = 0, b = 0; for (let x = 0; x < n; x++) { const c = p ? n * n - n + x : x; d[c] = 0; Q[b++] = c; }
    while (a < b) { const c = Q[a++], v = d[c] + 1, m = o[c]; for (let k = 0; k < 4; k++) if (m >> k & 1 && d[c + st[k]] < 0) { d[c + st[k]] = v; Q[b++] = c + st[k]; } } return d;
  }
  const goal = (g, p) => (p ? g.pos[1] >= g.n * g.n - g.n : g.pos[0] < g.n);
  /* 動ける先。となりに相手がいたら跳びこす。後ろがかべなら、相手の左右へ */
  function steps(g) {
    const n = g.n, st = stepOf(n), me = g.pos[g.turn], op = g.pos[1 - g.turn], L = [];
    for (let k = 0; k < 4; k++) if (g.open[me] >> k & 1) { const c = me + st[k]; if (c !== op) { L.push(c); continue; } if (g.open[op] >> k & 1) L.push(op + st[k]); else for (const q of [(k + 1) % 4, (k + 3) % 4]) if (g.open[op] >> q & 1) L.push(op + st[q]); } return L;
  }
  function fits(g, s, v) {
    const m = g.n - 1, x = s % m, r = Math.floor(s / m), W = g.walls; if (W[s]) return false;
    return v === 1 ? !((x && W[s - 1] === 1) || (x < m - 1 && W[s + 1] === 1)) : !((r && W[s - m] === 2) || (r < m - 1 && W[s + m] === 2));
  }
  function setWall(g, s, v, on) {
    const n = g.n, m = n - 1, c = Math.floor(s / m) * n + s % m, o = g.open; g.walls[s] = on ? v : 0;
    const e = v === 1 ? [[c, 4], [c + 1, 4], [c + n, 1], [c + n + 1, 1]] : [[c, 2], [c + n, 2], [c + 1, 8], [c + n + 1, 8]]; for (const [i, b] of e) if (on) o[i] &= ~b; else o[i] |= b;
  }
  const D = new Int16Array(100);
  function okWall(g, s, v) { if (!g.left[g.turn] || !fits(g, s, v)) return false; setWall(g, s, v, true); const D1 = new Int16Array(g.n * g.n); let ok = dist(g, 0, D1)[g.pos[0]] >= 0; if (ok) ok = dist(g, 1, D1)[g.pos[1]] >= 0; setWall(g, s, v, false); return ok; }
  function moves(g) { const L = steps(g); if (g.left[g.turn]) for (let s = 0; s < g.walls.length; s++) for (const v of [1, 2]) if (okWall(g, s, v)) L.push(100 + s * 2 + v - 1); return L; }
  const legal = (g, m) => (m < 100 ? steps(g).includes(m) : m - 100 < g.walls.length * 2 && okWall(g, (m - 100) >> 1, (m & 1) + 1));
  function play(g, m) { const p = g.turn; if (m < 100) g.pos[p] = m; else { setWall(g, (m - 100) >> 1, (m & 1) + 1, true); g.left[p]--; } g.turn = 1 - p; return g; }
  const key = (g) => g.pos.join() + '|' + g.left.join() + '|' + g.turn + '|' + g.walls.join('');

  /* ══════════════ CPU ══════════════
   * 読みは反復深化のアルファベータ。形の良さは「ゴールまでの歩数の差」と、残りのかべの枚数で見る */
  const DA = [], WIN = 10000; let nodes = 0, stop = 0; const TT = new Map(), Z = [];
  { let x = 123456789; const r = () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return (x >>> 0) % 0x3ffffff; }; for (let i = 0; i < 700; i++) Z.push(r() * 0x4000000 + r()); }
  const hash = (g) => { let a = 0, b = 0; const f = (i) => { const z = Z[i]; a ^= z % 0x4000000; b ^= Math.floor(z / 0x4000000); }; f(g.pos[0]); f(100 + g.pos[1]); f(200 + g.left[0]); f(220 + g.left[1]); if (g.turn) f(240); for (let s = 0; s < g.walls.length; s++) if (g.walls[s]) f(260 + s * 2 + g.walls[s]); return b * 0x4000000 + a; };
  const buf = (d) => DA[d] || (DA[d] = [new Int16Array(81), new Int16Array(81)]);
  /* 相手の近道を切るかべと、コマのまわりのかべだけを調べる */
  function wallList(g, dOp, wide) {
    const n = g.n, m = n - 1, st = stepOf(n), op = g.pos[1 - g.turn], me = g.pos[g.turn], S = new Set(), seen = new Uint8Array(n * n), q = [op]; seen[op] = 1;
    const add = (r, x, v) => { if (r >= 0 && x >= 0 && r < m && x < m) S.add((r * m + x) * 2 + v - 1); };
    while (q.length) { const c = q.pop(), r = Math.floor(c / n), x = c % n; for (let k = 0; k < 4; k++) if (g.open[c] >> k & 1) { const e = c + st[k]; if (dOp[e] !== dOp[c] - 1) continue; if (k === 0) { add(r - 1, x, 1); add(r - 1, x - 1, 1); } else if (k === 2) { add(r, x, 1); add(r, x - 1, 1); } else if (k === 1) { add(r, x, 2); add(r - 1, x, 2); } else { add(r, x - 1, 2); add(r - 1, x - 1, 2); } if (!seen[e]) { seen[e] = 1; q.push(e); } } }
    if (wide) for (const c of [op, me]) { const r = Math.floor(c / n), x = c % n; for (let a = -2; a < 2; a++) for (let b = -2; b < 2; b++) { add(r + a, x + b, 1); add(r + a, x + b, 2); } }
    return S;
  }
  function val(g, d0, d1) {
    const p = g.turn, a = p ? d1[g.pos[1]] : d0[g.pos[0]], b = p ? d0[g.pos[0]] : d1[g.pos[1]], L = g.left[p], M = g.left[1 - p];
    if (!M && a <= b) return 900 - a * 10; if (!L && b < a) return -900 + b * 10;      // かべの無い相手には、近いほうが着く（跳びこしのぶんは数えない）
    return (b - a) * 20 + 10 + (L - M) * 12 + (L ? 4 : -14) - (M ? 4 : -14);
  }
  function search(g, dep, al, be, ply, wide) {
    if ((++nodes & 255) === 0 && Date.now() > stop) throw 0; const p = g.turn; if (goal(g, 1 - p)) return -WIN + ply;
    const [d0, d1] = buf(ply); dist(g, 0, d0); dist(g, 1, d1); if (d0[g.pos[0]] < 0 || d1[g.pos[1]] < 0) return WIN + 1;      // 直前のかべが、道を全部ふさいでいた
    const mine = p ? d1 : d0; if (mine[g.pos[p]] === 1) return WIN - ply - 1; if (dep <= 0) return val(g, d0, d1);
    const h = hash(g), t = TT.get(h); if (t && t.d >= dep && ply) { if (t.f === 0 || (t.f === 1 && t.v >= be) || (t.f === 2 && t.v <= al)) return t.v; }
    const L = steps(g).sort((x, y) => mine[x] - mine[y]); if (g.left[p]) { const T = []; for (const w of wallList(g, p ? d0 : d1, wide)) if (fits(g, w >> 1, (w & 1) + 1)) T.push(100 + w); L.push(...T); }
    if (t) { const i = L.indexOf(t.m); if (i > 0) { L.splice(i, 1); L.unshift(t.m); } }
    let best = -1e9, bm = L[0]; const a0 = al;
    for (const m of L) { const o = g.pos[p]; play(g, m); let v; try { v = -search(g, dep - 1, -be, -al, ply + 1, wide); } finally { g.turn = p; if (m < 100) g.pos[p] = o; else { setWall(g, (m - 100) >> 1, (m & 1) + 1, false); g.left[p]++; } } if (v === -WIN - 1) continue; if (v > best) { best = v; bm = m; } if (v > al) al = v; if (al >= be) break; }
    if (TT.size > 400000) TT.clear(); TT.set(h, { d: dep, v: best, m: bm, f: best >= be ? 1 : best <= a0 ? 2 : 0 }); return best;
  }
  /* 手を選ぶ。seen は、これまでに出た局面（くり返しを避ける） lv 0よわい 1ふつう 2つよい 3最強 */
  function think(g, lv, seen, ms, only) { // only は解析用。使ってよい手だけを残す
    g = copy(g); let L = moves(g); if (only) { const F = L.filter(only); if (F.length) L = F; } const p = g.turn; if (L.length === 1) return { m: L[0], d: 0 }; const S = new Set(seen || []);
    const one = (m, noise) => { const h = play(copy(g), m); if (goal(h, p)) return 1e6; const d0 = dist(h, 0), d1 = dist(h, 1); return -val(h, d0, d1) - (S.has(key(h)) ? 25 : 0) + Math.random() * noise; };
    if (lv < 2) { // よわいは1手先だけ。ふつうは相手の返しまで。どちらも見積もりに、ゆらぎを混ぜる
      const W = lv ? L : L.filter((m) => m < 100 || Math.random() < .12); let b = null, bv = -1e9; stop = Date.now() + 2000; nodes = 0; TT.clear();
      for (const m of W) { let v; if (lv) { const h = play(copy(g), m); try { v = goal(h, p) ? 1e6 : -search(h, 1, -1e9, 1e9, 1, false) - (S.has(key(h)) ? 25 : 0) + Math.random() * 22; } catch (e) { if (e !== 0) throw e; v = one(m, 22); } } else v = one(m, 34); if (v > bv) { bv = v; b = m; } } return { m: b, d: 1 };
    }
    ms = ms || (lv === 2 ? 250 : 1300); stop = Date.now() + ms; nodes = 0; TT.clear(); const wide = lv === 3; let R = L.map((m) => ({ m: m, v: one(m, 1) })).sort((x, y) => y.v - x.v), done = 0; if (R[0].v > 1e5) return { m: R[0].m, d: 1 };
    const cand = new Set(L.filter((m) => m < 100)); { const d = dist(g, 1 - p); for (const w of wallList(g, d, true)) cand.add(100 + w); } R = R.filter((x, i) => cand.has(x.m) && (!only || only(x.m)) || i < 12);
    try { for (let dep = 1; dep < (lv === 2 ? 4 : 30); dep++) { let al = -1e9; const N = []; for (const r of R) { const h = play(copy(g), r.m), rep = S.has(key(h)) ? 25 : 0; let v = -search(h, dep, -1e9, -al + rep, 1, wide) - rep; if (v < -1e8) v = -1e9; N.push({ m: r.m, v: v > al ? v : al - 1 - N.length * 1e-3 }); if (v > al) al = v; } R = N.sort((x, y) => y.v - x.v); done = dep + 1; if (Math.abs(R[0].v) > WIN - 100) break; } } catch (e) { if (e !== 0) throw e; }
    return { m: R[0].m, d: done, v: R[0].v, n: nodes };
  }
  const API = { WALLS, make, copy, dist, goal, steps, fits, setWall, okWall, moves, legal, play, key, think };
  root.Kabe = API;
  if (typeof WorkerGlobalScope !== 'undefined' && root instanceof WorkerGlobalScope) root.onmessage = (e) => { const d = e.data; root.postMessage({ id: d.id, m: think(d.g, d.lv, d.seen).m }); };
})(typeof globalThis !== 'undefined' ? globalThis : self);
