// 連珠のルールとCPU。15×15、黒だけに三々・四々・長連の禁じ手がある。
// 局面 S：[0..224] 盤（1黒 2白）、225 手番(0黒 1白)、226 最後の手。手：置く点
(function (root) {
  'use strict';
  if (typeof importScripts === 'function') importScripts('/play/lib/search.js');
  const G = root.BGSearch, N = 15, NN = 225, DX = [1, 0, 1, 1], DY = [0, 1, 1, -1], Z1 = G.zobrist(3 * 225 + 1, 5), Z2 = G.zobrist(3 * 225 + 1, 1515);
  // LINE[向き][点]：その点を通る列の、-5〜+5 の点（盤の外は -1）
  const LINE = [0, 1, 2, 3].map((d) => Array.from({ length: NN }, (_, s) => { const o = []; for (let k = -5; k < 6; k++) { const x = s % N + DX[d] * k, y = ((s / N) | 0) + DY[d] * k; o.push(x < 0 || y < 0 || x >= N || y >= N ? -1 : y * N + x); } return o; }));
  const start = () => { const S = new Array(227).fill(0); S[226] = -1; return S; };
  /** p を通る向き d の、同じ色のつながりの長さ */
  function runLen(b, p, d, c) { const L = LINE[d][p]; let n = 1; for (let k = 6; k < 11 && L[k] >= 0 && b[L[k]] === c; k++) n++; for (let k = 4; k >= 0 && L[k] >= 0 && b[L[k]] === c; k--) n++; return n; }

  const RULE = { free: false, both: false };                              // 解析用：true にすると禁じ手なし（黒も長連で勝ち）
  /* ── 禁じ手（黒）。b の p は、これから置く空き点 ── */
  /** p に黒があるとき、向き d で「あと1つで五」になる点。p をふくむ五だけ */
  function fives(b, p, d) { const L = LINE[d][p], o = []; for (let k = 1; k < 10; k++) { const e = L[k]; if (k === 5 || e < 0 || b[e]) continue; b[e] = 1; let n = 1, has = 0; for (let j = k + 1; j < 11 && L[j] >= 0 && b[L[j]] === 1; j++) { n++; if (j === 5) has = 1; } for (let j = k - 1; j >= 0 && L[j] >= 0 && b[L[j]] === 1; j--) { n++; if (j === 5) has = 1; } b[e] = 0; if (n === 5 && has) o.push(e); } return o; }
  const fours = (b, p, d) => { const f = fives(b, p, d); return f.length > 1 && runLen(b, p, d, 1) !== 4 ? 2 : f.length ? 1 : 0; };
  /** 三：あと1つで「両はしの空いた四」になる。その点が禁じ手なら、三とは数えない */
  function three(b, p, d, deep) {
    const L = LINE[d][p]; for (let k = 1; k < 10; k++) { const e = L[k]; if (k === 5 || e < 0 || b[e]) continue; b[e] = 1; const ok = runLen(b, e, d, 1) === 4 && runLen(b, p, d, 1) === 4 && Math.abs(k - 5) < 4 && linked(b, L, k) && fives(b, p, d).length === 2; b[e] = 0; if (ok && (deep > 3 || !foul(b, e, deep + 1))) return true; }
    return false;
  }
  const linked = (b, L, k) => { for (let j = Math.min(k, 5); j <= Math.max(k, 5); j++) if (L[j] < 0 || b[L[j]] !== 1) return false; return true; };
  /** 禁じ手なら種類、ちがえば '' */
  function foul(b, p, deep) {
    if (RULE.free) return ''; b[p] = 1; let r = '', f = 0, t = 0; const n = [0, 1, 2, 3].map((d) => runLen(b, p, d, 1));
    if (n.includes(5)) { b[p] = 0; return ''; } if (n.some((x) => x > 5)) r = 'over';
    if (!r) { for (let d = 0; d < 4; d++) f += fours(b, p, d); if (f > 1) r = 'four'; }
    if (!r) { for (let d = 0; d < 4 && t < 2; d++) if (!fours(b, p, d) && three(b, p, d, deep || 0)) t++; if (t > 1) r = 'three'; }
    b[p] = 0; return r;
  }
  const stones = (S) => { let n = 0; for (let i = 0; i < NN; i++) if (S[i]) n++; return n; };
  const near = (p, k) => Math.abs(p % N - 7) <= k && Math.abs(((p / N) | 0) - 7) <= k;
  function legal(S) {
    const n = stones(S), o = [], b = S.slice(0, NN); if (!n) return [112];                               // 1手目はまん中、2手目は3×3、3手目は5×5の中
    for (let p = 0; p < NN; p++) if (!b[p] && (n > 2 || near(p, n)) && (S[225] || !foul(b, p))) o.push(p); return o;
  }
  const apply = (S, m) => { const A = S.slice(); A[m] = S[225] + 1; A[225] ^= 1; A[226] = m; return A; };
  function result(H) {
    const S = H[H.length - 1], m = S[226]; if (m < 0) return null; const c = S[m]; for (let d = 0; d < 4; d++) { const n = runLen(S, m, d, c); if (c === 1 && !RULE.free ? n === 5 : n > 4) return { w: c - 1, why: 'five' }; }
    if (S.indexOf(0) >= NN || S.indexOf(0) < 0) return { w: -1, why: 'full' }; if (H.length > 100 && !legal(S).length) return { w: 1, why: 'foul' }; return null;
  }

  /* ── CPU：1つの向きの前後4マスを16ビットで表し、置いたときの形を表から引く ── */
  let CAT = null; const SC = [0, 4, 14, 26, 90, 110, 1500, 6000];                                       // 7五 6止められない四 5四 4三 3ねむり三 2二 1ねむり二
  function tables() {
    CAT = [1, 2].map((me) => {
      const T = new Int8Array(65536).fill(-1), at = (k, i) => k >> (2 * i) & 3;
      const go = (k) => { if (T[k] >= 0) return T[k]; let n = 1; for (let i = 4; i < 8 && at(k, i) === me; i++) n++; for (let i = 3; i >= 0 && at(k, i) === me; i--) n++; if (n > 4) return (T[k] = 7); let s = 0, top = 0; for (let i = 0; i < 8; i++) if (!at(k, i)) { const v = go(k | me << 2 * i); if (v === 7) s++; else if (v > top) top = v; } return (T[k] = s > 1 ? 6 : s ? 5 : top === 6 ? 4 : top === 5 ? 3 : top === 4 ? 2 : top === 3 ? 1 : 0); };
      for (let k = 0; k < 65536; k++) go(k); return T;
    });
  }
  function board(S) {
    if (!CAT) tables();
    const b = new Int8Array(NN), K = [0, 1, 2, 3].map(() => new Uint16Array(NN)), sc = [new Int32Array(NN), new Int32Array(NN)], top = [new Int8Array(NN), new Int8Array(NN)], st = []; let t = S[225], cnt = 0, won = false; const tot = [0, 0];
    for (let i = 0; i < NN; i++) { b[i] = S[i]; if (S[i]) cnt++; }
    const pt = (s, c) => { let v = 0, hi = 0, n4 = 0, n3 = 0; for (let d = 0; d < 4; d++) { const q = CAT[c][K[d][s]]; v += SC[q]; if (q > hi) hi = q; if (q === 5) n4++; else if (q === 4) n3++; } if (hi < 6) { if (n4 > 1 || (n4 && n3)) { if (c || RULE.both) hi = 6; else if (n4 < 2) hi = 6; v += 1100; } else if (n3 > 1 && (c || RULE.both)) v += 500; } sc[c][s] = v; top[c][s] = hi; };
    const both = (s, sign) => { if (b[s]) return; tot[0] += sign * Math.min(400, sc[0][s]); tot[1] += sign * Math.min(400, sc[1][s]); };
    function set(p, v, was) {                                                                             // p の中身が was→v に変わったことを、まわりに伝える
      for (let d = 0; d < 4; d++) { const L = LINE[d][p]; for (let k = 1; k < 10; k++) { const s = L[k]; if (k === 5 || s < 0) continue; K[d][s] = K[d][s] & ~(3 << 2 * SLOT[k]) | v << 2 * SLOT[k]; if (!b[s]) { both(s, -1); pt(s, 0); pt(s, 1); both(s, 1); } } }
    }
    // L[k] から見た p の位置：k<5 なら p は後ろ側（+5-k）、k>5 なら前側
    const SLOT = Array.from({ length: 11 }, (_, k) => (k < 5 ? 3 + (5 - k) : k > 5 ? 4 - (k - 5) : -1));
    for (let d = 0; d < 4; d++) for (let s = 0; s < NN; s++) { let k = 0; for (let j = 0; j < 8; j++) { const e = LINE[d][s][j < 4 ? 1 + j : 2 + j]; k |= (e < 0 ? 3 : b[e]) << 2 * j; } K[d][s] = k; }
    for (let s = 0; s < NN; s++) { pt(s, 0); pt(s, 1); both(s, 1); }
    const P = {
      k1: 0, k2: 0, qleft: 0,
      gen(four) {
        const o = [], w = t ^ 1; let five = -1, bl = [], o4 = [], d4 = [];
        for (let s = 0; s < NN; s++) { if (b[s]) continue; const a = top[t][s], q = top[w][s]; if (a === 7 && (t || exact(s))) { five = s; break; } if (q === 7 && (w || exactB(s))) bl.push(s); if (a >= 5) o4.push(s); if (q === 6) d4.push(s); }
        if (five >= 0) return [five + 1]; if (bl.length) return four && !P.check() ? [] : bl.map((x) => x + 1); if (four) return o4.map((x) => x + 1);
        for (let s = 0; s < NN; s++) if (!b[s]) { const v = sc[t][s] * 1.15 + sc[w][s]; if (v > (cnt < 4 ? -1 : 8)) o.push([v, s]); }
        o.sort((x, y) => y[0] - x[0]); let r = o.slice(0, P.width || 14).map((x) => x[1]);
        if (d4.length) r = [...new Set([...o4, ...d4, ...r.filter((s) => top[w][s] > 2 || top[t][s] > 4)])]; if (!r.length) for (let s = 0; s < NN && r.length < 5; s++) if (!b[s] && near(s, Math.max(1, Math.min(7, cnt)))) r.push(s);
        return r.map((x) => x + 1);                                                                          // 探索の側で 0 は「手なし」なので、1ずらす
      },
      order: (m) => { const s = m - 1, w = t ^ 1; return Math.max(1, Math.round(sc[t][s] * 1.2 + sc[w][s])) + (top[t][s] > 5 ? 9e4 : 0); },
      make(m) {
        const s = m - 1; if (t === 0 && risky(s) && foul(b, s)) return false; const win = top[t][s] === 7 && (t || exact(s));
        st.push([s, P.k1, P.k2, won, tot[0], tot[1]]); both(s, -1); b[s] = t + 1; cnt++; set(s, t + 1); won = !!win; P.k1 ^= Z1[(t + 1) * 225 + s] ^ Z1[675]; P.k2 ^= Z2[(t + 1) * 225 + s] ^ Z2[675]; t ^= 1; return true;
      },
      undo() { const x = st.pop(), s = x[0]; t ^= 1; b[s] = 0; cnt--; pt(s, 0); pt(s, 1); set(s, 0); tot[0] = x[4]; tot[1] = x[5]; P.k1 = x[1]; P.k2 = x[2]; won = x[3]; },
      over: (ply) => (won ? -G.MATE + ply : cnt === NN ? 0 : null),
      check() { const w = t ^ 1; for (let s = 0; s < NN; s++) if (!b[s] && top[w][s] === 7) return true; return false; },
      stuck: (ply) => (cnt >= NN ? 0 : -G.MATE + ply),
      value: () => tot[t] * 1.25 - tot[t ^ 1] | 0,
    };
    const exact = (s) => { for (let d = 0; d < 4; d++) if (CAT[0][K[d][s]] === 7) { b[s] = 1; const n = runLen(b, s, d, 1); b[s] = 0; if (n === 5 || (RULE.free && n > 5)) return true; } return false; }, exactB = exact;
    const risky = (s) => { let n = 0; for (let d = 0; d < 4; d++) { const q = CAT[0][K[d][s]]; if (q === 7) return true; if (q > 3) n += q === 6 ? 2 : 1; } return n > 1; };
    for (let s = 0; s < NN; s++) if (b[s]) { P.k1 ^= Z1[b[s] * 225 + s]; P.k2 ^= Z2[b[s] * 225 + s]; } if (t) { P.k1 ^= Z1[675]; P.k2 ^= Z2[675]; }
    P._ = { b, K, top, sc, tot }; return P;
  }
  const LV = [null, { depth: 1, noise: 260, ms: 400, width: 10 }, { depth: 2, noise: 60, ms: 700, width: 12 }, { ms: 900, depth: 6, width: 12 }, { ms: 2800, width: 14 }];
  function run(H, o) { const P = board(H[H.length - 1]); P.width = o.width; const r = G.search(P, { ...o, rep: false }); r.m--; return r; }
  function think(H, opt, level) {
    const S = H[H.length - 1], L = legal(S); if (H.length < 4) { const near2 = L.filter((p) => near(p, 2)); return near2[Math.floor(Math.random() * near2.length)]; }
    let m = run(H, LV[level]).m; if (!L.includes(m)) { const P = board(S), w = S[225]; m = L.reduce((a, x) => (P._.sc[w][x] + P._.sc[w ^ 1][x] > P._.sc[w][a] + P._.sc[w ^ 1][a] ? x : a), L[0]); } return m;
  }
  root.Renju = { RULE, start, turn: (S) => S[225], legal, apply, result, think, run, foul: (S, p) => (S[p] || S[225] ? '' : foul(S.slice(0, NN), p)), stones, board, steps: (m) => [m], LV };
  if (typeof importScripts === 'function') onmessage = (e) => { const d = e.data; postMessage({ id: d.id, m: think(d.H, d.opt, d.level) }); };
})(typeof self !== 'undefined' ? self : globalThis);
