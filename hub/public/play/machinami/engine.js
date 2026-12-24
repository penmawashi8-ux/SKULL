// まちなみタイルの決まりと CPU。画面・Worker・Node のどれからも同じものを読む。
// 検算: analysis/machinami/crosscheck.cjs（C版と1手ずつ比べる）
//
// タイルは4つの辺（上右下左）の種類で決まる。0家 1森 2道。番号 = 上 + 右*3 + 下*9 + 左*27
// 同じタイルの同じ種類は、全部つながっている。
(function (g) {
  'use strict';
  var VALUE = [3, 2, 1], DR = [-1, 0, 1, 0], DC = [0, 1, 0, -1], E4 = [], ROT = [], KIND = [], t, i, x, m;
  for (t = 0; t < 81; t++) E4.push([t % 3, (t / 3 | 0) % 3, (t / 9 | 0) % 3, (t / 27 | 0) % 3]);
  for (t = 0; t < 81; t++) ROT.push(E4[t][3] + E4[t][0] * 3 + E4[t][1] * 9 + E4[t][2] * 27);     // 右へ90度
  function canon(t) { var m = t; for (var i = 0; i < 3; i++) { t = ROT[t]; if (t < m) m = t; } return m; }
  var BAD = canon(30);                       // 家と森が十字に交わる形は、絵にできないので使わない
  for (t = 0; t < 81; t++) if (canon(t) === t && t !== BAD) KIND.push(t);
  function rots(t) { var o = [t], x = ROT[t]; while (x !== t) { o.push(x); x = ROT[x]; } return o; }

  function nb(N, s, d) { var r = (s / N | 0) + DR[d], c = s % N + DC[d]; return r < 0 || r >= N || c < 0 || c >= N ? -1 : r * N + c; }
  function shuffledDeck(rnd) { rnd = rnd || Math.random; var a = []; KIND.forEach(function (k) { a.push(k, k); }); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  function create(N, np, deck, first) {
    var S = { N: N, np: np, b: [], deck: deck.slice(), mk: [-1, -1, -1], score: [], turn: first || 0, left: N * N - 1 }, i;
    for (i = 0; i < N * N; i++) S.b.push(-1);
    for (i = 0; i < np; i++) S.score.push(0);
    S.b[(N >> 1) * N + (N >> 1)] = S.deck.pop(); refill(S); return S;
  }
  function refill(S) { for (var i = 0; i < 3; i++) if (S.mk[i] < 0 && S.deck.length) S.mk[i] = S.deck.pop(); }
  function fits(S, s, t) {
    if (S.b[s] >= 0) return false; var any = false;
    for (var d = 0; d < 4; d++) { var q = nb(S.N, s, d); if (q >= 0 && S.b[q] >= 0) { any = true; if (E4[S.b[q]][(d + 2) & 3] !== E4[t][d]) return false; } }
    return any;
  }
  /* マス s の種類 k のつながり。cells: 入っているマス、open: まだ開いている端の先のマス */
  function trace(S, s, k) {
    var st = [s], seen = {}, open = []; seen[s] = 1;
    for (var i = 0; i < st.length; i++) for (var d = 0; d < 4; d++) if (E4[S.b[st[i]]][d] === k) {
      var q = nb(S.N, st[i], d); if (q < 0) continue; if (S.b[q] < 0) open.push(q); else if (!seen[q]) { seen[q] = 1; st.push(q); }
    }
    return { cells: st, open: open };
  }
  /* 置くと閉じるつながりの一覧。[{k, cells, pts}] */
  function closes(S, s, t) {
    var o = [], old = S.b[s]; S.b[s] = t;
    for (var k = 0; k < 3; k++) if (E4[t].indexOf(k) >= 0) { var r = trace(S, s, k); if (!r.open.length && r.cells.length > 1) o.push({ k: k, cells: r.cells, pts: r.cells.length * VALUE[k] }); }
    S.b[s] = old; return o;
  }
  function gain(S, s, t) { return closes(S, s, t).reduce(function (a, x) { return a + x.pts; }, 0); }
  function moves(S) {
    var o = [];
    for (var i = 0; i < 3; i++) { var t = S.mk[i]; if (t < 0 || S.mk.indexOf(t) < i) continue; rots(t).forEach(function (x) { for (var s = 0; s < S.b.length; s++) if (fits(S, s, x)) o.push({ m: i, s: s, t: x }); }); }
    return o;
  }
  /* 番のはじめに呼ぶ。3枚とも置けなければ捨てて引き直す。返り値は {ok, swept} */
  function ready(S) {
    var swept = 0;
    for (;;) { if (!S.left) return { ok: false, swept: swept }; if (moves(S).length) return { ok: true, swept: swept }; if (!S.deck.length) return { ok: false, swept: swept }; S.mk = [-1, -1, -1]; refill(S); swept++; }
  }
  function put(S, mv) { var c = closes(S, mv.s, mv.t), g = c.reduce(function (a, x) { return a + x.pts; }, 0); S.b[mv.s] = mv.t; S.mk[mv.m] = -1; S.left--; S.score[S.turn] += g; S.turn = (S.turn + 1) % S.np; refill(S); return c; }
  function valid(S, mv) { return !!mv && mv.m >= 0 && mv.m < 3 && S.mk[mv.m] >= 0 && rots(S.mk[mv.m]).indexOf(mv.t) >= 0 && fits(S, mv.s, mv.t); }
  function bestgain(S) { return moves(S).reduce(function (b, x) { return Math.max(b, gain(S, x.s, x.t)); }, 0); }
  /* あと1枚で閉じるつながり。{マス: 点}（同じマスで2つ閉じるなら合計） */
  function almost(S) {
    var o = {}, done = {};
    for (var s = 0; s < S.b.length; s++) if (S.b[s] >= 0) for (var k = 0; k < 3; k++) if (E4[S.b[s]].indexOf(k) >= 0 && !done[s + ':' + k]) {
      var r = trace(S, s, k); r.cells.forEach(function (c) { done[c + ':' + k] = 1; });
      if (r.open.length && r.open.every(function (q) { return q === r.open[0]; })) o[r.open[0]] = (o[r.open[0]] || 0) + (r.cells.length + 1) * VALUE[k];
    }
    return o;
  }
  /* 強さ 0よわい 1ふつう 2つよい。つよいは、次の人に渡してしまう点を、引いてくる札も平均して引く */
  function pick(S, lv, rnd) {
    rnd = rnd || Math.random; var L = moves(S), b = L[0], bv = -1e9, tie = 0;
    if (lv === 0 && rnd() < 0.45) return L[Math.floor(rnd() * L.length)];
    L.forEach(function (mv) {
      var v = gain(S, mv.s, mv.t);
      if (lv === 2) {
        var old = S.mk[mv.m], a = 0, c = 0, seen = {}; S.b[mv.s] = mv.t;
        // いま残っている種類を1回ずつ（枚数で重みをつけて）試す。並び順は見ていない
        S.deck.forEach(function (k) { seen[k] = (seen[k] || 0) + 1; });
        S.mk[mv.m] = -1; var base = bestgain(S), mk = S.mk;
        for (var k in seen) { S.mk = [+k, -1, -1]; a += seen[k] * Math.max(base, bestgain(S)); c += seen[k]; }
        S.mk = mk; S.mk[mv.m] = old; S.b[mv.s] = -1; v -= c ? a / c : base;
      }
      if (v > bv + 1e-9) { bv = v; b = mv; tie = 1; } else if (v > bv - 1e-9 && rnd() * ++tie < 1) b = mv;
    });
    return b;
  }
  g.Machi = { VALUE: VALUE, E4: E4, ROT: ROT, KIND: KIND, rots: rots, nb: nb, shuffledDeck: shuffledDeck, create: create, fits: fits, trace: trace, closes: closes, gain: gain, moves: moves, ready: ready, put: put, valid: valid, almost: almost, pick: pick };
  if (typeof WorkerGlobalScope !== 'undefined' && g instanceof WorkerGlobalScope) g.onmessage = function (e) { g.postMessage({ id: e.data.id, mv: pick(e.data.S, e.data.lv) }); };
})(typeof globalThis !== 'undefined' ? globalThis : self);
