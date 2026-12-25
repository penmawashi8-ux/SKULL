// ジンラミーのルールとCPU。札 c = マーク*13 + 数（0=A…12=K、Aはいちばん下だけ）
// 手：'up' 捨て札の一番上を取る、'no' 最初の1枚を取らない、'st' 山から引く、'd12' 捨てる、'k12' 捨ててノック
(function (root) {
  'use strict';
  const su = (c) => (c / 13) | 0, rk = (c) => c % 13, val = (c) => Math.min(10, rk(c) + 1), clone = (S) => JSON.parse(JSON.stringify(S)), by = (a, b) => su(a) - su(b) || a - b;
  /** 手札の中に作れる組（同じ数3〜4枚、同じマークの続き3枚以上）を全部。札の並び位置のビットで表す */
  function melds(h) {
    const o = [], n = h.length, at = new Int8Array(52).fill(-1); h.forEach((c, i) => { at[c] = i; });
    for (let r = 0; r < 13; r++) { const s = []; for (let k = 0; k < 4; k++) if (at[k * 13 + r] >= 0) s.push(at[k * 13 + r]); if (s.length > 2) { let all = 0; for (const i of s) all |= 1 << i; o.push(all); if (s.length === 4) for (const i of s) o.push(all & ~(1 << i)); } }
    for (let k = 0; k < 4; k++) for (let a = 0; a < 11; a++) { let m = 0, b = a; while (b < 13 && at[k * 13 + b] >= 0) { m |= 1 << at[k * 13 + b]; b++; if (b - a >= 3) o.push(m); } }
    return o;
  }
  /** 組の取り方を全部ためす。f(使った札のビット, 組の配列) */
  function each(h, f) { const M = melds(h), use = []; (function go(i, m) { f(m, use); for (let j = i; j < M.length; j++) if (!(M[j] & m)) { use.push(M[j]); go(j + 1, m | M[j]); use.pop(); } })(0, 0); }
  /** 余り（組にならない札の点）がいちばん小さい分け方 */
  function best(h) {
    const v = h.map(val), tot = v.reduce((a, b) => a + b, 0); let b = tot, bm = [], bu = 0;
    each(h, (m, use) => { let x = tot; for (let i = 0; i < h.length; i++) if (m >> i & 1) x -= v[i]; if (x < b) { b = x; bm = use.slice(); bu = m; } });
    return { dead: b, melds: bm.map((m) => h.filter((_, i) => m >> i & 1)), rest: h.filter((_, i) => !(bu >> i & 1)) };
  }
  const isRun = (m) => su(m[0]) === su(m[1]);
  /** 受け手：相手の組に付け札をしたうえで、余りがいちばん小さくなる分け方 */
  function defend(h, km) {
    let b = null; each(h, (u, use) => {
      let rest = h.filter((_, i) => !(u >> i & 1)); const M = km.map((m) => m.slice()), off = []; let go = true;
      while (go) { go = false; for (const c of rest) { const j = M.findIndex((m) => (isRun(m) ? su(m[0]) === su(c) && (rk(c) === Math.min(...m.map(rk)) - 1 || rk(c) === Math.max(...m.map(rk)) + 1) : m.length === 3 && rk(m[0]) === rk(c))); if (j >= 0) { M[j].push(c); off.push(c); rest = rest.filter((x) => x !== c); go = true; break; } } }
      const d = rest.reduce((a, c) => a + val(c), 0); if (!b || d < b.dead) b = { dead: d, melds: use.map((m) => h.filter((_, i) => m >> i & 1)), rest, off };
    }); return b;
  }
  function deal(S, opt) {
    const d = root.BGShuffle(opt.seed + S.deal * 7919); S.h = [d.slice(0, 10).sort(by), d.slice(10, 20).sort(by)]; S.disc = [d[20]]; S.stock = d.slice(21); S.turn = 1 - S.deal % 2; S.ph = 'first'; S.no = 0; S.got = -1; S.end = null; S.pub = [[], []]; S.tn = 0; return S;
  }
  const start = (opt) => { const S = deal({ deal: opt.seed % 2, sc: [0, 0], wins: [0, 0] }, opt); S.opt0 = opt; return S; };
  const actors = (S) => (S.ph === 'end' ? [] : [S.turn]);
  function ok(S, p, m) {
    if (p !== S.turn || typeof m !== 'string') return false; if (S.ph === 'first') return m === 'up' || m === 'no'; if (S.ph === 'draw') return m === 'st' || (m === 'up' && S.disc.length > 0);
    if (S.ph !== 'disc' || !/^[dk]\d+$/.test(m)) return false; const c = +m.slice(1); if (!S.h[p].includes(c) || c === S.got) return false; return m[0] === 'd' || best(S.h[p].filter((x) => x !== c)).dead <= 10;
  }
  function apply(S0, p, m) {
    const S = clone(S0); if (p < 0) { S.deal++; return deal(S, S.opt0); }
    if (m === 'no') { S.no++; S.turn ^= 1; if (S.no === 2) { S.ph = 'draw'; S.only = true; } return S; }
    if (m === 'up') { const c = S.disc.pop(); S.h[p].push(c); S.h[p].sort(by); S.got = c; S.pub[p].push(c); S.ph = 'disc'; S.act = [p, 'up', c]; return S; }
    if (m === 'st') { const c = S.stock.pop(); S.h[p].push(c); S.h[p].sort(by); S.got = -1; S.new = c; S.ph = 'disc'; S.act = [p, 'st']; return S; }
    const c = +m.slice(1); S.h[p] = S.h[p].filter((x) => x !== c); S.pub[p] = S.pub[p].filter((x) => x !== c); S.disc.push(c); S.got = -1; S.new = -1; S.only = false; S.tn++; S.act = [p, 'd', c];
    if (m[0] === 'k') { const k = best(S.h[p]), q = p ^ 1, gin = k.dead === 0, d = gin ? best(S.h[q]) : defend(S.h[q], k.melds); let w = p, add = d.dead - k.dead; if (gin) add += 25; else if (d.dead <= k.dead) { w = q; add = k.dead - d.dead + 25; } S.sc[w] += add; S.wins[w]++; S.end = { p, gin, k, d, w, add, under: w === q }; S.ph = 'end'; return S; }
    if (S.stock.length <= 2) { S.end = { w: -1 }; S.ph = 'end'; return S; } S.turn = p ^ 1; S.ph = 'draw'; return S;
  }
  function over(S) { if (S.ph !== 'end' || S.end.w < 0) return null; if (!S.opt0.one && Math.max(...S.sc) < 100) return null; const w = S.end.w; return { score: S.sc, rank: [w === 0 ? 0 : 1, w === 1 ? 0 : 1] }; }

  /* ── CPU ── */
  /** 組になりそうな度合い（あと1枚で組になる形の、待ち札の数） */
  function hope(h, dead) { const s = new Set(h); let v = 0; for (let i = 0; i < h.length; i++) for (let j = i + 1; j < h.length; j++) { const a = h[i], b = h[j]; if (rk(a) === rk(b)) { for (let k = 0; k < 4; k++) { const c = k * 13 + rk(a); if (!s.has(c) && !dead.has(c)) v++; } } else if (su(a) === su(b) && b - a < 3) { if (b - a === 1) { if (rk(a) > 0 && !dead.has(a - 1)) v++; if (rk(b) < 12 && !dead.has(b + 1)) v++; } else if (!dead.has(a + 1)) v++; } } return v; }
  /** 相手がその札をほしがりそうか（相手が捨て札から取った札をもとに） */
  const wants = (S, p, c) => S.pub[p ^ 1].some((x) => rk(x) === rk(c) || (su(x) === su(c) && Math.abs(x - c) < 3));
  function throwOut(S, p, h, got, lv) {
    const dead = new Set(S.disc.concat(h)); let b = null; for (const c of h) { if (c === got) continue; const r = h.filter((x) => x !== c), k = best(r); let v = -k.dead; if (lv > 1) v += hope(k.rest, dead) * (S.tn < 12 ? 1.1 : 0.5); if (lv > 2) { if (wants(S, p, c)) v -= 6; else if (S.disc.some((x) => rk(x) === rk(c))) v += 0.8; } if (lv === 1) v += Math.random() * 7; if (!b || v > b.v) b = { v, c, dead: k.dead }; } return b;
  }
  function knockAt(S, lv, o) { if (o && o.knock !== undefined) return o.knock; return lv === 1 ? 10 : lv === 2 ? 8 : S.tn < 6 ? 10 : 0;   // 3周までならすぐ、あとはジンを待つ（analysis/ginrummy の総当たりで一番よかった）
    }
  function think(S, p, lv, opt, o) {
    const h = S.h[p];
    if (S.ph === 'first' || S.ph === 'draw') { const c = S.disc[S.disc.length - 1]; if (c === undefined || S.only) return 'st'; const now = best(h).dead, t = throwOut(S, p, h.concat(c), c, Math.max(2, lv)), K = best(h.concat(c)), inM = K.melds.some((m) => m.includes(c)), take = inM ? now - t.dead >= (lv > 2 ? 2 : 1) : lv > 2 ? t.dead <= Math.min(10, now - 4) && t.dead <= knockAt(S, lv, o) : now - t.dead >= 5; return take ? 'up' : S.ph === 'first' ? 'no' : 'st'; }
    let bk = null; for (const c of h) if (c !== S.got) { const d = best(h.filter((x) => x !== c)).dead; if (!bk || d < bk.d) bk = { d, c }; } if (bk.d === 0 || bk.d <= Math.min(10, knockAt(S, lv, o))) return 'k' + bk.c;
    return 'd' + throwOut(S, p, h, S.got, lv).c;
  }
  root.GinRummy = { n: 2, start, actors, ok, apply, auto: (S) => (S.ph === 'end' && !over(S) ? { m: 'next', ms: 60 } : null), over, think, best, defend, melds, val, su, rk };
})(typeof window !== 'undefined' ? window : globalThis);
