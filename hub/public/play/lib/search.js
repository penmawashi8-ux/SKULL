// 先読みの共通部品（反復深化・αβ・静止探索・置換表）。チェス、将棋、チェッカーなどで使う。
//
// ゲーム側は、次を持つ P を渡す。盤は P の中で1つだけ持ち、make / undo で書きかえる。
//   gen(capsOnly) → [手]      疑似合法手でよい
//   make(m) → bool            指す。王を取られる形などで反則なら、元に戻して false
//   undo()                    1手もどす
//   value() → 整数            いまの手番から見た形勢
//   check() → bool            いまの手番が王手されているか（無いゲームは false）
//   order(m) → 整数           大きいほど先に読む（取る手など。静かな手は 0 以下）
//   qleft                     静止探索で、check() の手を何手まで広げるか（既定 3）
//   k1, k2                    局面のハッシュ（32ビット2つ）
//   over() → null | 整数      その場で勝負がついていれば手番から見た値（無ければ省く）
//   draw() → 整数          同じ局面にもどったときの値（引き分けでないゲームだけ）
//   stuck(ply) → 整数         指せる手が無いときの値
(function (global) {
  'use strict';
  const MATE = 1000000, TTN = 1 << 18;
  let ttK, ttM, ttV, ttD;
  function clear() { ttK = new Int32Array(TTN); ttM = new Int32Array(TTN); ttV = new Int32Array(TTN); ttD = new Int8Array(TTN * 2); }

  function search(P, o) {
    if (!ttK || o.fresh !== false) clear();
    const end = Date.now() + (o.ms || 1000), maxD = o.depth || 40, hist = new Map(), kill = [], cap = o.nodes || Infinity;   // cap は解析用：調べる局面数の上限
    let nodes = 0, stop = false;
    const path = (o.past || []).slice();       // これまでの局面のハッシュ（くり返しを引き分けとみるため）
    const tick = () => { if ((++nodes & 1023) === 0 && Date.now() > end) stop = true; if (nodes > cap) stop = true; return stop; };
    const sorted = (ms, tm, ply) => {
      const k = kill[ply] || [], a = ms.map((m) => { const x = P.order(m); return [m === tm ? 1e9 : x > 0 ? 1e6 + x : m === k[0] ? 9e5 : m === k[1] ? 8e5 : (hist.get(m) || 0) + x, m]; });
      a.sort((x, y) => y[0] - x[0]); return a;
    };
    function quiet(a, b, ply, left) {
      if (tick()) return 0;
      const e = P.over && P.over(ply); if (e != null) return e;
      const chk = left > 0 && P.check(); let best = -MATE + ply;
      if (!chk) { best = P.value(); if (best >= b || left <= -8) return best; if (best > a) a = best; }
      let any = false;
      for (const [, m] of sorted(P.gen(!chk), 0, ply)) {
        if (!P.make(m)) continue; any = true;
        const v = -quiet(-b, -a, ply + 1, left - 1); P.undo(); if (stop) return 0;
        if (v > best) { best = v; if (v > a) a = v; if (v >= b) break; }
      }
      return chk && !any ? P.stuck(ply) : best;
    }
    function ab(d, a, b, ply, nul) {
      if (tick()) return 0;
      const e = P.over && P.over(ply); if (e != null) return e;
      if (ply && o.rep !== false) for (let i = path.length - 2; i >= 0 && i >= path.length - 40; i -= 2) if (path[i] === P.k1) return P.draw ? P.draw() : o.draw || 0;
      const chk = P.check(); if (chk) d++;
      if (d <= 0) return quiet(a, b, ply, P.qleft || 3);
      const i = (P.k1 >>> 0) & (TTN - 1), hit = ttK[i] === P.k2; let tm = 0;
      if (hit) {
        tm = ttM[i]; const v = ttV[i], f = ttD[i * 2 + 1];
        if (ply && ttD[i * 2] >= d && Math.abs(v) < MATE - 500 && (f === 0 || (f === 1 && v >= b) || (f === 2 && v <= a))) return v;
      }
      if (nul && !chk && d >= 3 && P.pass && P.value() >= b) {
        P.pass(); const v = -ab(d - 3, -b, -b + 1, ply + 1, false); P.unpass(); if (stop) return 0; if (v >= b) return b;
      }
      let best = -MATE * 2, bm = 0, a0 = a, n = 0; path.push(P.k1);
      for (const [s, m] of sorted(P.gen(false), tm, ply)) {
        if (!P.make(m)) continue; n++;
        let v;
        if (n === 1) v = -ab(d - 1, -b, -a, ply + 1, true);
        else {
          const r = n > 5 && d >= 3 && !chk && s < 5e5 ? (n > 14 && d >= 5 ? 2 : 1) : 0;
          v = -ab(d - 1 - r, -a - 1, -a, ply + 1, true);
          if (v > a && (r || v < b)) v = -ab(d - 1, -b, -a, ply + 1, true);
        }
        P.undo(); if (stop) { path.pop(); return 0; }
        if (v > best) { best = v; bm = m; if (v > a) a = v; if (v >= b) { if (P.order(m) <= 0) { kill[ply] = [m, (kill[ply] || [])[0]]; hist.set(m, Math.min(7e5, (hist.get(m) || 0) + d * d)); } break; } }
      }
      path.pop(); if (!n) return P.stuck(ply);
      ttK[i] = P.k2; ttM[i] = bm; ttV[i] = best; ttD[i * 2] = d; ttD[i * 2 + 1] = best >= b ? 1 : best <= a0 ? 2 : 0;
      return best;
    }
    // 根元。noise があるとき（よわいCPU）は、全部の手を同じ深さで読んで、点にばらつきを足して選ぶ
    let roots = P.gen(false).filter((m) => { if (!P.make(m)) return false; P.undo(); return true; }), res = { m: roots[0], v: 0, d: 0 };
    if (o.avoid) { const r = roots.filter((m) => !o.avoid.includes(m)); if (r.length) roots = r; }
    if (roots.length <= 1 && !o.score) return { m: roots[0], v: 0, d: 0, n: 1 };
    let ord = roots.map((m) => [P.order(m), m]).sort((x, y) => y[0] - x[0]).map((x) => x[1]);
    path.push(P.k1);
    for (let d = 1; d <= maxD; d++) {
      let a = -MATE * 2, bm = null; const sc = [];
      for (const m of ord) {
        P.make(m); let v;
        if (o.noise) v = -ab(d - 1, -MATE * 2, MATE * 2, 1, true);
        else if (bm === null) v = -ab(d - 1, -MATE * 2, -a, 1, true);
        else { v = -ab(d - 1, -a - 1, -a, 1, true); if (v > a && !stop) v = -ab(d - 1, -MATE * 2, -a, 1, true); }
        P.undo(); if (stop) break;
        sc.push([v, m]); if (v > a) { a = v; bm = m; }
      }
      if (stop && (!bm || d > 1 && sc.length < 1)) break;
      if (o.noise && sc.length === ord.length) { const z = sc.map(([v, m]) => [v + (Math.abs(v) > MATE / 2 ? 0 : (Math.random() + Math.random() - 1) * o.noise), m, v]).sort((x, y) => y[0] - x[0])[0]; res = { m: z[1], v: z[2], d }; }
      else if (bm !== null && !(stop && o.noise)) res = { m: bm, v: a, d };
      if (stop || Math.abs(a) > MATE - 500 || Date.now() > end - (o.ms || 1000) * 0.45) break;
      if (bm !== null) ord = [bm, ...ord.filter((m) => m !== bm)];
    }
    res.n = nodes; return res;
  }
  /** 乱数の表（いつも同じ並び） */
  function zobrist(n, seed) {
    let x = seed || 0x9E3779B9; const a = new Int32Array(n);
    for (let i = 0; i < n; i++) { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; a[i] = x; }
    return a;
  }
  global.BGSearch = { search, zobrist, MATE };
})(typeof self !== 'undefined' ? self : globalThis);
