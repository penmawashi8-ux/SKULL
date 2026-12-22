// おばけ合戦の決まりと CPU。画面とは切り離してあり、Node からもそのまま読める。
(function (global) {
  'use strict';

  /* ══════════════ 決まり ══════════════ */
  var SIZES = { t: { W: 6, H: 6, blue: 1, red: 1 }, s: { W: 5, H: 5, blue: 3, red: 3 }, l: { W: 6, H: 6, blue: 4, red: 4 } };
  var LIMIT = 100;                       // だれも取られないままこの手数で引き分け

  function create(key, peek) {
    var z = SIZES[key], g = [], n = z.blue + z.red, cols = n === 2 ? 2 : n / 2, x0 = Math.floor((z.W - cols) / 2);
    for (var o = 0; o < 2; o++) for (var i = 0; i < n; i++) {
      var r = Math.floor(i / cols), k = x0 + i % cols, c = (z.H - 1 - r) * z.W + k;
      g.push({ o: o, c: o ? z.W * z.H - 1 - c : c, good: i < z.blue, seen: [o === 0, o === 1] });
    }
    return { W: z.W, H: z.H, g: g, cur: 0, quiet: 0, capd: [[], []], peek: [!!peek, !!peek] };
  }
  function shuffle(S, o, rnd) {
    rnd = rnd || Math.random;
    var m = S.g.filter(function (g) { return g.o === o; });
    for (var i = m.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = m[i].good; m[i].good = m[j].good; m[j].good = t; }
  }
  /** who が外へ出られるすみか。0の人は上のすみ、1の人は下のすみ。 */
  function isExit(S, who, c) { var r = who ? S.H - 1 : 0; return c === r * S.W || c === r * S.W + S.W - 1; }
  function near(S, c) {
    var o = [], k = c % S.W;
    if (c >= S.W) o.push(c - S.W);
    if (c < S.W * (S.H - 1)) o.push(c + S.W);
    if (k > 0) o.push(c - 1);
    if (k < S.W - 1) o.push(c + 1);
    return o;
  }
  /** 動かせる手。unsure=true なら、色が分からないおばけも外へ出られるものとして数える。 */
  function legal(S, who, unsure) {
    var at = {}, out = [];
    S.g.forEach(function (g, i) { if (g.c >= 0) at[g.c] = i; });
    S.g.forEach(function (g, i) {
      if (g.o !== who || g.c < 0) return;
      if (isExit(S, who, g.c) && (g.good === true || (unsure && g.good === null))) out.push({ id: i, exit: true, to: -1, cap: -1 });
      near(S, g.c).forEach(function (t) {
        var j = at[t] === undefined ? -1 : at[t];
        if (j < 0 || S.g[j].o !== who) out.push({ id: i, to: t, cap: j });
      });
    });
    return out;
  }
  function peeks(S, who) {
    var o = [];
    if (S.peek[who]) S.g.forEach(function (g, i) {
      if (g.c >= 0 && g.o !== who && !g.seen[who] && near(S, g.c).some(function (t) { return S.g.some(function (h) { return h.o === who && h.c === t; }); })) o.push(i);
    });
    return o;
  }
  function left(S, o) {
    var z = S.g.filter(function (g) { return g.o === o; }).length / 2, lost = S.capd[o ^ 1];
    var b = lost.filter(Boolean).length;
    return { blue: z - b, red: z - (lost.length - b) };
  }
  /** 手を進める。返り値 cap: 取った色（true=青 / null=取っていない）、end: 決着 */
  function apply(S, m) {
    var who = S.cur, r = { cap: null, end: null };
    if (m.exit) { r.end = { w: who, why: 'exit' }; return r; }
    S.quiet++;
    if (m.cap >= 0) {
      var x = S.g[m.cap]; r.cap = x.good; x.c = -1; S.capd[who].push(x.good); S.quiet = 0;
      var L = left(S, who ^ 1);
      if (L.blue === 0) r.end = { w: who, why: 'blue' };
      else if (L.red === 0) r.end = { w: who ^ 1, why: 'red' };
    }
    S.g[m.id].c = m.to; S.cur = who ^ 1;
    if (!r.end && S.quiet >= LIMIT) r.end = { w: -1, why: 'draw' };
    return r;
  }
  function applyPeek(S, i) { S.g[i].seen[S.cur] = true; S.peek[S.cur] = false; S.quiet++; S.cur ^= 1; }
  /** who が知ってよいことだけを写した盤。CPU にはこれしか渡さない。 */
  function viewOf(S, who) {
    var v = JSON.parse(JSON.stringify(S));
    v.g.forEach(function (g) { if (g.c >= 0 && g.o !== who && !g.seen[who]) g.good = null; });
    return v;
  }
  global.ObakeRules = { SIZES: SIZES, LIMIT: LIMIT, create: create, shuffle: shuffle, isExit: isExit, near: near, legal: legal,
    peeks: peeks, left: left, apply: apply, applyPeek: applyPeek, viewOf: viewOf };

  /* ══════════════ 最後の4個を、まぜる割合つきで読む ══════════════
   * analysis/obake/obake.c と同じ計算を、手数を区切って行う。
   * p = 手番の人の1個目が青である見込み、q = 相手の1個目が青である見込み。
   * 手ごとの値の最大をとり、p について凹にすると「正体ごとに手をまぜた」最善の値になる。 */
  var G = 13, GG = G * G, LEAF = 0.02;
  function exitDist(W, H, who, c) { var r = Math.floor(c / W), k = c % W; return (who ? H - 1 - r : r) + Math.min(k, W - 1 - k); }
  var bufs = [];
  function buf(d, k) { var i = d * 3 + k; return bufs[i] || (bufs[i] = new Float32Array(GG)); }
  /** 結果は out に入る（手番の人から見た値）。root を渡すと手ごとの値も残す。 */
  function solve4(W, H, me, op, who, depth, out, root) {
    var p, q, i, k, best = buf(depth, 0), f = buf(depth, 1);
    if (depth === 0) {
      // 読みを切る所。すみに近い青ほど少しだけ得、とみなす（値は小さく抑える）
      var a = exitDist(W, H, who, me[0]), b = exitDist(W, H, who, me[1]);
      var c = exitDist(W, H, who ^ 1, op[0]), d = exitDist(W, H, who ^ 1, op[1]);
      for (p = 0; p < G; p++) for (q = 0; q < G; q++)
        out[p * G + q] = LEAF * ((q * c + (G - 1 - q) * d) - (p * a + (G - 1 - p) * b)) / (G - 1);
      return;
    }
    best.fill(-9);
    var dirs = [W, -W, 1, -1];
    for (i = 0; i < 2; i++) for (k = 0; k < 4; k++) {
      var s = me[i], t = s + dirs[k];
      if (t < 0 || t >= W * H || (k > 1 && Math.floor(t / W) !== Math.floor(s / W)) || t === me[i ^ 1]) continue;
      if (t === op[0] || t === op[1]) {
        for (q = 0; q < G; q++) { var w = 2 * (t === op[0] ? q : G - 1 - q) / (G - 1) - 1; for (p = 0; p < G; p++) f[p * G + q] = w; }
      } else {
        var ch = buf(depth, 2), m2 = i ? [me[0], t] : [t, me[1]];
        solve4(W, H, op, m2, who ^ 1, depth - 1, ch, null);
        for (p = 0; p < G; p++) for (q = 0; q < G; q++) f[p * G + q] = -ch[q * G + p];
      }
      for (var z = 0; z < GG; z++) if (f[z] > best[z]) best[z] = f[z];
      if (root) root.push({ i: i, to: t, f: Float32Array.from(f) });
    }
    var ex = who ? H - 1 : 0;
    var isX = function (c) { return c === ex * W || c === ex * W + W - 1; };
    if (isX(me[0])) for (q = 0; q < G; q++) best[(G - 1) * G + q] = 1;
    if (isX(me[1])) for (q = 0; q < G; q++) best[q] = 1;
    for (q = 0; q < G; q++) {
      var st = hull(best, q);
      for (k = 0; k + 1 < st.length; k++) for (p = st[k]; p <= st[k + 1]; p++)
        out[p * G + q] = best[st[k] * G + q] + (best[st[k + 1] * G + q] - best[st[k] * G + q]) * (p - st[k]) / (st[k + 1] - st[k]);
    }
  }
  function hull(best, q) {
    var st = [];
    for (var p = 0; p < G; p++) {
      while (st.length > 1) {
        var i = st[st.length - 2], j = st[st.length - 1], yi = best[i * G + q];
        if ((best[j * G + q] - yi) * (p - i) <= (best[p * G + q] - yi) * (j - i) + 1e-7) st.pop(); else break;
      }
      st.push(p);
    }
    return st;
  }
  /** 局面と見込みから「まぜかた」を出す。[{w:割合, p:その手を見たあとの見込み, mv:手}] */
  function plan(W, H, me, op, who, p, q, depth) {
    var root = [], out = new Float32Array(GG);
    solve4(W, H, me, op, who, depth, out, root);
    var best = new Float32Array(GG).fill(-9), arg = new Int8Array(GG).fill(-1);
    root.forEach(function (r, i) { for (var z = 0; z < GG; z++) if (r.f[z] > best[z] + 1e-6) { best[z] = r.f[z]; arg[z] = i; } });
    var ip = Math.round(p * (G - 1)), iq = Math.round(q * (G - 1)), st = hull(best, iq), k = 0;
    while (k + 2 < st.length && st[k + 1] < ip) k++;
    var l = st[k], h = st[k + 1], w = (ip - l) / (h - l);
    var v = [{ w: 1 - w, p: l / (G - 1), mv: root[arg[l * G + iq]] }, { w: w, p: h / (G - 1), mv: root[arg[h * G + iq]] }];
    return { v: out[ip * G + iq], mix: v.filter(function (x) { return x.w > 1e-6; }) };
  }
  global.ObakePlan = plan;
  global.ObakePlanLeaf = function (x) { LEAF = x; };   // 照合用。0 にすると obake.c と同じ計算になる

  /* ══════════════ CPU ══════════════ */
  function Cpu(side, saved) {
    this.me = side;
    this.lg = (saved && saved.lg) || {};      // 相手のおばけごとの「青らしさ」（対数オッズ）
    this.end = (saved && saved.end) || null;  // 最後の4個で、自分の1個目が青だと相手に見えている割合 { mine }
  }
  Cpu.prototype.save = function () { return { lg: this.lg, end: this.end }; };
  Cpu.prototype.sawPeek = function () { this.end = null; };

  function alive(S, o) { var a = []; S.g.forEach(function (g, i) { if (g.o === o && g.c >= 0) a.push(i); }); return a; }
  function touches(S, c, o) { return near(S, c).some(function (t) { return S.g.some(function (g) { return g.o === o && g.c === t; }); }); }

  /** 手が指される直前に呼ばれる。相手の動きかただけから、青らしさを直す（色そのものは見ない）。 */
  Cpu.prototype.see = function (S, m) {
    var me = this.me, op = me ^ 1, lg = this.lg;
    if (S.cur !== op) return;
    if (m.exit) return;
    var add = function (i, x) { if (lg[i] === -99) return; lg[i] = Math.max(-2.5, Math.min(2.5, (lg[i] || 0) + x)); };
    if (m.cap >= 0) this.end = null;
    alive(S, op).forEach(function (i) {
      var g = S.g[i], hot = touches(S, g.c, me);
      if (isExit(S, op, g.c)) { lg[i] = -99; return; }     // 出られるのに出なかった。青ではない
      if (i !== m.id) { if (hot) add(i, -0.45); return; }
      var hot2 = m.cap < 0 && touches(S, m.to, me);
      if (hot && !hot2) add(i, 0.8);
      if (!hot && hot2) add(i, -0.5);
      if (exitDist(S.W, S.H, op, m.to) < exitDist(S.W, S.H, op, g.c)) add(i, 0.12);
    });
  };
  Cpu.prototype.odds = function (S, opp) {
    var v = this.lg, a = v[opp[0]] || 0, b = v[opp[1]] || 0;
    if (S.g[opp[0]].seen[this.me]) return S.g[opp[0]].good ? 1 : 0;
    if (S.g[opp[1]].seen[this.me]) return S.g[opp[1]].good ? 0 : 1;
    if (a === -99) return 0;
    if (b === -99) return 1;
    return 1 / (1 + Math.exp(b - a));
  };

  /** 青らしさと残りの個数から、相手の色を1とおり作る。 */
  function guess(V, me, lg, flat) {
    var op = me ^ 1, n = left(V, op).blue, un = [];
    alive(V, op).forEach(function (i) { var g = V.g[i]; if (g.good === null) un.push(i); else if (g.good) n--; });
    un = un.map(function (i) { return [(flat && lg[i] !== -99 ? 0 : (lg[i] || 0)) - Math.log(-Math.log(Math.random() + 1e-12) + 1e-12), i]; });
    un.sort(function (a, b) { return b[0] - a[0]; });
    un.forEach(function (x, k) { V.g[x[1]].good = k < n; });
  }
  function prob(V, me, lg, flat) {
    var c = {}, N = 60, base = JSON.stringify(V);
    for (var k = 0; k < N; k++) { var X = JSON.parse(base); guess(X, me, lg, flat); X.g.forEach(function (g, i) { if (g.o !== me && g.c >= 0) c[i] = (c[i] || 0) + (g.good ? 1 / N : 0); }); }
    return c;
  }

  /* 全部見えているとみなした読み。色を何とおりも仮定して平均する */
  function evalOpen(S, me) {
    var s = 0;
    for (var o = 0; o < 2; o++) {
      var L = left(S, o), sg = o === me ? 1 : -1, t = L.blue * 2.2 - L.red * 1.6 + (L.blue === 1 ? -1.5 : 0) + (L.red === 1 ? 1.2 : 0), near1 = 99;
      for (var i = 0; i < S.g.length; i++) {
        var g = S.g[i]; if (g.o !== o || g.c < 0) continue;
        var d = exitDist(S.W, S.H, o, g.c);
        if (g.good) { if (d < near1) near1 = d; } else t += 0.04 * (8 - d);
      }
      t += 0.16 * (8 - near1) + (near1 === 0 ? 1.5 : 0);
      s += sg * t;
    }
    return s;
  }
  function search(S, d, a, b, me) {
    if (d === 0) return S.cur === me ? evalOpen(S, me) : -evalOpen(S, me);
    var ms = legal(S, S.cur), who = S.cur;
    if (ms.some(function (m) { return m.exit; })) return 50 + d;
    ms.sort(function (x, y) { return (y.cap >= 0) - (x.cap >= 0); });
    for (var i = 0; i < ms.length; i++) {
      var m = ms[i], g = S.g[m.id], from = g.c, q = S.quiet, v;
      var r = apply(S, m);
      if (r.end) v = r.end.w < 0 ? 0 : r.end.w === who ? 50 + d : -50 - d;
      else v = -search(S, d - 1, -b, -a, me);
      g.c = from; S.cur = who; S.quiet = q;
      if (m.cap >= 0) { S.g[m.cap].c = m.to; S.capd[who].pop(); }
      if (v > a) a = v;
      if (a >= b) return a;
    }
    return a;
  }

  Cpu.prototype.pick = function (V, lv) {
    var me = this.me, op = me ^ 1, ms = legal(V, me), lg = this.lg;
    var ex = ms.filter(function (m) { return m.exit; });
    if (ex.length) return ex[0];
    var i, mine = alive(V, me), opp = alive(V, op);

    // のぞき見：すみに近い、正体の読めない相手がとなりにいるときだけ使う
    if (lv > 1) {
      var pk = peeks(V, me).filter(function (j) { var d = exitDist(V.W, V.H, op, V.g[j].c); return d >= 1 && lg[j] !== -99; });
      if (pk.length) {
        var P0 = prob(V, me, lg, false);
        pk = pk.filter(function (j) { return P0[j] > 0.2 && P0[j] < 0.8; });
        var L0 = left(V, op);
        if (pk.length && (L0.red === 1 || L0.blue === 1 || exitDist(V.W, V.H, op, V.g[pk[0]].c) <= 2)) return { peek: pk[0] };
      }
    }

    if (lv === 3 && mine.length === 2 && opp.length === 2) {
      // 相手の色の見込みは動きかたの癖から。決めつけると裏をかかれるので 1割〜9割におさめる
      var od = this.odds(V, opp), e = { mine: this.end ? this.end.mine : 0.5, opp: od };
      if (od > 0 && od < 1) e.opp = Math.max(0.1, Math.min(0.9, od));
      if (V.g[mine[0]].seen[op] || V.g[mine[1]].seen[op]) e.mine = V.g[mine[0]].good ? 1 : 0;
      mine.forEach(function (j, k) { if (isExit(V, me, V.g[j].c)) e.mine = k ? 1 : 0; });   // すみに居座れば赤とばれている
      var r = plan(V.W, V.H, [V.g[mine[0]].c, V.g[mine[1]].c], [V.g[opp[0]].c, V.g[opp[1]].c], me, e.mine, e.opp, 5);
      // 自分の本当の色に合わせて、手ごとの割合を引き直す
      var blue0 = V.g[mine[0]].good, tot = 0;
      r.mix.forEach(function (x) { x.s = x.w * (blue0 ? x.p : 1 - x.p); tot += x.s; });
      if (tot > 1e-9) {
        var u = Math.random() * tot, ch = r.mix[r.mix.length - 1];
        for (i = 0; i < r.mix.length; i++) { u -= r.mix[i].s; if (u <= 0 && r.mix[i].s > 0) { ch = r.mix[i]; break; } }
        if (ch.mv) {
          this.end = { mine: ch.p };
          var hit = ms.filter(function (m) { return m.id === mine[ch.mv.i] && m.to === ch.mv.to; })[0];
          if (hit) return hit;
        }
      }
    }

    var sc = ms.map(function () { return 0; });
    if (lv === 3) {
      var t0 = Date.now(), base = JSON.stringify(V), n = 0, depth = mine.length + opp.length <= 8 ? 4 : 3;
      while (n < 24 && (n < 4 || Date.now() - t0 < 700)) {
        var X = JSON.parse(base); guess(X, me, lg, n % 4 === 3); n++;
        for (i = 0; i < ms.length; i++) {
          var m = ms[i], Y = JSON.parse(JSON.stringify(X)), z = apply(Y, m);
          sc[i] += Math.max(-30, Math.min(30, z.end ? (z.end.w === me ? 60 : z.end.w < 0 ? 0 : -60) : -search(Y, depth - 1, -99, 99, me)));
        }
      }
      for (i = 0; i < ms.length; i++) {
        sc[i] /= n;
        // 赤にも青と同じように前へ出るくせをつける（動きで色がばれないように）
        var gg = V.g[ms[i].id], fw = exitDist(V.W, V.H, me, gg.c) - exitDist(V.W, V.H, me, ms[i].to);
        sc[i] += fw * (gg.good ? 0.02 : 0.16) + Math.random() * 0.12;
      }
    } else {
      var P = prob(V, me, lg, lv === 1), Lq = left(V, op), Lm = left(V, me);
      for (i = 0; i < ms.length; i++) {
        var a = ms[i], g = V.g[a.id], s = 0;
        if (a.cap >= 0) {
          var pb = P[a.cap];
          s += pb * (Lq.blue === 1 ? 40 : 3.5) - (1 - pb) * (Lq.red === 1 ? 40 : 2.2);
          s += 1.4 * Math.max(0, 3 - exitDist(V.W, V.H, op, V.g[a.cap].c)) * pb;
        }
        var risk = opp.some(function (j) { return j !== a.cap && near(V, V.g[j].c).indexOf(a.to) >= 0; });
        var was = opp.some(function (j) { return near(V, V.g[j].c).indexOf(g.c) >= 0; });
        var w = g.good ? -(Lm.blue === 1 ? 20 : 2.6) : (Lm.red === 1 ? 6 : 1.1);
        s += (risk ? w : 0) - (was ? w : 0);
        s += (exitDist(V.W, V.H, me, g.c) - exitDist(V.W, V.H, me, a.to)) * (g.good ? 0.5 : 0.35);
        if (g.good && isExit(V, me, a.to) && !risk) s += 30;
        opp.forEach(function (j) { if (j !== a.cap && isExit(V, op, V.g[j].c)) s -= 30 * P[j]; });
        sc[i] = s + Math.random() * (lv === 1 ? 6 : 0.8);
      }
    }
    var bi = 0;
    for (i = 1; i < sc.length; i++) if (sc[i] > sc[bi]) bi = i;
    return ms[bi];
  };
  global.ObakeCpu = Cpu;
})(typeof window !== 'undefined' ? window : globalThis);
