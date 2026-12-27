// キツネと猟犬のルールとCPU。8×8の黒いマス32個だけを使う。
// 局面 S：[0..3] 猟犬のいるマス（小さい順）、4 きつね、5 手番（0 きつね、1 猟犬）。マスは 0〜63。手：from | to<<6
(function (root) {
  'use strict';
  const row = (c) => c >> 3, col = (c) => c & 7, HOME = [1, 3, 5, 7], FOX = [56, 58, 60, 62], pick = (a) => a[Math.floor(Math.random() * a.length)];
  const diag = (c, ds) => { const o = []; for (const d of ds) for (const e of [-1, 1]) { const r = row(c) + d, k = col(c) + e; if (r >= 0 && r < 8 && k >= 0 && k < 8) o.push(r * 8 + k); } return o; };
  const DOWN = Array.from({ length: 64 }, (_, c) => diag(c, [1])), ALL = Array.from({ length: 64 }, (_, c) => diag(c, [-1, 1]));
  const start = (opt) => [...HOME, FOX[opt && Number.isInteger(opt.at) ? opt.at : 2], 0], turn = (S) => S[5];
  function legal(S) { if (!S[5]) return ALL[S[4]].filter((x) => !S.slice(0, 4).includes(x)).map((x) => S[4] | x << 6); const o = []; for (let i = 0; i < 4; i++) for (const x of DOWN[S[i]]) if (!S.slice(0, 5).includes(x)) o.push(S[i] | x << 6); return o; }
  function apply(S, m) { const a = m & 63, b = m >> 6, h = S.slice(0, 4).map((x) => (S[5] && x === a ? b : x)).sort((x, y) => x - y); return [...h, S[5] ? S[4] : b, S[5] ^ 1]; }
  const past = (S) => row(S[4]) <= row(S[0]);                   // いちばん後ろの猟犬より奥へ抜けた。猟犬は後ろへもどれないので、もう止められない
  function result(H) { const S = H[H.length - 1]; if (past(S)) return { w: 0, why: 'past' }; if (!legal(S).length) return S[5] ? { w: 0, why: 'stuck' } : { w: 1, why: 'trap' }; return null; }

  /* ── 全部の局面の勝ち負け。猟犬はもどれないので、猟犬が進みきった形から順に、1回なぞるだけで決まる ── */
  const N32 = Array.from({ length: 32 }, (_, i) => (i >> 2) * 8 + (i & 3) * 2 + ((i >> 2) & 1 ? 0 : 1)), TO = new Int8Array(64).fill(-1); N32.forEach((c, i) => { TO[c] = i; });
  const B = Array.from({ length: 33 }, (_, n) => { const r = [1]; for (let k = 1; k < 5; k++) r.push(r[k - 1] * (n - k + 1) / k); return r; }), idx = (a, b, c, d) => a + B[b][2] + B[c][3] + B[d][4], SETS = B[32][4];
  let T = null;                                                 // T.f[猟犬*32+きつね]：きつねの番、T.h：猟犬の番。正はきつねの勝ち、負は猟犬の勝ち。大きさは、あと何手か
  function solve() {
    if (T) return T; const f = new Int8Array(SETS * 32), h = new Int8Array(SETS * 32), dn = N32.map((c) => DOWN[c].map((x) => TO[x])), al = N32.map((c) => ALL[c].map((x) => TO[x])), sets = [];
    for (let d = 3; d < 32; d++) for (let c = 2; c < d; c++) for (let b = 1; b < c; b++) for (let a = 0; a < b; a++) sets.push([(a >> 2) + (b >> 2) + (c >> 2) + (d >> 2), a, b, c, d]); sets.sort((x, y) => y[0] - x[0]);
    const best = (V) => { let w = 0, l = 0; for (const v of V) { if (v > 0) { if (!w || v < w) w = v; } else if (v < l) l = v; } return [w, l]; };
    for (const [, a, b, c, d] of sets) {
      const q = [a, b, c, d], s = idx(a, b, c, d) * 32, top = a >> 2;
      for (let x = 0; x < 32; x++) {                              // 猟犬の番
        if (q.includes(x)) continue; if (x >> 2 <= top) { h[s + x] = f[s + x] = 1; continue; } let any = 0, win = 0, lose = 0;
        for (let i = 0; i < 4; i++) for (const y of dn[q[i]]) { if (y === x || q.includes(y)) continue; any = 1; const z = q.slice(); z[i] = y; z.sort((u, v) => u - v); const k = z[0] >> 2 >= x >> 2 ? 1 : f[idx(z[0], z[1], z[2], z[3]) * 32 + x]; if (k < 0) { if (!lose || k > lose) lose = k; } else if (k > win) win = k; }
        h[s + x] = !any ? 1 : lose ? lose - 1 : win + 1;
      }
      for (let x = 0; x < 32; x++) {                              // きつねの番（猟犬の番の値だけで決まる）
        if (q.includes(x) || x >> 2 <= top) continue; const v = []; for (const y of al[x]) if (!q.includes(y)) v.push(h[s + y]); const [w, l] = best(v); f[s + x] = !v.length ? -1 : w ? w + 1 : l - 1;
      }
    }
    return (T = { f, h });
  }
  const val = (S) => { solve(); const q = S.slice(0, 4).map((c) => TO[c]); return (S[5] ? T.h : T.f)[idx(...q) * 32 + TO[S[4]]]; };
  function think(H, opt, level) {
    const S = H[H.length - 1], L = legal(S), me = S[5] ? -1 : 1, v = L.map((m) => { const N = apply(S, m); return [m, (past(N) ? 1 : val(N)) * me, N]; }), g = v.filter((x) => x[1] > 0), slip = [0.75, 0.3, 0.06, 0][level - 1];
    if (Math.random() < slip) { const z = me > 0 && level > 1 ? v.filter((x) => row(x[0] >> 6) < row(S[4])) : v; return pick(z.length && Math.random() < 0.7 ? z : v)[0]; }
    if (g.length) { const b = Math.min(...g.map((x) => x[1])); return pick(g.filter((x) => x[1] === b))[0]; }
    // 負けの形：相手の正しい手がいちばん少なくなる手を選ぶ
    const s = v.map((x) => { const R = legal(x[2]), ok = R.filter((m) => { const N = apply(x[2], m); return !past(N) && val(N) * me < 0; }).length; return [x[0], ok / Math.max(1, R.length) + (x[1] > -6 ? 1 : 0) + Math.random() * 0.02]; }), b = Math.min(...s.map((x) => x[1])); return s.find((x) => x[1] === b)[0];
  }
  const deal = (o) => ({ ...o, at: o.mix ? Math.floor(Math.random() * 4) : 2 }), validOpt = (o) => Number.isInteger(o.at) && o.at >= 0 && o.at < 4;
  root.FoxHounds = { start, turn, legal, apply, result, think, deal, validOpt, solve, val, past, idx, N32, TO, DOWN, ALL, FOX, HOME, SETS, steps: (m) => [m & 63, m >> 6] };
  if (typeof importScripts === 'function') onmessage = (e) => { const d = e.data; postMessage({ id: d.id, m: think(d.H, d.opt, d.level) }); };
})(typeof self !== 'undefined' ? self : globalThis);
