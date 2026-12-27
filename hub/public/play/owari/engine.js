// オワリ（アフリカのマンカラ、アバパの決まり）のルールとCPU。
// 局面 S：[0..5] 先手の穴（左から）、[6..11] 後手の穴、12・13 取った数、14 手番、15 取らない手の数。手：穴の番号
(function (root) {
  'use strict';
  if (typeof importScripts === 'function') importScripts('/play/lib/search.js');
  const G = root.BGSearch, Z1 = G.zobrist(12 * 49 + 1, 2002), Z2 = G.zobrist(12 * 49 + 1, 889), LONG = 100, side = (p) => (p > 5 ? 1 : 0);
  const start = () => [4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 0, 0, 0, 0], turn = (S) => S[14];
  /** 穴 p の種をまく（もとの穴はとばす）。最後の1つから手前へ、相手側で2つか3つになった穴を取る。相手の種を全部取ってしまう形なら、取らない */
  function sow(b, p) {
    let n = b[p], i = p; const me = side(p); b[p] = 0; while (n) { i = (i + 1) % 12; if (i !== p) { b[i]++; n--; } } if (side(i) === me) return 0;
    let j = i, got = 0; while (side(j) !== me && (b[j] === 2 || b[j] === 3)) { got += b[j]; if (j === 0) { j = 11; break; } j--; } if (!got) return 0;
    let all = 0; for (let k = (1 - me) * 6, e = k + 6; k < e; k++) all += b[k]; if (all === got) return 0;
    for (j = i; side(j) !== me && (b[j] === 2 || b[j] === 3); j--) { b[j] = 0; if (j === 0) break; } return got;
  }
  const has = (b, t) => { for (let k = t * 6; k < t * 6 + 6; k++) if (b[k]) return true; return false; }, reach = (b, p) => b[p] > 5 - p % 6;
  /** 打てる穴。相手の側が空なら、相手に種が届く手だけ */
  function gen(b, t) { const o = [], must = !has(b, t ^ 1); for (let k = t * 6; k < t * 6 + 6; k++) if (b[k] && (!must || reach(b, k))) o.push(k); return o; }
  const legal = (S) => gen(S, S[14]);
  function apply(S, m) { const T = S.slice(), g = sow(T, m); T[12 + S[14]] += g; T[14] ^= 1; T[15] = g ? 0 : S[15] + 1; return T; }
  const total = (S) => [0, 1].map((t) => S[12 + t] + S.slice(t * 6, t * 6 + 6).reduce((a, b) => a + b, 0));     // 終わったとき、盤に残った種は、その側の人のもの
  const fin = (S, why) => { const [a, b] = total(S); return { w: a === b ? -1 : a > b ? 0 : 1, why }; };
  function result(H) {
    const S = H[H.length - 1]; if (S[12] > 24) return { w: 0, why: 'most' }; if (S[13] > 24) return { w: 1, why: 'most' }; if (S[12] === 24 && S[13] === 24) return { w: -1, why: 'even' }; if (!legal(S).length) return fin(S, 'end'); if (S[15] >= LONG) return fin(S, 'rep');
    if (S[15] >= 8) { const k = S.slice(0, 15).join(); let n = 0; for (let i = H.length - 1; i >= 0 && i >= H.length - 1 - S[15]; i -= 2) if (H[i].slice(0, 15).join() === k) n++; if (n >= 3) return fin(S, 'rep'); } return null;
  }
  function board(S) {
    const b = S.slice(0, 12), sc = [S[12], S[13]], st = []; let t = S[14];
    const key = () => { let x = 0, y = 0; for (let i = 0; i < 12; i++) { const k = i * 49 + b[i]; x ^= Z1[k]; y ^= Z2[k]; } if (t) { x ^= Z1[588]; y ^= Z2[588]; } P.k1 = x ^ Math.imul(sc[0] - sc[1], 0x9E3779B1); P.k2 = y ^ Math.imul(sc[0] - sc[1], 0x85EBCA6B); };
    const ends = () => { const m = [0, 0]; for (let i = 0; i < 12; i++) m[i > 5 ? 1 : 0] += b[i]; return (sc[t] + m[t] - sc[t ^ 1] - m[t ^ 1]) * 100; };
    const P = {
      k1: 0, k2: 0, gen: (c) => (c ? [] : gen(b, t)), check: () => false,
      order(m) { const n = b[m], e = (m + n) % 12; return n < 12 && side(e) !== side(m) && (b[e] === 1 || b[e] === 2) ? 500 + b[e] : 0; },
      over: (ply) => (sc[t] > 24 ? G.MATE - ply : sc[t ^ 1] > 24 ? -G.MATE + ply : !gen(b, t).length ? (ends() > 0 ? G.MATE - ply : ends() < 0 ? -G.MATE + ply : 0) : null), stuck: () => ends(), draw: () => ends(),
      make(m) { st.push([b.slice(), sc.slice(), P.k1, P.k2]); sc[t] += sow(b, m); t ^= 1; key(); return true; },
      undo() { const [x, y, u, v] = st.pop(); for (let i = 0; i < 12; i++) b[i] = x[i]; sc[0] = y[0]; sc[1] = y[1]; t ^= 1; P.k1 = u; P.k2 = v; },
      value() { let v = (sc[t] - sc[t ^ 1]) * 100; for (let i = 0; i < 12; i++) { const me = side(i) === t; let q = b[i] ? 6 : 0; if (b[i] === 1 || b[i] === 2) q -= 14; if (b[i] > 11) q += 30; v += me ? q : -q; } return v; },      // 1つか2つの穴はねらわれやすい。12個以上の大きな穴は強い
    };
    key(); return P;
  }
  const LV = [null, { depth: 1, noise: 500, ms: 200 }, { depth: 3, noise: 120, ms: 400 }, { depth: 7, ms: 700 }, { ms: 2000 }], run = (H, o) => G.search(board(H[H.length - 1]), { ...o, past: H.slice(-60, -1).map((S) => board(S).k1) });
  function think(H, opt, level, o) { const p = { ...LV[level], ...o }; if (level > 2 && H.length < 4) Object.assign(p, { noise: 40, depth: 6 }); const r = run(H, p); return legal(H[H.length - 1]).includes(r.m) ? r.m : legal(H[H.length - 1])[0]; }
  const cell = (p) => (p < 6 ? 6 + p : 11 - p);                 // 盤は2段6列。下の段が先手、左から右へ。上の段は右から左へ
  root.Owari = { start, turn, legal, apply, result, think, run, board, sow, total, cell, pit: (c) => (c > 5 ? c - 6 : 11 - c), LV, LONG, steps: (m) => [cell(m)], validOpt: () => true };
  if (typeof importScripts === 'function') onmessage = (e) => { const d = e.data; postMessage({ id: d.id, m: think(d.H, d.opt, d.level) }); };
})(typeof self !== 'undefined' ? self : globalThis);
