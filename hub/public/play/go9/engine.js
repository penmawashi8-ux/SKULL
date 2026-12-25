// 囲碁（9路盤）のルールとCPU。
// 局面 S：[0..80] 盤（0=空 1=黒 2=白）、81 手番(0黒 1白)、82 続けてパスした数、83 黒が取った石、84 白が取った石
// 手：0〜80 は石を置く場所、81 はパス。地の数え方は「石＋囲んだ場所」（中国ルールと同じ面積方式）
(function (root) {
  'use strict';
  const N = 9, A = 81, PASS = 81, KOMI = 7, W = 11, M = 121;
  // 計算のときは、外側に壁のある 11×11 の盤を使う
  const IN = Array.from({ length: A }, (_, i) => (Math.floor(i / N) + 1) * W + i % N + 1), OUT = new Int8Array(M).fill(-1); IN.forEach((p, i) => { OUT[p] = i; });
  const D = [1, -1, W, -W], DG = [W + 1, W - 1, -W + 1, -W - 1];
  let seed = 1; const rnd = (n) => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) % n; };
  const mark = new Int32Array(M), stack = new Int16Array(M), grp = new Int16Array(M); let stamp = 0;
  const start = () => new Array(85).fill(0);
  const load = (S) => { const b = new Uint8Array(M).fill(3); for (let i = 0; i < A; i++) b[IN[i]] = S[i]; return b; };

  /** p の連の呼吸点を数える（max まで）。連の石は grp に入る。戻り値 [呼吸点, 石の数] の代わりに glen, lib1 を使う */
  let glen = 0, lib1 = 0;
  function libs(b, p, max) {
    const c = b[p]; let n = 0, top = 1; stamp++; stack[0] = p; mark[p] = stamp; glen = 0;
    while (top) { const x = stack[--top]; grp[glen++] = x; for (let k = 0; k < 4; k++) { const y = x + D[k]; if (mark[y] === stamp) continue; if (b[y] === 0) { mark[y] = stamp; lib1 = y; if (++n >= max) return n; } else if (b[y] === c) { mark[y] = stamp; stack[top++] = y; } } }
    return n;
  }
  /** b に石を置く。取った石の数を返す。自殺手は -1（盤は変えない）。ko には、すぐ取り返せない場所を入れる */
  let ko = 0;
  function play(b, p, c) {
    const e = 3 - c; let got = 0, last = 0, free = false; b[p] = c;
    for (let k = 0; k < 4; k++) { const y = p + D[k]; if (b[y] === 0) free = true; else if (b[y] === e && libs(b, y, 1) === 0) { got += glen; last = y; for (let i = 0; i < glen; i++) b[grp[i]] = 0; } }
    ko = 0;
    if (!got && !free && libs(b, p, 1) === 0) { b[p] = 0; return -1; }
    if (got === 1 && !free) { if (libs(b, p, 2) === 1 && glen === 1) ko = last; }
    return got;
  }
  function eye(b, p, c) {                                   // 自分の目。ここは埋めない
    for (let k = 0; k < 4; k++) { const x = b[p + D[k]]; if (x !== c && x !== 3) return false; }
    let bad = 0, wall = 0; for (let k = 0; k < 4; k++) { const x = b[p + DG[k]]; if (x === 3) wall = 1; else if (x === 3 - c) bad++; }
    return bad + wall < 2;
  }

  /* ── 終わりまで打ってみる（プレイアウト）。b は書きかわる ── */
  const emp = new Int16Array(A), pos = new Int16Array(M);
  function playout(b, c, koP, lastP, amaf, first) {
    let n = 0, pass = 0, prev = lastP, k0 = koP; for (let i = 0; i < A; i++) { const p = IN[i]; if (!b[p]) { pos[p] = n; emp[n++] = p; } }
    const place = (p) => {
      const g = play(b, p, c); if (g < 0) return false; k0 = ko;
      const at = pos[p]; if (emp[at] === p) { n--; emp[at] = emp[n]; pos[emp[at]] = at; }
      if (g) { n = 0; for (let i = 0; i < A; i++) { const q = IN[i]; if (!b[q]) { pos[q] = n; emp[n++] = q; } } }
      if (amaf && !amaf[p]) amaf[p] = c; prev = p; return true;
    };
    for (let t = 0; t < 170 && pass < 2; t++) {
      let done = false;
      if (prev) {
        // 直前の石のまわりで、アタリの石を助ける・取る
        for (let k = 0; k < 4 && !done; k++) { const y = prev + D[k], v = b[y]; if ((v === 1 || v === 2) && libs(b, y, 2) === 1) { const l = lib1; if (l === k0) continue; if (v === c) { b[l] = c; const ok = libs(b, l, 2) > 1; b[l] = 0; if (ok || rnd(4) === 0) done = place(l); } } }
        if (!done && b[prev] !== 0 && b[prev] !== 3 && libs(b, prev, 2) === 1 && lib1 !== k0) done = place(lib1);
        // 直前の石のとなりを、ときどき優先する（切る・はねる）
        if (!done && rnd(3)) { const s = rnd(8); for (let i = 0; i < 8 && !done; i++) { const j = (s + i) & 7, p = prev + (j < 4 ? D[j] : DG[j - 4]); if (b[p] === 0 && p !== k0 && !eye(b, p, c) && shape(b, p, c)) { b[p] = c; const l = libs(b, p, 2); b[p] = 0; if (l > 1) done = place(p); } } }
      }
      if (!done && n) { const s = rnd(n); for (let i = 0; i < n; i++) { const p = emp[(s + i) % n]; if (p === k0 || eye(b, p, c)) continue; b[p] = c; const self = libs(b, p, 2) < 2 && glen > 1; b[p] = 0; if (self && rnd(8)) continue; if (place(p)) { done = true; break; } } }
      if (done) pass = 0; else { pass++; k0 = 0; prev = 0; }
      c = 3 - c;
    }
  }
  /** 上下左右に敵味方が混ざっている所＝切る・はねる形 */
  function shape(b, p, c) { let me = 0, he = 0; for (let k = 0; k < 4; k++) { const x = b[p + D[k]]; if (x === c) me++; else if (x === 3 - c) he++; } if (me && he) return true; if (!he) return false; for (let k = 0; k < 4; k++) if (b[p + DG[k]] === c) return true; return false; }
  function area(b) { let v = 0; for (let i = 0; i < A; i++) { const p = IN[i]; let c = b[p]; if (!c) for (let k = 0; k < 4 && !c; k++) { const x = b[p + D[k]]; if (x === 1 || x === 2) c = x; } if (c === 1) v++; else if (c === 2) v--; } return v; }

  /* ── ルール ── */
  function apply(S, m) {
    const R = S.slice(), c = S[81] + 1; R[81] = S[81] ^ 1; if (m === PASS) { R[82]++; return R; }
    const b = load(S), g = play(b, IN[m], c); for (let i = 0; i < A; i++) R[i] = b[IN[i]]; R[82] = 0; R[82 + c] += g; return R;
  }
  function legal(S, H) {
    const out = [], b = load(S), c = S[81] + 1; let past = null;
    for (let i = 0; i < A; i++) {
      if (S[i]) continue; const t = b.slice(), g = play(t, IN[i], c); if (g < 0) continue;
      // コウ：前に出た盤とまったく同じ形にもどる手は打てない。石を取る手でしか起きない
      if (g && H) { if (!past) past = new Set(H.map((h) => h.slice(0, A).join(''))); let k = ''; for (let j = 0; j < A; j++) k += t[IN[j]]; if (past.has(k)) continue; }
      out.push(i);
    }
    out.push(PASS); return out;
  }
  /** 終局の判定。同じ局面からは、どの端末でも同じ答えになるよう、乱数の種を固定する */
  function own(S, n) {
    const o = new Int32Array(A), keep = seed; seed = 20260101;
    for (let g = 0; g < n; g++) { const b = load(S); playout(b, (g & 1) + 1, 0, 0, null); for (let i = 0; i < A; i++) { const p = IN[i]; let c = b[p]; if (!c) for (let k = 0; k < 4 && !c; k++) { const x = b[p + D[k]]; if (x === 1 || x === 2) c = x; } o[i] += c === 1 ? 1 : c === 2 ? -1 : 0; } }
    seed = keep; return o;
  }
  function judge(S, opt) {
    const n = 600, o = own(S, n), b = load(S), dead = [], seen = new Set();
    for (let i = 0; i < A; i++) {
      if (!S[i] || seen.has(i)) continue; libs(b, IN[i], 999); const g = Array.from(grp.subarray(0, glen), (p) => OUT[p]); let v = 0; for (const x of g) { seen.add(x); v += o[x]; }
      v /= g.length * n; if ((S[i] === 1 ? v : -v) < -0.35) dead.push(...g);
    }
    for (const x of dead) b[IN[x]] = 0;
    const map = new Array(A).fill(0), done = new Set(); let B = 0, Wt = 0;
    for (let i = 0; i < A; i++) {
      const p = IN[i]; if (b[p]) { map[i] = b[p]; continue; } if (done.has(i)) continue;
      const q = [p], r = [i]; let touch = 0; done.add(i); while (q.length) { const x = q.pop(); for (const d of D) { const y = x + d, v = b[y]; if (v === 1 || v === 2) touch |= v; else if (v === 0 && !done.has(OUT[y])) { done.add(OUT[y]); q.push(y); r.push(OUT[y]); } } }
      if (touch === 1 || touch === 2) for (const x of r) map[x] = touch;
    }
    for (const x of map) if (x === 1) B++; else if (x === 2) Wt++;
    const komi = opt && opt.nokomi ? 0 : KOMI; return { b: B, w: Wt, komi, dead, map, diff: B - Wt - komi };
  }
  function result(H, opt) {
    const S = H[H.length - 1]; if (S[82] < 2 && H.length <= 300) return null;
    const j = judge(S, opt); return { w: j.diff > 0 ? 0 : j.diff < 0 ? 1 : -1, why: 'count', j };
  }

  /* ── CPU（モンテカルロ木探索） ── */
  function run(H, opt, o) {
    const S = H[H.length - 1], me = S[81] + 1, komi = opt.nokomi ? 0 : KOMI, end = Date.now() + o.ms, root0 = load(S), P2 = H[H.length - 2];
    seed = (Math.random() * 4294967296) | 1; let last = 0; if (P2) for (let i = 0; i < A; i++) if (S[i] && !P2[i]) last = IN[i];
    const ok = legal(S, H).filter((m) => m !== PASS && !eye(root0, IN[m], me)).map((m) => IN[m]);
    const node = (b, c, prev, only, k0) => {                 // 子の初期の期待度に、碁のかたちの知識を少し入れる
      const ms = [], pv = [], q = [];
      const cand = only || IN.filter((p) => !b[p] && p !== k0 && !eye(b, p, c));
      for (const p of cand) {
        const t = b.slice(), g = play(t, p, c); if (g < 0) continue; let w = 5, n = 10; const l = libs(t, p, 3), i = OUT[p], r = Math.min(Math.floor(i / N), 8 - Math.floor(i / N)), f = Math.min(i % N, 8 - i % N), h = Math.min(r, f);
        if (g) { w += 5 + Math.min(g, 5) * 2; n += 5 + Math.min(g, 5) * 2; } else if (l === 1) n += 12; else if (l === 2) n += 2;
        for (let k = 0; k < 4; k++) if (b[p + D[k]] === c && libs(b, p + D[k], 2) === 1 && l > 1) { w += 8; n += 8; break; }
        for (let k = 0; k < 4; k++) if (t[p + D[k]] === 3 - c && libs(t, p + D[k], 2) === 1) { w += 3; n += 3; break; }
        if (shape(b, p, c)) { w += 4; n += 4; }
        if (prev) { const d = Math.abs(Math.floor(OUT[prev] / N) - Math.floor(i / N)) + Math.abs(OUT[prev] % N - i % N); if (d < 4) { w += 4 - d; n += 4 - d; } }
        let near = false; for (let y = -2; y <= 2 && !near; y++) for (let x = -2; x <= 2; x++) { const z = p + y * W + x; if (z >= 0 && z < M && (b[z] === 1 || b[z] === 2)) { near = true; break; } }
        if (!near) { if (h === 0) n += 14; else if (h === 1) n += 6; else { w += 2; n += 2; } }
        ms.push(p); pv.push(n); q.push(w);
      }
      ms.push(0); pv.push(12); q.push(1);
      return { ms, n: pv, w: q, rn: pv.map(() => 0), rw: pv.map(() => 0), kids: new Array(ms.length), N: 0 };
    };
    const top = node(root0, me, last, ok, 0); let games = 0; const amaf = new Uint8Array(M);
    while ((o.games ? games < o.games : true) && ((games & 7) || Date.now() < end)) {
      games++; const b = root0.slice(), path = []; let nd = top, c = me, k0 = 0, prev = last, passes = 0; amaf.fill(0);
      for (;;) {
        let bi = 0, bv = -1; const lg = 0.25 * Math.sqrt(Math.log(nd.N + 2));
        for (let i = 0; i < nd.ms.length; i++) { const n = nd.n[i], rn = nd.rn[i], beta = rn / (rn + n + rn * n / 900 + 1e-9), v = (1 - beta) * nd.w[i] / n + (rn ? beta * nd.rw[i] / rn : 0) + lg * Math.sqrt(1 / n) * 0.6; if (v > bv) { bv = v; bi = i; } }
        const p = nd.ms[bi]; path.push([nd, bi, c]); nd.N++;
        if (p) { if (play(b, p, c) < 0) { nd.n[bi] += 50; path.pop(); break; } k0 = ko; prev = p; passes = 0; if (!amaf[p]) amaf[p] = c; } else { passes++; k0 = 0; prev = 0; }
        c = 3 - c; if (passes === 2 || path.length > 60) break;
        if (nd.kids[bi]) { nd = nd.kids[bi]; continue; }
        if (nd.n[bi] > 12 + (nd === top ? 0 : 3)) nd.kids[bi] = node(b, c, prev, null, k0);
        break;
      }
      if (passes < 2) playout(b, c, k0, prev, amaf);
      const s = area(b) - komi, win = s > 0 ? 1 : s < 0 ? 2 : 0;
      for (const [x, i, k] of path) { const r = win === 0 ? 0.5 : win === k ? 1 : 0; x.n[i]++; x.w[i] += r; for (let j = 0; j < x.ms.length; j++) if (x.ms[j] && amaf[x.ms[j]] === k) { x.rn[j]++; x.rw[j] += r; } }
    }
    let bi = 0; for (let i = 0; i < top.ms.length; i++) if (top.n[i] > top.n[bi]) bi = i;
    return { m: top.ms[bi] ? OUT[top.ms[bi]] : PASS, v: top.w[bi] / top.n[bi], n: games, all: top.ms.map((p, i) => [p ? OUT[p] : PASS, top.n[i]]) };
  }
  const LV = [null, { ms: 300, games: 60 }, { ms: 700, games: 500 }, { ms: 1500, games: 5000 }, { ms: 4000 }];
  function think(H, opt, level) {
    const S = H[H.length - 1], me = S[81];
    // 相手がパスして、いま終われば勝ちなら、こちらもパス。境目がすべて決まっていて勝っているときも、むだに打たずパスする
    const won = () => { const j = judge(S, opt); return me ? j.diff < 0 : j.diff > 0; };
    if (S[82] === 1 && won()) return PASS;
    if (H.length > 40) { const n = 200, o = own(S, n); if (o.every((x) => Math.abs(x) > n * 0.86) && (won() || H.length > 160)) return PASS; }
    const r = run(H, opt, LV[level]);
    if (H.length > 34 && r.v < 0.06 && level > 1) return 'resign';
    return r.m;
  }
  root.Go9 = { start, turn: (S) => S[81], legal, apply, result, judge, think, run, own, KOMI, steps: (m) => [m === PASS ? 'pass' : m], validOpt: () => true, _t: { load, playout, area, IN } };
  if (typeof importScripts === 'function') onmessage = (e) => { const d = e.data; postMessage({ id: d.id, m: think(d.H, d.opt, d.level) }); };
})(typeof self !== 'undefined' ? self : globalThis);
