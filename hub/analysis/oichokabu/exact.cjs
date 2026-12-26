// おいちょかぶの正確な計算：40枚から、子の2枚・親の2枚・引く札を全部数える（子1人と親の勝負）
const E = require('../lib/engine.cjs')('oichokabu', 'OichoKabu'), fs = require('fs'), out = { rows: {}, table: {}, hand: Array(10).fill(0) };
// 月ごとの残り枚数で数える（同じ月の4枚は区別しない）
const cnt = Array(11).fill(4); cnt[0] = 0; const card = (n) => (n - 1) * 4, H = (a) => { const u = {}; return a.map((n) => { u[n] = (u[n] || 0) + 1; return card(n) + u[n] - 1; }); };
let left = 40; const take = (n, f) => { const w = cnt[n] / left; if (!cnt[n]) return 0; cnt[n]--; left--; const v = f() * w; cnt[n]++; left++; return v; }, each = (f) => { let s = 0; for (let n = 1; n <= 10; n++) s += take(n, () => f(n)); return s; };
const need = (h, at) => { const f = E.forced(H(h)); return f ? f === 'h' : E.sum(H(h)) <= at; };
/** 親が「at 以下で引く」とき、仕上がった子 h の平均の点 */
const dealer = (h, at) => each((a) => each((b) => { const d = [a, b]; if (E.kuppin(H(d)) || E.shippin(H(h)) || !need(d, at)) return E.pay(H(h), H(d)); return each((c) => E.pay(H(h), H([a, b, c]))); }));
/** 子の2枚ごとの、引く／引かないの平均の点。クッピンは引く前に決まるので、引くときも −2 */
const child = (h, at, hit) => (!hit ? dealer(h, at) : each((x) => each((a) => each((b) => { const d = [a, b]; if (E.kuppin(H(d))) return -2; if (!need(d, at)) return E.pay(H(h.concat([x])), H(d)); return each((c) => E.pay(H(h.concat([x])), H([a, b, c]))); }))));
const memo = {}, val = (a, b, at, hit) => { const k = [a, b, at, hit].join(); if (k in memo) return memo[k]; cnt[a]--; left--; cnt[b]--; left--; const v = child([a, b], at, hit); cnt[a]++; cnt[b]++; left += 2; return (memo[k] = v); };
for (let a = 1; a <= 10; a++) for (let b = a; b <= 10; b++) { const w = (a === b ? 6 : 16) / 780, v = (a + b) % 10; out.hand[v] += w; if (E.shippin(H([a, b]))) out.shippin = w; }
for (const at of [3, 4, 5, 6]) { const r = (out.rows[at] = { best: 0, cut: {} }); for (const c of [3, 4, 5, 6]) r.cut[c] = 0; const by = (out.table[at] = {}); for (let a = 1; a <= 10; a++) for (let b = a; b <= 10; b++) { const w = (a === b ? 6 : 16) / 780, h = [a, b], f = E.forced(H(h)), v = E.sum(H(h)); if (E.shippin(H(h))) { const x = val(a, b, at, false); r.best += w * x; for (const c in r.cut) r.cut[c] += w * x; continue; } const s = f === 'h' ? null : val(a, b, at, false), t = f === 's' ? null : val(a, b, at, true), m = s === null ? t : t === null ? s : Math.max(s, t); r.best += w * m; for (const c in r.cut) r.cut[c] += w * (s === null ? t : t === null ? s : v <= +c ? t : s); if (!f) { const k = v + (a === b ? '_' + a + 'と' + b : ''); const q = (by[k] = by[k] || { w: 0, s: 0, t: 0 }); q.w += w; q.s += w * s; q.t += w * t; } } }
fs.writeFileSync(__dirname + '/exact.json', JSON.stringify(out, null, 1)); console.log(JSON.stringify(out, (k, v) => (typeof v === 'number' ? +v.toFixed(5) : v)));
