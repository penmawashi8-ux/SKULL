// ミニ将棋（5五将棋）の決まりと CPU。画面・Worker・Node のどれからも同じものを読む。
// 検算: analysis/minishogi/crosscheck.cjs（C版と、指せる手が1つずつ同じかを見る）
//
// マスは 0..24（左上から右へ）。先手=0 は下から上へ攻める。
// 駒は 1歩 2銀 3金 4角 5飛 6王。成ると +8、後手の駒は +16。
// 手は from | to<<5 | 成<<10。打つ手は from=25+種類。
(function (g) {
  'use strict';
  var P = 1, GD = 3, KI = 6;
  // 局面1つぶん: 0..24 盤 / 25+種類 先手の持ち駒 / 31+種類 後手の持ち駒 / 37,38 王の位置 / 39 手番
  var N = 40, HA = [25, 31];
  var DR = [-1, -1, -1, 0, 0, 1, 1, 1], DC = [-1, 0, 1, -1, 1, -1, 0, 1], RAY = [];
  for (var s = 0; s < 25; s++) { RAY.push([]); for (var d = 0; d < 8; d++) { var r = (s / 5 | 0) + DR[d], c = s % 5 + DC[d], a = []; while (r >= 0 && r < 5 && c >= 0 && c < 5) { a.push(r * 5 + c); r += DR[d]; c += DC[d]; } RAY[s].push(a); } }
  var GOLD = 95, STEP = [0, 2, 167, GOLD, 0, 0, 255, 0, 0, GOLD, GOLD, 0, 90, 165, 0, 0], SLIDE = [0, 0, 0, 0, 165, 90, 0, 0, 0, 0, 0, 0, 165, 90, 0, 0];
  var VAL = [0, 100, 420, 520, 620, 820, 0, 0, 0, 480, 500, 0, 950, 1250, 0, 0], VH = [0, 130, 470, 570, 700, 930];

  function start(order) {                    // order: 先手から見て左からの並び
    var p = new Uint8Array(N), o = order || [6, 3, 2, 4, 5];
    for (var i = 0; i < 5; i++) { p[20 + i] = o[i]; p[4 - i] = o[i] | 16; if (o[i] === KI) { p[15 + i] = P; p[9 - i] = P | 16; p[37] = 20 + i; p[38] = 4 - i; } }
    return p;
  }
  function att(p, s, side) {
    for (var d = 0; d < 8; d++) {
      var bit = side ? 1 << d : 1 << (7 - d), ray = RAY[s][d];
      for (var i = 0; i < ray.length; i++) {
        var x = p[ray[i]]; if (!x) continue;
        if (x >> 4 === side) { var t = x & 15; if (SLIDE[t] & bit || (i === 0 && STEP[t] & bit)) return true; }
        break;
      }
    }
    return false;
  }
  function inCheck(p) { return att(p, p[37 + p[39]], p[39] ^ 1); }
  function play(p, m, q) {                   // p を m だけ進めて q に書く
    q.set(p);
    var f = m & 31, t = m >> 5 & 31, c = p[39];
    if (f >= 25) { q[HA[c] + f - 25]--; q[t] = (f - 25) | c << 4; }
    else {
      var x = p[f], y = p[t]; q[f] = 0;
      if (y) q[HA[c] + (y & 7)]++;
      if (m >> 10) x |= 8;
      q[t] = x; if ((x & 7) === KI) q[37 + c] = t;
    }
    q[39] = c ^ 1; return q;
  }
  function pseudo(p, o, cap) {
    var n = 0, c = p[39], last = c ? 4 : 0, s, q, i, k;
    for (s = 0; s < 25; s++) {
      var x = p[s]; if (!x || x >> 4 !== c) continue; var t = x & 15, can0 = t < 8 && t !== GD && t !== KI;
      for (var d = 0; d < 8; d++) {
        var bit = c ? 1 << (7 - d) : 1 << d, sl = SLIDE[t] & bit; if (!sl && !(STEP[t] & bit)) continue;
        var ray = RAY[s][d];
        for (i = 0; i < ray.length; i++) {
          q = ray[i]; var y = p[q]; if (y && y >> 4 === c) break;
          var can = can0 && ((q / 5 | 0) === last || (s / 5 | 0) === last);
          if (!cap || y || can) { if (can) o[n++] = s | q << 5 | 1024; if (!(t === P && (q / 5 | 0) === last) && (!cap || y)) o[n++] = s | q << 5; }
          if (y || !sl) break;
        }
      }
    }
    if (!cap) for (k = 1; k < 6; k++) if (p[HA[c] + k]) for (q = 0; q < 25; q++) if (!p[q]) {
      if (k === P) { if ((q / 5 | 0) === last) continue; var ni = false; for (i = 0; i < 5; i++) if (p[i * 5 + q % 5] === (P | c << 4)) ni = true; if (ni) continue; }
      o[n++] = (25 + k) | q << 5;
    }
    return n;
  }
  var T1 = new Uint8Array(N), T2 = new Uint8Array(N);
  function ok(p, m) {                        // 王手放置と打ち歩詰めを除く
    var q = play(p, m, T1); if (att(q, q[37 + p[39]], q[39])) return false;
    if ((m & 31) === 26 && inCheck(q)) { var l = [], n = pseudo(q, l, 0); for (var i = 0; i < n; i++) { var r = play(q, l[i], T2); if (!att(r, r[37 + q[39]], r[39])) return true; } return false; }
    return true;
  }
  function legal(p) { var l = [], o = [], n = pseudo(p, l, 0); for (var i = 0; i < n; i++) if (ok(p, l[i])) o.push(l[i]); return o; }
  function apply(p, m) { return play(p, m, new Uint8Array(N)); }

  /* 局面の列 H（はじめから今まで）を見て決着を返す。null / {w:0|1|-1, why} */
  function result(H, rep) {
    var n = H.length - 1, p = H[n], key = p.join(), first = -1, c = 0;
    for (var i = 0; i <= n; i++) if (H[i].join() === key) { if (!c++) first = i; }
    if (c >= 4) {
      var a = true, b = true;
      for (i = first + 1; i <= n; i++) { if ((n - i) % 2 === 0) { if (!inCheck(H[i])) a = false; } else if (!inCheck(H[i])) b = false; }
      if (a) return { w: p[39], why: 'perp' };          // 王手をかけ続けたのは相手
      if (b) return { w: p[39] ^ 1, why: 'perp' };
      return rep ? { w: 1, why: 'rep' } : { w: -1, why: 'rep' };
    }
    if (!legal(p).length) return { w: p[39] ^ 1, why: inCheck(p) ? 'mate' : 'stuck' };
    return null;
  }

  /* ══════════════ CPU ══════════════ */
  var MATE = 30000, TB = 17, TN = 1 << TB, tk, tl, tv, tm, td, tf, his, ST, nodes = 0, stopAt = 0, REP = 1;
  var seed = 1, Z = new Int32Array(32 * 25 * 2), ZH = new Int32Array(2 * 6 * 3 * 2), ZT = [0, 0];
  function rz() { seed = Math.imul(seed ^ seed >>> 15, seed | 1); seed ^= seed + Math.imul(seed ^ seed >>> 7, seed | 61); seed = seed + 0x6D2B79F5 | 0; return seed; }
  for (var z = 0; z < Z.length; z++) Z[z] = rz();
  for (z = 0; z < ZH.length; z++) ZH[z] = z % 6 < 2 ? 0 : rz();
  ZT = [rz(), rz()];
  function keys(p) {
    var a = p[39] ? ZT[0] : 0, b = p[39] ? ZT[1] : 0, i;
    for (i = 0; i < 25; i++) if (p[i]) { var k = (p[i] * 25 + i) * 2; a ^= Z[k]; b ^= Z[k + 1]; }
    for (var c = 0; c < 2; c++) for (i = 1; i < 6; i++) { k = ((c * 6 + i) * 3 + p[HA[c] + i]) * 2; a ^= ZH[k]; b ^= ZH[k + 1]; }
    KA = a; KB = b;
  }
  var KA = 0, KB = 0, ha = [], hb = [], hc = [], hn = 0;
  function evalp(p) {
    var v = 0, i, x, c, d;
    for (i = 0; i < 25; i++) if ((x = p[i])) v += x >> 4 ? -VAL[x & 15] : VAL[x & 15];
    for (i = 1; i < 6; i++) v += VH[i] * (p[25 + i] - p[31 + i]);
    for (c = 0; c < 2; c++) { var k = p[37 + c], a = 0; for (d = 0; d < 8; d++) if (RAY[k][d].length && att(p, RAY[k][d][0], c ^ 1)) a++; v += (c ? 1 : -1) * 11 * a * (a + 1); }
    return (p[39] ? -v : v) + 20;
  }
  var TIME = {};
  function tick() { if ((++nodes & 1023) === 0 && stopAt && Date.now() > stopAt) throw TIME; }
  function best(l, sc, i, n) { var b = i, j; for (j = i + 1; j < n; j++) if (sc[j] > sc[b]) b = j; var m = l[b], s = sc[b]; l[b] = l[i]; sc[b] = sc[i]; l[i] = m; sc[i] = s; return m; }
  function qs(ply, al, be, d) {
    tick(); var p = ST[ply].p, s = evalp(p); if (s >= be || !d) return s; if (s > al) al = s;
    var l = ST[ply].l, sc = ST[ply].s, n = pseudo(p, l, 1), i, y;
    for (i = 0; i < n; i++) { y = p[l[i] >> 5 & 31]; sc[i] = (y ? VAL[y & 15] * 8 + 8000 : 0) - VAL[p[l[i] & 31] & 15] + (l[i] >> 10) * 3000; }
    for (i = 0; i < n; i++) {
      var m = best(l, sc, i, n); y = p[m >> 5 & 31]; if (y && (y & 7) === KI) return MATE - 1;
      if (s + (y ? VAL[y & 15] + VH[y & 7] : 0) + (m >> 10) * 700 + 150 < al) continue;
      var q = play(p, m, ST[ply + 1].p); if (att(q, q[37 + p[39]], q[39])) continue;
      var v = -qs(ply + 1, -be, -al, d - 1); if (v > al) { al = v; if (v >= be) return v; }
    }
    return al;
  }
  function repval(t) {
    for (var i = hn - 2; i >= 0; i -= 2) if (ha[i] === ha[hn] && hb[i] === hb[hn]) {
      var a = true, b = true; for (var j = i + 1; j <= hn; j++) { if ((hn - j) % 2 === 0) { if (!hc[j]) a = false; } else if (!hc[j]) b = false; }
      if (a) return MATE - 500; if (b) return 500 - MATE; if (!REP) return 0; return t ? MATE - 600 : 600 - MATE;
    }
    return null;
  }
  function srch(ply, d, al, be, ext) {
    tick(); var p = ST[ply].p, ck = inCheck(p); keys(p); ha[hn] = KA; hb[hn] = KB; hc[hn] = ck;
    var r = repval(p[39]); if (r !== null) return r;
    if (ck && ext < 6) { d++; ext++; }
    if (d <= 0) return qs(ply, al, be, 6);
    if (ply > 40) return evalp(p);
    var A = KA, B = KB, e = A >>> (32 - TB), hit = 0, v, i;
    if (tk[e] === A && tl[e] === B) { hit = tm[e]; if (td[e] >= d) { v = tv[e]; if (v > MATE - 200) v -= ply; else if (v < 200 - MATE) v += ply; if (tf[e] === 0 || (tf[e] === 1 && v >= be) || (tf[e] === 2 && v <= al)) return v; } }
    var l = ST[ply].l, sc = ST[ply].s, n = pseudo(p, l, 0), a0 = al, bv = ply - MATE, bm = 0, cnt = 0, h0 = p[39] << 11;
    for (i = 0; i < n; i++) { var m = l[i], f = m & 31, y = p[m >> 5 & 31]; sc[i] = m === hit ? 1 << 28 : y ? (1 << 26) + VAL[y & 15] * 8 - (f < 25 ? VAL[p[f] & 15] : 0) : m >> 10 ? 1 << 25 : m === ST[ply].k ? 1 << 24 : his[h0 | m]; }
    for (i = 0; i < n; i++) {
      m = best(l, sc, i, n); var ss = sc[i]; if ((m & 31) === 26 && !ok(p, m)) continue;
      var q = play(p, m, ST[ply + 1].p); if (att(q, q[37 + p[39]], q[39])) continue; cnt++;
      var rd = d >= 3 && cnt > 4 && ss < 1 << 24 && !ck ? (cnt > 14 ? 2 : 1) : 0; hn++;
      if (cnt === 1) v = -srch(ply + 1, d - 1, -be, -al, ext);
      else { v = -srch(ply + 1, d - 1 - rd, -al - 1, -al, ext); if (v > al && (rd || v < be)) v = -srch(ply + 1, d - 1, -be, -al, ext); }
      hn--;
      if (v > bv) { bv = v; bm = m; if (v > al) { al = v; if (v >= be) { if (ss < 1 << 24) { ST[ply].k = m; if ((his[h0 | m] += d * d) > 1 << 20) for (var k = 0; k < 4096; k++) his[k] >>= 1; } break; } } }
    }
    if (Math.abs(bv) < MATE - 700 || Math.abs(bv) > MATE - 200) { v = bv; if (v > MATE - 200) v += ply; else if (v < 200 - MATE) v -= ply; tk[e] = A; tl[e] = B; tv[e] = v; tm[e] = bm; td[e] = d; tf[e] = bv >= be ? 1 : bv <= a0 ? 2 : 0; }
    return bv;
  }
  /* H: 局面の列  o: { depth, ms, noise, rep }。返り値 { m, v, d } */
  function think(H, o) {
    if (!tk) { tk = new Int32Array(TN); tl = new Int32Array(TN); tv = new Int16Array(TN); tm = new Uint16Array(TN); td = new Int8Array(TN); tf = new Uint8Array(TN); }
    td.fill(-1); tk.fill(0); his = new Int32Array(4096); REP = o.rep ? 1 : 0; nodes = 0;
    ST = []; for (var i = 0; i < 60; i++) ST.push({ p: new Uint8Array(N), l: new Int32Array(256), s: new Int32Array(256), k: 0 });
    ha = []; hb = []; hc = []; var n0 = H.length;
    for (i = 0; i < n0; i++) { keys(H[i]); ha.push(KA); hb.push(KB); hc.push(inCheck(H[i])); }
    var p = H[n0 - 1], l = legal(p), out = { m: l[0], v: 0, d: 0 }, noise = o.noise || 0, D = o.depth || 30;
    if (l.length < 2) return out;
    stopAt = o.ms ? Date.now() + o.ms : 0;
    try {
      for (var d = 1; d <= D; d++) {
        var j = l.indexOf(out.m), al = -MATE, bm = 0; if (d > 1) { l.splice(j, 1); l.unshift(out.m); }
        for (i = 0; i < l.length; i++) {
          play(p, l[i], ST[1].p); hn = n0;
          var v = -srch(1, d - 1, -MATE, -(al - noise), 0);
          if (noise && Math.abs(v) < MATE - 700) v += Math.random() * noise;
          if (v > al || !i) { al = v; bm = l[i]; }
        }
        out = { m: bm, v: al, d: d };
        if (Math.abs(al) > MATE - 200) break;
      }
    } catch (e) { if (e !== TIME) throw e; }
    return out;
  }
  // 強さ。よわいは1手先だけ見て、ゆらぎも大きい
  var LEVELS = { 1: { depth: 1, noise: 260 }, 2: { depth: 2, noise: 60 }, 3: { depth: 3, noise: 30, ms: 1500 }, 4: { depth: 30, ms: 1600 } };
  g.MiniShogi = { start: start, legal: legal, apply: apply, inCheck: inCheck, result: result, think: think, LEVELS: LEVELS, STEP: STEP, SLIDE: SLIDE, HA: HA, nodes: function () { return nodes; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = g.MiniShogi;
  else if (typeof WorkerGlobalScope !== 'undefined' && g instanceof WorkerGlobalScope) g.onmessage = function (e) { var r = think(e.data.H, e.data.o); r.id = e.data.id; g.postMessage(r); };
})(typeof globalThis !== 'undefined' ? globalThis : self);
