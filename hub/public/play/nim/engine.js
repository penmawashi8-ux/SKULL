// 石取りゲーム（ニム）のルールとCPU。石は4列。
// 局面 S：[0..3] 各列の残り、4 手番、[5..8] はじめの数。手：列*8 + 残す数
(function (root) {
  'use strict';
  const BASE = [1, 3, 5, 7], sum = (S) => S[0] + S[1] + S[2] + S[3], xor = (S) => S[0] ^ S[1] ^ S[2] ^ S[3], big = (S) => S.slice(0, 4).filter((x) => x > 1).length, pick = (a) => a[Math.floor(Math.random() * a.length)];
  const start = (opt) => { const r = (opt && opt.rows) || BASE; return [...r, 0, ...r]; }, turn = (S) => S[4];
  function legal(S) { const o = []; for (let r = 0; r < 4; r++) for (let k = 0; k < S[r]; k++) o.push(r * 8 + k); return o; }
  function apply(S, m) { const T = S.slice(); T[m >> 3] = m & 7; T[4] ^= 1; return T; }
  function result(H, opt) { const S = H[H.length - 1]; return sum(S) ? null : { w: opt.last ? S[4] ^ 1 : S[4], why: opt.last ? 'took' : 'mis' }; }     // last：最後の石を取った人の勝ち
  const cellOf = (S, r, i) => r * 7 + ((7 - S[5 + r]) >> 1) + i, steps = (m, S) => { const c = cellOf(S, m >> 3, m & 7); return [c, c]; };
  const deal = (o) => { let r = BASE; if (o.mix) do r = BASE.map(() => 1 + Math.floor(Math.random() * 7)).sort((a, b) => a - b); while (sum(r) < 12 || !big(r)); return { ...o, rows: r.slice() }; };
  const validOpt = (o) => Array.isArray(o.rows) && o.rows.length === 4 && o.rows.every((x) => Number.isInteger(x) && x > 0 && x < 8);
  /** 手番の人が、正しく取れば勝てる形か（ブートンの定理）。最後を取ると負けの遊びでは、1個だけの列しか残っていないときだけ逆になる */
  function win(S, opt) { if (opt.last || big(S)) return xor(S) !== 0; return sum(S) % 2 === 0; }
  const good = (S, opt) => legal(S).filter((m) => !win(apply(S, m), opt));
  function think(H, opt, level) {
    const S = H[H.length - 1], L = legal(S), g = good(S, opt), near = [0, 6, 10, 99][level - 1]; if (g.length && sum(S) <= near) return pick(g); if (level === 1) return pick(L);
    if (level === 4) { const one = L.filter((m) => (m & 7) === S[m >> 3] - 1), b = Math.max(...one.map((m) => S[m >> 3])); return pick(one.filter((m) => S[m >> 3] === b)); }        // 勝てない形では、1個だけ取って長引かせる
    const safe = L.filter((m) => { const T = apply(S, m); return sum(T) && !(level > 2 && big(T) < 2 && win(T, opt)); }); return pick(safe.length ? safe : L);
  }
  root.Nim = { start, turn, legal, apply, result, steps, deal, validOpt, think, win, good, xor, sum, big, cellOf, BASE };
  if (typeof importScripts === 'function') onmessage = (e) => { const d = e.data; postMessage({ id: d.id, m: think(d.H, d.opt, d.level) }); };
})(typeof self !== 'undefined' ? self : globalThis);
