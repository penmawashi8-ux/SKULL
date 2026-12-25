// スピードのルールとCPU。0番の席が赤、1番の席が黒。番は無く、出せる人から出す。
// 局面 S：f 手前の4枚（-1=空き）、pile 自分の山、c 台の2つ（いちばん上の札）、n 台に重なった枚数
// 手：手前の位置*2 + 台の番号。'flip'（自動）＝2人同時に台へ1枚ずつめくる
(function (root) {
  'use strict';
  const near = (a, b) => { const d = Math.abs(a % 13 - b % 13); return d === 1 || d === 12; };
  function start(opt) { const d = root.BGShuffle(opt.seed), red = d.filter((c) => c >= 13 && c < 39), blk = d.filter((c) => c < 13 || c >= 39); return { f: [red.splice(0, 4), blk.splice(0, 4)], pile: [red, blk], c: [-1, -1], n: [0, 0], fl: 0, by: [-1, -1], ply: 0 }; }
  const left = (S, p) => S.pile[p].length + S.f[p].filter((c) => c >= 0).length;
  const list = (S, p) => { const o = []; if (S.c[0] < 0) return o; for (let i = 0; i < 4; i++) if (S.f[p][i] >= 0) for (const k of [0, 1]) if (near(S.f[p][i], S.c[k])) o.push(i * 2 + k); return o; };
  const actors = (S) => (left(S, 0) && left(S, 1) ? [0, 1].filter((p) => list(S, p).length) : []);
  const ok = (S, p, m) => Number.isInteger(m) && m >= 0 && m < 8 && S.c[0] >= 0 && S.f[p][m >> 1] >= 0 && near(S.f[p][m >> 1], S.c[m & 1]);
  function apply(S0, p, m) {
    const S = JSON.parse(JSON.stringify(S0)); S.ply++;
    if (p < 0) { S.fl++; for (const q of [0, 1]) { let c; if (S.pile[q].length) c = S.pile[q].pop(); else { const i = S.f[q].findIndex((x) => x >= 0); c = S.f[q][i]; S.f[q][i] = -1; } S.c[q] = c; S.n[q]++; S.by[q] = -1; } return S; }
    const i = m >> 1, k = m & 1; S.c[k] = S.f[p][i]; S.n[k]++; S.by[k] = p; S.f[p][i] = S.pile[p].length ? S.pile[p].pop() : -1; return S;
  }
  const over = (S) => { const a = left(S, 0), b = left(S, 1); if (a && b) return null; return { score: [a, b], rank: [a > b ? 1 : 0, b > a ? 1 : 0] }; };
  /** 続けて何枚出せるか */
  function chain(f, c, d) { let b = 0; if (d) for (let i = 0; i < 4; i++) if (f[i] >= 0) for (const k of [0, 1]) if (near(f[i], c[k])) { const g = f.slice(), e = c.slice(); e[k] = f[i]; g[i] = -1; const v = 1 + chain(g, e, d - 1); if (v > b) b = v; } return b; }
  function think(S, p, lv) {
    const L = list(S, p); if (!L.length) return null; if (lv < 3) return L[Math.floor(Math.random() * L.length)]; let b = null;
    for (const m of L) { const T = apply(S, p, m); let v = chain(T.f[p], T.c, 3) * 10 - (lv > 3 ? list(T, p ^ 1).length * 3 : 0) + Math.random(); if (!b || v > b.v) b = { v, m }; } return b.m;
  }
  root.Speed = { n: 2, start, actors, ok, apply, auto: (S) => (left(S, 0) && left(S, 1) && !list(S, 0).length && !list(S, 1).length ? { m: 'flip', ms: S.fl ? 1500 : 1300 } : null), over, think, list, left, chain, near };
})(typeof window !== 'undefined' ? window : globalThis);
