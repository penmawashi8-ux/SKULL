// バックギャモンの決まりと CPU。画面・Node のどちらからも同じものを読む。
// 検算: analysis/backgammon/crosscheck.cjs（C版と、動かしかたの全部・評価を比べる）
//
// a[p][i]: p の駒の数。i=1〜24 は「あと何目で盤の外か」、25 はバー、0 は上がった駒。相手の同じ場所は 25-i。
(function (g) {
  'use strict';
  function start() { var a = []; for (var p = 0; p < 2; p++) { var r = []; for (var i = 0; i < 26; i++) r.push(0); r[24] = 2; r[13] = 5; r[8] = 3; r[6] = 5; a.push(r); } return a; }
  function copy(a) { return [a[0].slice(), a[1].slice()]; }
  function pip(r) { var s = 0; for (var i = 1; i < 26; i++) s += i * r[i]; return s; }
  /* p の駒を f から d 目。できれば動かしたあとの形、できなければ null。hit は相手の駒をたたいたか */
  function step(a, p, f, d) {
    var m = a[p], o = a[1 - p], i; if (!m[f] || (m[25] && f !== 25)) return null; var t = f - d;
    if (t <= 0) { for (i = 7; i < 26; i++) if (m[i]) return null; if (t < 0) for (i = f + 1; i < 7; i++) if (m[i]) return null; t = 0; }
    else if (o[25 - t] > 1) return null;
    var b = copy(a); b[p][f]--; b[p][t]++; b.hit = false; if (t && b[1 - p][25 - t] === 1) { b[1 - p][25 - t] = 0; b[1 - p][25]++; b.hit = true; } return b;
  }
  /* 出目 dice（ゾロ目は4つ並べる）で動かせる手順の全部。[{a: 形, mv: [[from, die], …]}]。形が同じものは1つにまとめる */
  function plays(a, p, dice) {
    var out = [], best = 0, seen = {};
    function rec(b, left, mv, top) {
      var any = false, tried = {};
      left.forEach(function (d, k) {
        if (tried[d]) return; tried[d] = 1; var rest = left.slice(0, k).concat(left.slice(k + 1)), dbl = dice.length > 2 || dice[0] === dice[1];
        for (var f = dbl ? top : 25; f > 0; f--) { var c = step(b, p, f, d); if (c) { any = true; rec(c, rest, mv.concat([[f, d]]), f); } }
      });
      if (any || mv.length < best) return; if (mv.length > best) { best = mv.length; out = []; seen = {}; }
      var key = b[0].join() + '|' + b[1].join(); if (seen[key]) return; seen[key] = 1; out.push({ a: b, mv: mv });
    }
    rec(copy(a), dice.slice(), [], 25);
    if (best === 1 && dice.length === 2 && dice[0] !== dice[1]) { var hi = Math.max(dice[0], dice[1]), o = out.filter(function (x) { return x.mv[0][1] === hi; }); if (o.length) out = o; }
    return out;
  }
  /* 残りの目 left のうち、いま動かしてよい1手の全部。[{f, d, t}]。目をむだにする手は入れない */
  function nexts(a, p, left, dice) {
    var o = [], seen = {}, need = longest(a, p, left); if (!need) return o;
    left.forEach(function (d) { if (seen[d]) return; seen[d] = 1; for (var f = 25; f > 0; f--) { var b = step(a, p, f, d); if (!b) continue; var r = left.slice(); r.splice(r.indexOf(d), 1); if (1 + longest(b, p, r) === need) o.push({ f: f, d: d, t: Math.max(0, f - d) }); } });
    if (need === 1 && left.length === 2 && left[0] !== left[1]) { var hi = Math.max(left[0], left[1]), h = o.filter(function (x) { return x.d === hi; }); if (h.length) o = h; }
    return o;
  }
  function longest(a, p, left) {
    var b = 0, tried = {}; for (var k = 0; k < left.length; k++) { var d = left[k]; if (tried[d]) continue; tried[d] = 1; var r = left.slice(0, k).concat(left.slice(k + 1)); for (var f = 25; f > 0; f--) { var c = step(a, p, f, d); if (c) { b = Math.max(b, 1 + longest(c, p, r)); if (b === left.length) return b; } } } return b;
  }
  /* 0まだ 1ふつう 2ギャモン 3バックギャモン */
  function done(a, w) { if (a[w][0] < 15) return 0; var l = a[1 - w]; if (l[0]) return 1; for (var i = 19; i < 26; i++) if (l[i]) return 3; return 2; }

  /* ── ネット ── 自分どうしの対局だけで覚えた重み（net.js） */
  var N = null;
  function load(s) { var b = typeof atob === 'function' ? Uint8Array.from(atob(s.w), function (c) { return c.charCodeAt(0); }) : new Uint8Array(Buffer.from(s.w, 'base64')), v = new Int16Array(b.buffer), k = 0; N = { h: s.h, w1: [], w2: [] }; for (var j = 0; j < s.h; j++) { var r = new Float32Array(201); for (var i = 0; i < 201; i++) r[i] = v[k++] / s.k; N.w1.push(r); } for (j = 0; j < 3; j++) { r = new Float32Array(s.h + 1); for (i = 0; i <= s.h; i++) r[i] = v[k++] / s.k; N.w2.push(r); } }
  var IX = new Int16Array(80), V = new Float32Array(80), H = new Float32Array(128);
  function sg(x) { return 1 / (1 + Math.exp(-x)); }
  /* p がこれから振るときの [勝ち, ギャモン勝ち, ギャモン負け] */
  function evaluate(a, p) {
    var n = 0, s, i, j, k, o; for (s = 0; s < 2; s++) { var r = a[s ? 1 - p : p]; o = s * 100; for (i = 1; i < 25; i++) { var c = r[i], b = o + (i - 1) * 4; if (c === 1) { IX[n] = b; V[n++] = 1; } else if (c) { IX[n] = b + 1; V[n++] = 1; if (c > 2) { IX[n] = b + 2; V[n++] = 1; } if (c > 3) { IX[n] = b + 3; V[n++] = (c - 3) / 2; } } }
      if (r[25]) { IX[n] = o + 96; V[n++] = r[25] / 2; } if (r[0]) { IX[n] = o + 97; V[n++] = r[0] / 15; } IX[n] = o + 98; V[n++] = pip(r) / 167; if (!r[0]) { IX[n] = o + 99; V[n++] = 1; } }
    for (j = 0; j < N.h; j++) { var w = N.w1[j], z = w[200]; for (k = 0; k < n; k++) z += w[IX[k]] * V[k]; H[j] = sg(z); }
    return N.w2.map(function (w) { var z = w[N.h]; for (j = 0; j < N.h; j++) z += w[j] * H[j]; return sg(z); });
  }
  function eq(o) { return 2 * o[0] - 1 + o[1] - o[2]; }
  /* p が動かし終わった形の、p にとっての点の見込み */
  function after(a, p) { var d = done(a, p); return d || -eq(evaluate(a, 1 - p)) - left(a, p); }
  /* 負けそうでまだ1つも上がれていないとき、相手の陣地に駒を残すと3点負けになる。おくれた駒ほど急がせる */
  function left(a, p) { var o = a[1 - p], m = a[p], s = 0; if (m[0] || o[25] || pip(o) > 60) return 0; for (var i = 19; i < 26; i++) s += (i - 18) * m[i]; return s * 0.03; }
  function look(a, p) { var d = done(a, p); if (d) return d; var s = 0; for (var x = 1; x < 7; x++) for (var y = 1; y <= x; y++) { var b = -9; plays(a, 1 - p, x === y ? [x, x, x, x] : [x, y]).forEach(function (q) { var v = after(q.a, 1 - p); if (v > b) b = v; }); s += (x === y ? 1 : 2) * b; } return -s / 36; }
  /* 強さ 0よわい（駒を進めるだけ） 1ふつう（見込みに大きなゆらぎ） 2つよい（見込みどおり） 3最強（相手の21通りの目まで読む） */
  function pick(a, p, dice, lv, rnd) {
    rnd = rnd || Math.random; var L = plays(a, p, dice), i; if (L.length < 2) return L[0];
    if (lv === 0) L.forEach(function (x) { var s = 0; for (var i = 1; i < 25; i++) { var c = x.a[p][i]; if (c > 1) s += 0.25; if (c === 1 && i > 6) s -= 0.15; } x.v = s + x.a[1 - p][25] * 0.7 + x.a[p][0] * 0.6 + rnd() * 1.6; });
    else L.forEach(function (x) { x.v = after(x.a, p) + (lv === 1 ? (rnd() + rnd() - 1) * 0.22 : 0); });
    L.sort(function (x, y) { return y.v - x.v; });
    if (lv === 3) { var T = L.slice(0, 5).filter(function (x) { return x.v > L[0].v - 0.12; }); if (T.length > 1) { T.forEach(function (x) { x.v = look(x.a, p); }); T.sort(function (x, y) { return y.v - x.v; }); return T[0]; } }
    return L[0];
  }
  g.BG = { start: start, copy: copy, pip: pip, step: step, plays: plays, nexts: nexts, longest: longest, done: done, load: load, evaluate: evaluate, eq: eq, after: after, look: look, pick: pick };
  if (typeof WorkerGlobalScope !== 'undefined' && g instanceof WorkerGlobalScope) { importScripts('net.js'); load(g.BGNET); g.onmessage = function (e) { var d = e.data; g.postMessage({ id: d.id, mv: (pick(d.a, d.p, d.dice, d.lv) || { mv: [] }).mv }); }; } else if (g.BGNET) load(g.BGNET);
})(typeof globalThis !== 'undefined' ? globalThis : self);
