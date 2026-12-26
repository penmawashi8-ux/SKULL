// ピノクル（2人・48枚）のルールとCPU。札 c = 組*24 + マーク*6 + 強さ（0=9 1=J 2=Q 3=K 4=10 5=A）
// 手：'p12' 札を出す、'm3' その番号の役を見せる、'x' 切り札の9で10点（表の札と取りかえ）、'no' 役を見せない
(function (root) {
  'use strict';
  const su = (c) => ((c % 24) / 6) | 0, st = (c) => c % 6, face = (c) => su(c) * 13 + [8, 10, 11, 12, 9, 0][st(c)], CP = [0, 2, 3, 4, 10, 11], cp = (c) => CP[st(c)], clone = (S) => JSON.parse(JSON.stringify(S));
  const sorter = (tr) => (a, b) => ((su(b) === tr) - (su(a) === tr)) || su(a) - su(b) || st(b) - st(a) || a - b, beats = (a, b, tr) => (su(a) === su(b) ? st(a) > st(b) : su(a) === tr), goal = (o) => (o.long ? 1000 : 500);
  // 組 A：マリッジとラン、B：ピノクル、C：同じ数4枚。同じ組の役に、同じ札は使い回せない（マリッジ→ラン、ピノクル→ダブルだけは、足して伸ばせる）
  function deal(S, opt) {
    const r = root.BGRand(opt.seed + S.deal * 7919 + 11); r(); const d = Array.from({ length: 48 }, (_, i) => i); for (let i = 47; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; } const up = d[24], tr = su(up), dealer = (opt.seed + S.deal) % 2;
    Object.assign(S, { h: [0, 1].map((p) => d.slice(p * 12, p * 12 + 12).sort(sorter(tr))), up, pile: d.slice(25), tr, dealer, turn: dealer ^ 1, ph: 'play', t: [], last: null, down: [[], []], used: [{}, {}], got: [0, 0], ml: [0, 0], dix: [], k: 0, act: null, sum: null, seen: [], showed: [] }); if (!st(up)) { S.ml[dealer] += 10; S.dix.push(up); } return S;
  }
  const start = (opt) => { const S = { deal: 0, sc: [0, 0], opt0: opt }; return deal(S, opt); }, actors = (S) => (S.ph === 'end' || S.ph === 'draw' ? [] : [S.turn]);
  /** 出せる札。山があるうちは自由。無くなったら、同じマーク→切り札の順で、切り札には上の切り札を出す */
  function plays(h, lead, tr, strict) { if (lead === undefined || !strict) return h; const f = h.filter((c) => su(c) === su(lead)); if (f.length) { if (su(lead) === tr) { const g = f.filter((c) => st(c) > st(lead)); return g.length ? g : f; } return f; } const t = h.filter((c) => su(c) === tr); return t.length ? t : h; }
  const strict = (S) => S.up < 0;
  const DEF = (tr) => { const L = [{ n: 'ダブルピノクル', v: 300, g: 'B', w: [[2, 2], [13, 2]] }, { n: 'ラン', v: 150, g: 'A', w: [5, 4, 3, 2, 1].map((x) => [tr * 6 + x, 1]) }, { n: 'A 4枚', v: 100, g: 'C', w: [0, 1, 2, 3].map((s) => [s * 6 + 5, 1]) }, { n: 'K 4枚', v: 80, g: 'C', w: [0, 1, 2, 3].map((s) => [s * 6 + 3, 1]) }, { n: 'Q 4枚', v: 60, g: 'C', w: [0, 1, 2, 3].map((s) => [s * 6 + 2, 1]) }]; L.push({ n: '切り札のマリッジ', v: 40, g: 'A', w: [[tr * 6 + 3, 1], [tr * 6 + 2, 1]] }, { n: 'J 4枚', v: 40, g: 'C', w: [0, 1, 2, 3].map((s) => [s * 6 + 1, 1]) }, { n: 'ピノクル', v: 40, g: 'B', w: [[2, 1], [13, 1]] }); for (let s = 0; s < 4; s++) if (s !== tr) L.push({ n: 'マリッジ', v: 20, g: 'A', s, w: [[s * 6 + 3, 1], [s * 6 + 2, 1]] }); return L; };
  /** いま見せられる役。番号 i と、使う札 c。手から新しく出す札が1枚はいる */
  function melds(S, p) {
    const o = [], h = S.h[p], dn = S.down[p], U = S.used[p]; DEF(S.tr).forEach((M, i) => { const pick = []; for (const [f, n] of M.w) { const free = h.filter((c) => c % 24 === f && !((U[c] || []).some((u) => u[0] === M.g && !(M.n === 'ラン' && u === 'Am') && !(M.v === 300 && u === 'Bp')))); free.sort((a, b) => dn.includes(b) - dn.includes(a)); if (free.length < n) return; pick.push(...free.slice(0, n)); }
      if (pick.every((c) => dn.includes(c))) { let sw = false; for (let j = 0; j < pick.length && !sw; j++) { const alt = h.find((c) => c % 24 === pick[j] % 24 && !dn.includes(c)); if (alt !== undefined) { pick[j] = alt; sw = true; } } if (!sw) return; } o.push({ i, n: M.n, v: M.v, g: M.g, c: pick, s: M.s }); }); return o;
  }
  const dixes = (S, p) => (S.up < 0 ? [] : S.h[p].filter((c) => su(c) === S.tr && !st(c) && !S.dix.includes(c)));
  function ok(S, p, m) { if (!actors(S).includes(p) || typeof m !== 'string') return false; if (S.ph === 'meld') return m === 'no' || (m === 'x' ? dixes(S, p).length > 0 : /^m\d+$/.test(m) && melds(S, p).some((x) => 'm' + x.i === m)); return /^p\d+$/.test(m) && plays(S.h[p], S.t.length ? S.t[0][1] : undefined, S.tr, strict(S)).includes(+m.slice(1)); }
  function drawTwo(S) {                                             // 勝った人から1枚ずつ引く。最後の1枚は、表の切り札
    const w = S.turn; if (!strict(S)) { for (const p of [w, w ^ 1]) { if (S.pile.length) S.h[p].push(S.pile.pop()); else { S.h[p].push(S.up); S.up = -1; } S.h[p].sort(sorter(S.tr)); } if (S.up < 0) { S.showed = S.down[0].concat(S.down[1]); S.down = [[], []]; } } S.ph = S.h[0].length ? 'play' : 'end'; if (S.ph === 'end') close(S); return S;
  }
  function close(S) { const add = [0, 1].map((p) => S.ml[p] + S.got[p]); S.sum = { ml: S.ml.slice(), got: S.got.slice(), add }; S.sc = S.sc.map((v, p) => v + add[p]); }
  function apply(S0, p, m) {
    const S = clone(S0); if (p < 0) { if (m === 'draw') return drawTwo(S); S.deal++; return deal(S, S.opt0); } S.act = [p, m];
    if (S.ph === 'meld') {
      if (m === 'no') { S.ph = 'draw'; return S; }
      if (m === 'x') { const c = dixes(S, p)[0]; S.dix.push(c); S.ml[p] += 10; if (st(S.up)) { S.h[p] = S.h[p].filter((x) => x !== c).concat(S.up).sort(sorter(S.tr)); S.act.push(S.up); S.up = c; } if (!melds(S, p).length && !dixes(S, p).length) S.ph = 'draw'; return S; }
      const M = melds(S, p).find((x) => 'm' + x.i === m); S.ml[p] += M.v; S.act.push(M.n, M.v, M.c); for (const c of M.c) { if (!S.down[p].includes(c)) S.down[p].push(c); (S.used[p][c] = S.used[p][c] || []).push(M.g + (M.n === 'ラン' ? 'r' : M.v === 300 ? 'd' : M.g === 'A' ? 'm' : M.g === 'B' ? 'p' : 'f')); } S.ph = 'draw'; return S;
    }
    const c = +m.slice(1); S.h[p] = S.h[p].filter((x) => x !== c); S.down[p] = S.down[p].filter((x) => x !== c); S.last = null; S.t.push([p, c]); S.seen.push(c); if (S.t.length < 2) { S.turn = p ^ 1; return S; }
    const w = beats(c, S.t[0][1], S.tr) ? p : p ^ 1; S.last = { t: S.t, w }; S.got[w] += S.t.reduce((a, x) => a + cp(x[1]), 0); S.t = []; S.k++; S.turn = w; if (S.k === 24) { S.got[w] += 10; S.ph = 'end'; close(S); return S; }
    S.ph = strict(S) ? 'play' : melds(S, w).length || dixes(S, w).length ? 'meld' : 'draw'; return S;
  }
  function over(S) { if (S.ph !== 'end' || Math.max(...S.sc) < goal(S.opt0) || S.sc[0] === S.sc[1]) return null; return { score: S.sc, rank: S.sc[0] > S.sc[1] ? [0, 1] : [1, 0] }; }
  const auto = (S) => (S.ph === 'draw' ? { m: 'draw', ms: 700 } : S.ph === 'end' && !over(S) ? { m: 'next', ms: 60 } : null);

  /* ── CPU ── */
  const W0 = { meld: 1, pts: 1, tr: 14, want: 14 };
  /** 手札に c があることで見こめる、これからの役の値打ち */
  function hope(S, p, W) {
    const h = S.h[p], U = S.used[p], n = Array(24).fill(0), f = Array(24).fill(0), left = S.pile.length + 1; const gone = Array(24).fill(0); for (const c of S.seen) gone[c % 24]++; for (const c of S.down[p ^ 1]) gone[c % 24]++; for (const c of h) n[c % 24]++;
    const val = (cut) => { let v = 0; for (const M of DEF(S.tr)) { let miss = 0, dead = false, fresh = false; for (const [x, k] of M.w) { const have = h.filter((c) => c !== cut && c % 24 === x && !((U[c] || []).some((u) => u[0] === M.g && !(M.n === 'ラン' && u === 'Am') && !(M.v === 300 && u === 'Bp')))); if (have.some((c) => !S.down[p].includes(c))) fresh = true; const lack = Math.max(0, k - have.length); if (lack) { fresh = true; if (gone[x] + n[x] + lack > 2 && 2 - gone[x] - n[x] < lack) dead = true; miss += lack; } } if (dead || !fresh) continue; v += M.v * (miss === 0 ? 0.9 : miss > 4 ? 0 : Math.min(0.9, left / 24) ** 0.5 * [0, 0.38, 0.13, 0.04, 0.01][miss]); } return v; };
    const all = val(-1); for (const c of h) f[c % 24] = all - val(c); return f;
  }
  function solve(h0, h1, tr, turn, lead, ms) {                       // 山が無くなったあとは、相手の手札が全部わかる。先を読んで、取れる点を最大にする
    const T = Date.now(); let n = 0, out = false; const go = (H, t, ld, a, b) => { if (!H[0].length && !H[1].length) return [0]; if ((++n & 255) === 0 && Date.now() - T > ms) out = true; if (out) return [0]; const L = plays(H[t], ld, tr, true).slice().sort((x, y) => (ld === undefined ? st(y) - st(x) : beats(y, ld, tr) - beats(x, ld, tr) || cp(x) - cp(y))); const sg = t === turn ? 1 : -1; let best = null, seen = new Set(); for (const c of L) { if (seen.has(c % 24)) continue; seen.add(c % 24); const K = H.slice(); K[t] = H[t].filter((x) => x !== c); let v; if (ld === undefined) v = go(K, t ^ 1, c, a, b)[0]; else { const w = beats(c, ld, tr) ? t : t ^ 1, g = (cp(c) + cp(ld) + (K[0].length + K[1].length ? 0 : 10)) * (w === turn ? 1 : 0); v = g + go(K, w, undefined, a - g, b - g)[0]; } if (!best || sg * v > sg * best[0]) best = [v, c]; if (sg > 0) a = Math.max(a, v); else b = Math.min(b, v); if (a >= b) break; } return best; };
    const r = go([h0, h1], turn, lead, -1, 999); return out ? null : r[1];
  }
  function think(S, p, lv, opt, o) {
    const W = (o && o.W) || W0; if (S.ph === 'meld') { if (dixes(S, p).length && (lv > 1 || Math.random() < 0.6)) return 'x'; const L = melds(S, p).sort((a, b) => b.v - a.v); if (!L.length) return 'no'; if (lv > 2) { const roy = L.find((x) => x.n === '切り札のマリッジ'), run = L.find((x) => x.n === 'ラン'); if (roy && run && S.pile.length > 6) return 'm' + roy.i; } return 'm' + L[0].i; }   // ランより先にマリッジを見せれば、両方の点が入る
    const h = S.h[p], lead = S.t.length ? S.t[0][1] : undefined, L = plays(h, lead, S.tr, strict(S)); if (L.length === 1) return 'p' + L[0]; if (lv === 1 && Math.random() < 0.45) return 'p' + L[Math.floor(Math.random() * L.length)];
    if (strict(S)) {
      if (lv > 2 && h.length < 9) { const opp = S.h[p ^ 1]; const c = solve(p ? opp : h, p ? h : opp, S.tr, p, lead, 250); if (c !== null && c !== undefined) return 'p' + c; }            // 見えていない札＝相手の手札なので、のぞいていることにはならない
      if (lead !== undefined) { const w = L.filter((c) => beats(c, lead, S.tr)); if (w.length) return 'p' + w.sort((a, b) => (su(a) === S.tr) - (su(b) === S.tr) || (su(a) === S.tr ? st(a) - st(b) : st(b) - st(a)))[0]; return 'p' + L.slice().sort((a, b) => cp(a) - cp(b))[0]; }
      const un = []; for (let c = 0; c < 48; c++) if (!S.seen.includes(c) && !h.includes(c)) un.push(c); const top = L.filter((c) => !un.some((x) => su(x) === su(c) && st(x) > st(c))); return 'p' + (top.length ? top.sort((a, b) => (su(b) === S.tr) - (su(a) === S.tr) || cp(b) - cp(a))[0] : L.slice().sort((a, b) => cp(a) - cp(b))[0]);
    }
    const f = lv > 1 ? hope(S, p, W) : Array(24).fill(0), cost = (c) => f[c % 24] * W.meld + (su(c) === S.tr ? W.tr + st(c) : 0) + (st(c) === 5 ? 3 : 0);
    if (lead === undefined) return 'p' + L.map((c) => [cost(c) + cp(c) * 0.7 + Math.random() * 0.5, c]).sort((a, b) => a[0] - b[0])[0][1];
    const ready = melds(S, p).reduce((a, x) => Math.max(a, x.v), 0), nx = lv > 2 ? Math.min(60, ready) * 0.4 + W.want * 0.3 : ready ? 10 : 2;                      // 取れば、役を見せられる
    return 'p' + L.map((c) => { const w = beats(c, lead, S.tr); return [cost(c) - (w ? (cp(c) + cp(lead)) * W.pts + nx : -cp(c) * W.pts) + Math.random() * 0.5, c]; }).sort((a, b) => a[0] - b[0])[0][1];
  }
  root.Pinochle = { n: 2, start, actors, ok, apply, auto, over, think, melds, dixes, plays, face, su, st, cp, beats, goal, strict, DEF, solve, hope, W0 };
})(typeof window !== 'undefined' ? window : globalThis);
