// 海戦ゲームの決まりと CPU。画面・Node のどちらからも同じものを読む。
// 検算: analysis/kaisen/crosscheck.cjs（C版と、置ける場所の数・当たりやすさを比べる）
//
// 盤 n×n。船は長さの列 fleet。船の置きかたは {s: 左上のマス, v: 縦なら1}。
// 撃つ側から見た盤 view: 0まだ 1はずれ 2あたり 3しずんだ
(function (g) {
  'use strict';
  var SIZE = { 8: [4, 3, 3, 2], 10: [5, 4, 3, 3, 2] };
  function cells(n, len, s, v) { var r = Math.floor(s / n), c = s % n, o = []; if ((v ? r : c) + len > n) return null; for (var i = 0; i < len; i++) o.push(v ? s + i * n : s + i); return o; }
  function around(n, s) { var r = Math.floor(s / n), c = s % n, o = []; if (r) o.push(s - n); if (c < n - 1) o.push(s + 1); if (r < n - 1) o.push(s + n); if (c) o.push(s - 1); return o; }
  /* 船をならべた形として正しいか。apart なら、となり合う（辺がくっつく）置きかたは不可 */
  function okFleet(n, fleet, ships, apart) {
    var own = {}; if (!Array.isArray(ships) || ships.length !== fleet.length) return false;
    for (var i = 0; i < ships.length; i++) { var p = ships[i], c = p && p.s >= 0 && p.s < n * n && p.s % 1 === 0 && cells(n, fleet[i], p.s, p.v); if (!c) return false; for (var k = 0; k < c.length; k++) { if (own[c[k]] !== undefined) return false; own[c[k]] = i; } }
    return !apart || Object.keys(own).every(function (s) { return around(n, +s).every(function (t) { return own[t] === undefined || own[t] === own[s]; }); });
  }
  function randomFleet(n, fleet, apart, rnd) {
    rnd = rnd || Math.random;
    for (;;) { var used = {}, near = {}, o = [], ok = true; for (var i = 0; i < fleet.length && ok; i++) { ok = false; for (var t = 0; t < 60 && !ok; t++) { var v = rnd() < 0.5 ? 1 : 0, s = Math.floor(rnd() * n * n), c = cells(n, fleet[i], s, v); if (c && c.every(function (x) { return !used[x] && !(apart && near[x]); })) { ok = true; o.push({ s: s, v: v }); c.forEach(function (x) { used[x] = 1; around(n, x).forEach(function (y) { near[y] = 1; }); }); } } } if (ok) return o; }
  }
  /* 撃つ。side = {ships, view, alive: 船ごとの残り}。返り値 {hit, sunk: 沈んだ船の番号か-1} */
  function newSide(n, fleet, ships) { var v = []; for (var i = 0; i < n * n; i++) v.push(0); return { ships: ships, view: v, alive: fleet.slice(), sonar: 1, marks: [] }; }
  function shoot(n, fleet, side, s) {
    for (var i = 0; i < fleet.length; i++) { var p = side.ships[i], c = cells(n, fleet[i], p.s, p.v); if (c.indexOf(s) >= 0) { side.view[s] = 2; side.alive[i]--; if (!side.alive[i]) { c.forEach(function (x) { side.view[x] = 3; }); return { hit: true, sunk: i }; } return { hit: true, sunk: -1 }; } }
    side.view[s] = 1; return { hit: false, sunk: -1 };
  }
  function area(n, s) { var r = Math.floor(s / n), c = s % n, o = []; for (var y = r - 1; y <= r + 1; y++) for (var x = c - 1; x <= c + 1; x++) if (y >= 0 && y < n && x >= 0 && x < n) o.push(y * n + x); return o; }
  /* ソナー: 3×3の中に、まだ当たっていない船のマスがいくつあるか */
  function sonar(n, fleet, side, s) { var A = area(n, s), k = 0; fleet.forEach(function (len, i) { cells(n, len, side.ships[i].s, side.ships[i].v).forEach(function (x) { if (A.indexOf(x) >= 0 && side.view[x] === 0) k++; }); }); return k; }
  function left(side) { return side.alive.reduce(function (a, b) { return a + b; }, 0); }

  /* ── CPU ── 残っている船の1隻ずつについて、置ける場所を全部数えて重ねる */
  function heat(n, fleet, side, apart) {
    var V = side.view, h = [], hits = 0, i, bad = []; for (i = 0; i < n * n; i++) { h.push(0); if (V[i] === 2) hits++; bad.push(V[i] === 1 || V[i] === 3); }
    if (apart) for (i = 0; i < n * n; i++) if (V[i] === 3) around(n, i).forEach(function (t) { bad[t] = true; });
    side.marks.forEach(function (m) { if (!m.k) area(n, m.s).forEach(function (t) { if (V[t] === 0) bad[t] = true; }); });
    fleet.forEach(function (len, k) { if (!side.alive[k]) return; for (var v = 0; v < 2; v++) for (var s = 0; s < n * n; s++) { var c = cells(n, len, s, v); if (!c || c.some(function (x) { return bad[x]; })) continue; var t = 0; c.forEach(function (x) { if (V[x] === 2) t++; }); if (hits && !t) continue; if (t === len) continue; var w = t ? Math.pow(20, t - 1) : 1; c.forEach(function (x) { if (V[x] === 0) h[x] += w; }); } });
    side.marks.forEach(function (m) { if (!m.k) return; var A = area(n, m.s).filter(function (t) { return V[t] === 0; }), got = area(n, m.s).filter(function (t) { return V[t] > 1 && m.at.indexOf(t) < 0; }).length, r = (m.k - got) / Math.max(1, A.length); if (r <= 0) return; A.forEach(function (t) { h[t] *= 1 + 4 * r; }); });
    return h;
  }
  function most(h, V, rnd) { var b = -1, bv = -1, k = 0; for (var i = 0; i < h.length; i++) if (V[i] === 0) { if (h[i] > bv + 1e-9) { bv = h[i]; b = i; k = 1; } else if (h[i] > bv - 1e-9 && rnd() * ++k < 1) b = i; } return b; }
  /* 強さ 0よわい（くじ。当たったらとなり） 1ふつう（1つおきに撃つ。当たったらのばす） 2つよい（置ける場所を数える） */
  function aim(n, fleet, side, lv, apart, rnd) {
    rnd = rnd || Math.random; var V = side.view, i, C = []; if (lv === 2) return most(heat(n, fleet, side, apart), V, rnd);
    for (i = 0; i < n * n; i++) if (V[i] === 2) around(n, i).forEach(function (t) { if (V[t] === 0) C.push(t); });
    if (lv === 1 && C.length) { var L = C.filter(function (t) { return around(n, t).some(function (x) { return V[x] === 2 && V[2 * x - t] === 2 && around(n, x).indexOf(2 * x - t) >= 0; }); }); if (L.length) C = L; }
    if (C.length && (lv || rnd() < 0.7)) return C[Math.floor(rnd() * C.length)];
    C = []; for (i = 0; i < n * n; i++) if (V[i] === 0 && (!lv || (i + Math.floor(i / n)) % 2 === 0)) C.push(i); if (!C.length) for (i = 0; i < n * n; i++) if (V[i] === 0) C.push(i);
    return C[Math.floor(rnd() * C.length)];
  }
  /* ソナーを使う場所。まだ何も当たっていない場面で、見こみのいちばん多い3×3 */
  function aimSonar(n, fleet, side, apart) { var h = heat(n, fleet, side, apart), b = 0, bv = -1; for (var s = 0; s < n * n; s++) { var a = area(n, s); if (a.length < 9) continue; var v = a.reduce(function (x, t) { return x + (side.view[t] === 0 ? h[t] : 0); }, 0); if (v > bv) { bv = v; b = s; } } return b; }
  g.Kaisen = { SIZE: SIZE, cells: cells, around: around, okFleet: okFleet, randomFleet: randomFleet, newSide: newSide, shoot: shoot, area: area, sonar: sonar, left: left, heat: heat, aim: aim, aimSonar: aimSonar };
})(typeof globalThis !== 'undefined' ? globalThis : self);
