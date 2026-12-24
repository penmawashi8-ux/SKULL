// しまびらきの決まりと CPU。画面・Node のどちらからも同じものを読む。
// 検算: analysis/shimabiraki/check.py（別に書いた Python 版で、対局を1手ずつたどり直す）
//
// 島は六角マス37個。まん中は湖、残り36マスに 木・石・麦 × 1〜6 が2つずつ。
// 状態 S は数だけでできているので、そのまま保存・送信できる。
(function (g) {
  'use strict';
  var R = 3, HEX = [], AT = {}, DIR = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]], q, r;
  for (r = -R; r <= R; r++) for (q = -R; q <= R; q++) if (Math.abs(q + r) <= R) { AT[q + ',' + r] = HEX.length; HEX.push([q, r]); }
  var NH = HEX.length, LAKE = AT['0,0'], NB = HEX.map(function (h) { return DIR.map(function (d) { return AT[(h[0] + d[0]) + ',' + (h[1] + d[1])]; }).filter(function (x) { return x !== undefined; }); });
  var RING = HEX.map(function (h) { return Math.max(Math.abs(h[0]), Math.abs(h[1]), Math.abs(h[0] + h[1])); });
  var PORT = HEX.map(function (h, i) { return RING[i] === 3 && (h[0] === 0 || h[1] === 0 || h[0] + h[1] === 0); });   // 岬の6マスは港
  var RES = ['木', '石', '麦'], COST = { hut: [1, 0, 1], vil: [0, 2, 1] };
  /* めあて: 毎回3つだけ使う。先に満たした1人が2点 */
  var GOAL = [
    { name: '森を4つ', f: function (S, p) { return cnt(S, p, function (h) { return S.res[h] === 0; }) >= 4; } },
    { name: '山を4つ', f: function (S, p) { return cnt(S, p, function (h) { return S.res[h] === 1; }) >= 4; } },
    { name: '畑を4つ', f: function (S, p) { return cnt(S, p, function (h) { return S.res[h] === 2; }) >= 4; } },
    { name: '港を2つ', f: function (S, p) { return cnt(S, p, function (h) { return PORT[h]; }) >= 2; } },
    { name: '湖のほとりを3つ', f: function (S, p) { return cnt(S, p, function (h) { return RING[h] === 1; }) >= 3; } },
    { name: '村を3つ', f: function (S, p) { return cnt(S, p, function (h) { return S.lv[h] === 2; }) >= 3; } },
    { name: '海ぞいを5つ', f: function (S, p) { return cnt(S, p, function (h) { return RING[h] === 3; }) >= 5; } },
    { name: '6つの数字をぜんぶ', f: function (S, p) { var o = {}; S.own.forEach(function (w, h) { if (w === p) o[S.num[h]] = 1; }); return Object.keys(o).length >= 6; } },
  ];
  function cnt(S, p, f) { var n = 0; for (var h = 0; h < NH; h++) if (S.own[h] === p && f(h)) n++; return n; }
  function mix(a, rnd) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  function setup(rnd) {
    rnd = rnd || Math.random; var a = [], i; for (i = 0; i < 36; i++) a.push(i % 18); mix(a, rnd); a.splice(LAKE, 0, -1);
    return { tiles: a, goals: mix([0, 1, 2, 3, 4, 5, 6, 7], rnd).slice(0, 3) };
  }
  function create(np, set, first, target) {
    var S = { np: np, res: [], num: [], own: [], lv: [], hand: [], goals: set.goals.slice(), got: [-1, -1, -1], turn: first || 0, first: first || 0, phase: 'start', placed: 0, dice: null, target: target || 20, last: false, winner: -1, round: 0 };
    set.tiles.forEach(function (t) { S.res.push(t < 0 ? -1 : t % 3); S.num.push(t < 0 ? 0 : (t / 3 | 0) + 1); S.own.push(-1); S.lv.push(0); });
    for (var p = 0; p < np; p++) S.hand.push([0, 0, 0]); return S;
  }
  function score(S, p) { var n = 0, i; for (i = 0; i < NH; i++) if (S.own[i] === p) n += S.lv[i] === 2 ? 3 : 1; for (i = 0; i < 3; i++) if (S.got[i] === p) n += 2; return n; }
  function yields(S, p, d) { var o = [0, 0, 0]; for (var h = 0; h < NH; h++) if (S.own[h] === p && S.num[h] === d) o[S.res[h]] += S.lv[h]; return o; }
  function sum(a) { return a[0] + a[1] + a[2]; }
  function rate(S, p) { return cnt(S, p, function (h) { return PORT[h]; }) ? 2 : 3; }
  function near(S, p, h) { return S.own[h] < 0 && h !== LAKE && NB[h].some(function (x) { return S.own[x] === p; }); }
  function goals(S) { for (var i = 0; i < 3; i++) if (S.got[i] < 0 && GOAL[S.goals[i]].f(S, S.turn)) S.got[i] = S.turn; }
  // だれかが目標に届いたら、その周の最後の人まで打って終わり。同点は、あとの番の人の勝ち
  function finish(S) { var b = -1; for (var i = 0; i < S.np; i++) { var p = (S.first + i) % S.np, v = score(S, p); if (v >= b) { b = v; S.winner = p; } } S.phase = 'over'; }
  /* いまできること。start 置く場所 / roll / die どちらを全員の実りにするか / gift もらう資源 / act 建てる・交換・終わる */
  function moves(S) {
    var o = [], p = S.turn, H = S.hand[p], h, a, b;
    if (S.phase === 'start') { for (h = 0; h < NH; h++) if (h !== LAKE && S.own[h] < 0) o.push({ a: 'place', h: h }); }
    else if (S.phase === 'roll') o.push({ a: 'roll' });
    else if (S.phase === 'die') { o.push({ a: 'die', i: 0 }); if (S.dice[0] !== S.dice[1]) o.push({ a: 'die', i: 1 }); }
    else if (S.phase === 'gift') for (a = 0; a < 3; a++) o.push({ a: 'gift', r: a });
    else if (S.phase === 'act') {
      o.push({ a: 'end' });
      if (H[0] >= 1 && H[2] >= 1) for (h = 0; h < NH; h++) if (near(S, p, h)) o.push({ a: 'hut', h: h });
      if (H[1] >= 2 && H[2] >= 1) for (h = 0; h < NH; h++) if (S.own[h] === p && S.lv[h] === 1) o.push({ a: 'vil', h: h });
      for (a = 0; a < 3; a++) if (H[a] >= rate(S, p)) for (b = 0; b < 3; b++) if (a !== b) o.push({ a: 'swap', from: a, to: b });
    }
    return o;
  }
  function valid(S, m) { return !!m && moves(S).some(function (x) { return x.a === m.a && x.h === m.h && x.i === m.i && x.r === m.r && x.from === m.from && x.to === m.to; }); }
  /* 手を進める。roll のときだけ目 d=[1〜6,1〜6] を渡す */
  function apply(S, m, d) {
    var p = S.turn, H = S.hand[p], i, k, y, C;
    if (m.a === 'place') {
      S.own[m.h] = p; S.lv[m.h] = 1; H[S.res[m.h]]++; S.placed++;
      if (S.placed < S.np) S.turn = (p + 1) % S.np; else if (S.placed > S.np && S.placed < 2 * S.np) S.turn = (p + S.np - 1) % S.np;
      if (S.placed === 2 * S.np) { S.phase = 'roll'; S.turn = S.first; }
    } else if (m.a === 'roll') { S.dice = d.slice(); S.phase = 'die'; if (p === S.first) S.round++; }
    else if (m.a === 'die') {
      var all = S.dice[m.i], own = S.dice[1 - m.i], got = 0;
      for (k = 0; k < S.np; k++) { y = yields(S, k, all); for (i = 0; i < 3; i++) S.hand[k][i] += y[i]; if (k === p) got += sum(y); }
      y = yields(S, p, own); for (i = 0; i < 3; i++) H[i] += 2 * y[i]; got += sum(y); S.phase = got ? 'act' : 'gift';
    } else if (m.a === 'gift') { H[m.r]++; S.phase = 'act'; }
    else if (m.a === 'swap') { H[m.from] -= rate(S, p); H[m.to]++; }
    else if (m.a === 'end') { S.phase = 'roll'; S.turn = (p + 1) % S.np; S.dice = null; if (S.last && S.turn === S.first) finish(S); }
    else { C = COST[m.a]; for (i = 0; i < 3; i++) H[i] -= C[i]; if (m.a === 'hut') { S.own[m.h] = p; S.lv[m.h] = 1; } else S.lv[m.h] = 2; goals(S); if (score(S, p) >= S.target) S.last = true; }
  }

  /* ── CPU ── lv 0よわい 1ふつう 2つよい。pick の4つ目は解析用のくせ（g めあてを見ない / s 交換しない / v 村を建てない） */
  function clone(S) { return JSON.parse(JSON.stringify(S)); }
  // 目が出る割合×資源の足りなさ。自分の番では2個、相手の番では選ばれた1個が当たる
  function worth(S, p, h) { var have = [0, 0, 0], w = [1.05, 1.05, 1.15], i; for (i = 0; i < NH; i++) if (S.own[i] === p && i !== h) have[S.res[i]] += S.lv[i]; var n = cnt(S, p, function (x) { return x !== h && S.num[x] === S.num[h]; }); return w[S.res[h]] * (have[S.res[h]] ? 1 : 1.5) * (n ? 0.85 : 1); }
  var NEED = [4, 4, 4, 2, 3, 3, 5, 6];
  function count(S, p, i) {         // めあてを、いまいくつ満たしているか
    var k = S.goals[i], have;
    if (k < 3) have = cnt(S, p, function (h) { return S.res[h] === k; }); else if (k === 3) have = cnt(S, p, function (h) { return PORT[h]; }); else if (k === 4) have = cnt(S, p, function (h) { return RING[h] === 1; });
    else if (k === 5) have = cnt(S, p, function (h) { return S.lv[h] === 2; }); else if (k === 6) have = cnt(S, p, function (h) { return RING[h] === 3; }); else { var o = {}; S.own.forEach(function (w, h) { if (w === p) o[S.num[h]] = 1; }); have = Object.keys(o).length; }
    return Math.min(NEED[k], have);
  }
  function progress(S, p, i) { return count(S, p, i) / NEED[S.goals[i]]; }
  function value(S, p, lv, h0) {
    var v = 10 * score(S, p), h; 
    for (h = 0; h < NH; h++) if (S.own[h] === p) v += 3 * worth(S, p, h) * S.lv[h];
    if (lv === 2) {
      if (h0 !== 'g') for (var i = 0; i < 3; i++) if (S.got[i] < 0) { var x = progress(S, p, i); v += 9 * x * x; }
      var room = 0; for (h = 0; h < NH; h++) if (near(S, p, h)) room++; v += Math.min(room, 5) * 0.5;
      if (cnt(S, p, function (h) { return PORT[h]; })) v += 2;
    }
    var H = S.hand[p]; v += 0.9 * sum(H) - (sum(H) > 6 ? 0.4 * (sum(H) - 6) : 0) + (H[0] && H[2] ? 0.6 : 0) + (H[1] > 1 && H[2] ? 0.9 : 0); return v;
  }
  /* 建てる番: 交換も入れて、番の終わりまでの組み合わせを広く試し、いちばん良い形への最初の1手を返す */
  function plan(S, lv, h) {
    var p = S.turn, best = value(S, p, lv, h), first = { a: 'end' }, Q = [[clone(S), null, 0]], seen = {}, n = 0;
    while (Q.length && n < (lv === 2 ? 500 : 60)) {
      var c = Q.shift(); n++;
      var M = moves(c[0]).filter(function (m) { return m.a !== 'end' && !(h === 's' && m.a === 'swap') && !(h === 'v' && m.a === 'vil'); }); if (c[2] >= 5) continue;
      M.forEach(function (m) { var T = clone(c[0]); apply(T, m); var k = T.own.join('') + T.lv.join('') + T.hand[p].join(); if (seen[k]) return; seen[k] = 1; var v = value(T, p, lv, h), f = c[1] || m; if (v > best + 1e-9) { best = v; first = f; } if (T.phase !== 'over') Q.push([T, f, c[2] + 1]); });
    }
    return first;
  }
  function pick(S, lv, rnd, h) {
    rnd = rnd || Math.random; var M = moves(S), p = S.turn; if (M.length === 1) return M[0];
    if (lv === 0) { if (S.phase === 'act') { var B = M.filter(function (m) { return m.a === 'hut' || m.a === 'vil'; }); if (B.length && rnd() < 0.8) return B[Math.floor(rnd() * B.length)]; var W = M.filter(function (m) { return m.a === 'swap'; }); return W.length && sum(S.hand[p]) > 5 && rnd() < 0.5 ? W[Math.floor(rnd() * W.length)] : M[0]; } return M[Math.floor(rnd() * M.length)]; }
    if (S.phase === 'act') return plan(S, lv, h);
    var b = M[0], bv = -1e9;
    M.forEach(function (m) {
      var T = clone(S), v; apply(T, m); v = value(T, p, lv, h) + rnd() * 0.01;
      if (m.a === 'place') { var k = {}; NB[m.h].forEach(function (x) { if (x !== LAKE && S.own[x] < 0) k[S.res[x]] = 1; }); v += Object.keys(k).length * 0.7 + (lv === 2 ? NB[m.h].filter(function (x) { return x !== LAKE && S.own[x] < 0; }).length * 0.3 : 0); }
      if (m.a === 'die' && lv === 2) for (var q = 0; q < S.np; q++) if (q !== p) v -= (0.9 / (S.np - 1)) * (sum(T.hand[q]) - sum(S.hand[q])) * (score(S, q) >= S.target - 3 ? 2 : 1);
      if (v > bv) { bv = v; b = m; }
    });
    return b;
  }
  g.Shima = { HEX: HEX, NB: NB, LAKE: LAKE, RING: RING, PORT: PORT, RES: RES, COST: COST, GOAL: GOAL, setup: setup, create: create, score: score, yields: yields, rate: rate, near: near, moves: moves, valid: valid, apply: apply, count: count, NEED: NEED, pick: pick };
})(typeof globalThis !== 'undefined' ? globalThis : self);
