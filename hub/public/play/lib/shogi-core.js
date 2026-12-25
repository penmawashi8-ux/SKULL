// 将棋のルールとCPU。盤の大きさ・成れる段・最初の並びを渡して使う（本将棋9×9、てのひら将棋3×4）。
// 局面 S：[0..N-1] 盤（0=左上）、[N + 番*8 + 駒] 持ち駒の数、[N+16] 手番(0先手 1後手)
// 駒：1歩 2香 3桂 4銀 5角 6飛 7金 8王、成ると +8。後手は +16。手：from | to<<7 | 成る<<14（持ち駒を打つときの from は N+駒）
(function (root) {
  'use strict';
  const D8 = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
  const NAME = ['', '歩', '香', '桂', '銀', '角', '飛', '金', '王', 'と', '杏', '圭', '全', '馬', '龍'];
  // 向きの印。先手（上へ進む）から見た D8 のうち、1歩だけ動ける向きと、どこまでも動ける向き
  const GOLD = 0b01011111, STEP = [0, 2, 0, 0, 0b10100111, 0, 0, GOLD, 255, GOLD, GOLD, GOLD, GOLD, 0b01011010, 0b10100101], SLIDE = [0, 0, 2, 0, 0, 0b10100101, 0b01011010, 0, 0, 0, 0, 0, 0, 0b10100101, 0b01011010];

  root.BGShogi = function (cfg) {
    const G = root.BGSearch, W = cfg.w, R = cfg.h, N = W * R, T = N + 16, KINDS = cfg.kinds, PRO = cfg.promote || [1, 2, 3, 4, 5, 6], Z = G.zobrist(32 * N + 400, 4242), Y = G.zobrist(32 * N + 400, 99991);
    // LINE[駒(0..31)][マス] = 進める列の配列。1歩の駒は長さ1の列になる
    const LINE = Array.from({ length: 32 }, (_, x) => { const t = x & 15, g = x >> 4 ? -1 : 1; if (!t || t > 14) return null; return Array.from({ length: N }, (_, s) => {
      const out = [], r = Math.floor(s / W), c = s % W;
      const go = (dr, dc, one) => { const a = []; let y = r, z = c; for (;;) { y += dr * g; z += dc * g; if (y < 0 || y >= R || z < 0 || z >= W) break; a.push(y * W + z); if (one) break; } if (a.length) out.push(a); };
      if (t === 3) { go(-2, -1, true); go(-2, 1, true); } else D8.forEach(([a, b], i) => { if (SLIDE[t] >> i & 1) go(a, b, false); else if (STEP[t] >> i & 1) go(a, b, true); });
      return out; }); });
    // 王のマスから逆にたどって「どの駒なら届くか」を見るための表
    const FROM = [0, 1].map((by) => Array.from({ length: N }, (_, s) => { const out = [], r = Math.floor(s / W), c = s % W, g = by ? -1 : 1;
      D8.forEach(([dr, dc], i) => { const a = []; let y = r, z = c; for (;;) { y -= dr * g; z -= dc * g; if (y < 0 || y >= R || z < 0 || z >= W) break; a.push(y * W + z); } if (a.length) out.push([a, i]); });
      return out; }));
    const KNF = [0, 1].map((by) => Array.from({ length: N }, (_, s) => { const r = Math.floor(s / W) + (by ? -2 : 2), c = s % W; return r < 0 || r >= R ? [] : [c - 1, c + 1].filter((x) => x >= 0 && x < W).map((x) => r * W + x); }));
    const adv = (p, s) => { const r = Math.floor(s / W); return p ? r : R - 1 - r; };                  // 自分から見て何段進んだか
    const inZone = (p, s) => adv(p, s) >= R - cfg.zone, dead = (t, p, s) => (t === 1 || t === 2 ? adv(p, s) === R - 1 : t === 3 ? adv(p, s) >= R - 2 : false);

    const start = (o) => { const S = new Array(T + 1).fill(0); cfg.start(S, o || {}); return S; };
    function hit(b, s, by) {
      const k = by << 4;
      for (const [l, i] of FROM[by][s]) for (let n = 0; n < l.length; n++) { const p = b[l[n]]; if (!p) continue; if (p >> 4 === by) { const t = p & 15; if (SLIDE[t] >> i & 1 || (n === 0 && STEP[t] >> i & 1)) return true; } break; }
      for (const x of KNF[by][s]) if (b[x] === 3 + k) return true;
      return false;
    }
    function gen(b, hd, p, caps) {
      const out = [], k = p << 4;
      for (let s = 0; s < N; s++) {
        const x = b[s]; if (!x || x >> 4 !== p) continue; const t = x & 15, can = PRO.includes(t), z = inZone(p, s);
        for (const l of LINE[x][s]) for (const to of l) {
          const y = b[to]; if (y && y >> 4 === p) break; const pr = can && (z || inZone(p, to));
          if (pr && (y || !caps || t === 1 || t > 4)) out.push(s | to << 7 | 1 << 14);
          if ((y || !caps) && !(pr && (dead(t, p, to) || (caps && (t === 1 || t > 4))))) out.push(s | to << 7);
          if (y) break;
        }
      }
      if (caps) return out;
      for (const t of KINDS) {
        if (!hd[p * 8 + t]) continue; const no = t === 1 ? new Uint8Array(W) : null; if (no) for (let s = 0; s < N; s++) if (b[s] === 1 + k) no[s % W] = 1;
        for (let s = 0; s < N; s++) if (!b[s] && !dead(t, p, s) && !(no && no[s % W])) out.push((N + t) | s << 7);
      }
      return out;
    }
    function put(b, hd, p, m) {
      const f = m & 127, to = m >> 7 & 127, y = b[to];
      if (f >= N) { hd[p * 8 + f - N]--; b[to] = f - N + (p << 4); } else { if (y) hd[p * 8 + ((y & 15) === 8 ? 8 : (y & 15) > 8 ? (y & 15) - 8 : y & 15) % 8]++; b[to] = b[f] + (m >> 14 ? 8 : 0); b[f] = 0; }
      return y;
    }
    function apply(S, m) { const b = S.slice(0, N), hd = S.slice(N, T); put(b, hd, S[T], m); return b.concat(hd, S[T] ^ 1); }
    const king = (S, p) => S.indexOf(8 + p * 16);
    const inCheck = (S) => hit(S, king(S, S[T]), S[T] ^ 1);
    function raw(S) { return gen(S, S.slice(N, T), S[T], false).filter((m) => { const A = apply(S, m); return !hit(A, king(A, S[T]), S[T] ^ 1); }); }
    // 打ち歩詰め（持ち駒の歩を打って詰ませる）は反則
    const legal = (S) => raw(S).filter((m) => { if ((m & 127) !== N + 1) return true; const A = apply(S, m); return !inCheck(A) || raw(A).length > 0; });
    function result(H, opt) {
      const S = H[H.length - 1], p = S[T];
      if (cfg.tryWin && adv(p ^ 1, king(S, p ^ 1)) === R - 1) return { w: p ^ 1, why: 'try' };   // 王が奥の段に着いた
      if (!legal(S).length) return { w: p ^ 1, why: inCheck(S) ? 'mate' : 'stuck' };
      const k = S.join(), same = []; for (let i = H.length - 1; i >= 0; i -= 2) if (H[i].join() === k) same.push(i);
      if (same.length >= 4) {
        const a = same[same.length - 1]; let me = true, he = true;                                     // くり返しの間、ずっと王手だったか
        for (let i = a + 2; i < H.length; i += 2) if (!inCheck(H[i])) he = false; for (let i = a + 1; i < H.length; i += 2) if (!inCheck(H[i])) me = false;
        if (he && !cfg.simpleRep) return { w: p, why: 'perp' }; if (me && !cfg.simpleRep) return { w: p ^ 1, why: 'perp' }; return { w: cfg.repWin ? cfg.repWin(opt) : -1, why: 'rep' };
      }
      return H.length > (cfg.maxPly || 400) ? { w: -1, why: 'long' } : null;
    }

    /* ── CPU ── */
    const V = cfg.value, near = (a, b) => Math.max(Math.abs(Math.floor(a / W) - Math.floor(b / W)), Math.abs(a % W - b % W));
    const HV = V.map((v) => Math.round(v * 1.08));
    function board(S) {
      const b = new Int8Array(N), hd = new Int8Array(16), st = []; let p = S[T]; for (let i = 0; i < N; i++) b[i] = S[i]; for (let i = 0; i < 16; i++) hd[i] = S[N + i];
      const kp = [king(S, 0), king(S, 1)], P = {
        k1: 0, k2: 0, gen: (c) => gen(b, hd, p, c),
        order(m) { const y = b[m >> 7 & 127] & 15, f = m & 127; return y ? V[y] * 10 - V[f >= N ? f - N : b[f] & 15] + 2000 + (m >> 14 ? 400 : 0) : m >> 14 ? 1500 : 0; },
        make(m) {
          const f = m & 127, to = m >> 7 & 127; st.push([m, b.slice(), hd.slice(), p, P.k1, P.k2, kp[0], kp[1]]);
          const old = b[to], x = f < N ? b[f] : 0; put(b, hd, p, m); if ((x & 15) === 8) kp[p] = to;
          if (hit(b, kp[p], p ^ 1)) { P.undo(); return false; }
          const h = (i, a, c) => { P.k1 ^= Z[a * N + i] ^ Z[c * N + i]; P.k2 ^= Y[a * N + i] ^ Y[c * N + i]; }; h(to, old, b[to]); if (f < N) h(f, x, 0);
          const o = st[st.length - 1][2]; for (let i = p * 8; i < p * 8 + 8; i++) if (o[i] !== hd[i]) { P.k1 ^= Z[32 * N + 20 + i * 19 + o[i]] ^ Z[32 * N + 20 + i * 19 + hd[i]]; P.k2 ^= Y[32 * N + 20 + i * 19 + o[i]] ^ Y[32 * N + 20 + i * 19 + hd[i]]; }
          P.k1 ^= Z[32 * N]; P.k2 ^= Y[32 * N]; p ^= 1; return true;
        },
        undo() { const x = st.pop(); b.set(x[1]); hd.set(x[2]); p = x[3]; P.k1 = x[4]; P.k2 = x[5]; kp[0] = x[6]; kp[1] = x[7]; },
        pass() { st.push([0, b.slice(), hd.slice(), p, P.k1, P.k2, kp[0], kp[1]]); P.k1 ^= Z[32 * N] ^ 0x3333; P.k2 ^= Y[32 * N]; p ^= 1; }, unpass() { P.undo(); },
        check: () => hit(b, kp[p], p ^ 1), stuck: (ply) => -G.MATE + ply,
        over: cfg.tryWin ? (ply) => (adv(p ^ 1, kp[p ^ 1]) === R - 1 ? -G.MATE + ply : null) : null,
        value() {
          let v = 0;
          for (let s = 0; s < N; s++) { const x = b[s]; if (!x) continue; const c = x >> 4, t = x & 15; let q = V[t];
            if (t !== 8) { const dk = near(s, kp[c ^ 1]), dm = near(s, kp[c]); q += V[t] > 250 || t > 8 ? Math.max(0, 5 - dk) * 9 : 0; if (t === 4 || t === 7) q += Math.max(0, 4 - dm) * 11; if (cfg.pos) q += cfg.pos(t, c, s, adv(c, s)); }
            else if (cfg.pos) q += cfg.pos(8, c, s, adv(c, s));
            v += c ? -q : q; }
          for (const t of KINDS) v += (hd[t] - hd[8 + t]) * HV[t];
          if (cfg.safe) for (const c of [0, 1]) { let n = 0; const k = kp[c]; for (const l of LINE[8][k]) { const x = b[l[0]]; if (x && x >> 4 === c) n += 6; else if (hit(b, l[0], c ^ 1)) n -= 17; } v += c ? -n : n; }
          return (p ? -v : v) + 12;
        },
      };
      for (let s = 0; s < N; s++) { P.k1 ^= Z[b[s] * N + s]; P.k2 ^= Y[b[s] * N + s]; }
      for (let i = 0; i < 16; i++) { P.k1 ^= Z[32 * N + 20 + i * 19 + hd[i]]; P.k2 ^= Y[32 * N + 20 + i * 19 + hd[i]]; }
      if (p) { P.k1 ^= Z[32 * N]; P.k2 ^= Y[32 * N]; }
      return P;
    }
    function run(H, o) {
      const S = H[H.length - 1], P = board(S), past = H.slice(-40, -1).map((x) => board(x).k1), ok = legal(S), bad = raw(S).filter((m) => !ok.includes(m));
      return G.search(P, { ...o, past, avoid: bad.length ? bad : null });
    }
    function think(H, opt, level) {
      const o = { ...cfg.levels[level] }; if (level > 2 && H.length < 8) Object.assign(o, { noise: 30, depth: 3 });
      return run(H, o).m;
    }
    return { start, turn: (S) => S[T], legal, apply, result, think, run, inCheck, king, hit, N, W, R, T, NAME, STEP, SLIDE, D8,
      steps: (m) => { const f = m & 127; return [f >= N ? 'h' + (f - N) : f, m >> 7 & 127]; } };
  };

  /** 画面のほうで使う、駒の絵と手の名前（どの将棋でも同じ） */
  root.BGShogiView = function (E) {
    const { N, W, STEP, SLIDE, D8, NAME } = E, FULL = { 10: '成香', 11: '成桂', 12: '成銀' };
    function piece(x, ctx, cell, side) {
      const t = x & 15, up = cell >= 0 ? x >> 4 === ctx.view : side === undefined || side === ctx.view, hint = ctx.show('hint'), red = t > 8;
      let h = '<path d="M10 1.3 16.4 4.6 18.1 18.3H1.9L3.6 4.6Z" fill="#fff6dc" stroke="#4a3524" stroke-width="0.8" stroke-linejoin="round"/>';
      if (hint) { if (t === 3) h += '<circle cx="6.800" cy="3.900" r="0.95" fill="#1f6b4f"/><circle cx="13.200" cy="3.900" r="0.95" fill="#1f6b4f"/>';
        D8.forEach(([dr, dc], d) => { const l = Math.hypot(dr, dc), ux = dc / l, uy = dr / l, k = dr < 0 ? (dc ? 7.2 : 6.6) : dr ? (dc ? 8.6 : 6.1) : 6.7, a = 10 + ux * k, b = 10.7 + uy * k;
          if (SLIDE[t] >> d & 1) h += '<path d="M' + (a - ux * 1.5).toFixed(1) + ' ' + (b - uy * 1.5).toFixed(1) + 'l' + (ux * 2.6).toFixed(1) + ' ' + (uy * 2.6).toFixed(1) + '" stroke="#1f6b4f" stroke-width="1.3" stroke-linecap="round"/>';
          else if (STEP[t] >> d & 1) h += '<circle cx="' + a.toFixed(1) + '" cy="' + b.toFixed(1) + '" r="0.95" fill="#1f6b4f"/>'; }); }
      const f = red ? '#b3261e' : '#2b1d12', u = FULL[t];
      h += u ? '<text x="10" y="10.4" font-size="6" fill="' + f + '">' + u[0] + '</text><text x="10" y="16.2" font-size="6" fill="' + f + '">' + u[1] + '</text>' : '<text x="10" y="' + (hint ? 14 : 14.8) + '" font-size="' + (hint ? 8.6 : 10.6) + '" fill="' + f + '">' + NAME[t] + '</text>';
      return '<g transform="' + (up ? '' : 'rotate(180 10 10) ') + 'translate(.6 .5) scale(.94)">' + h + '</g>';
    }
    const full = (t) => FULL[t] || NAME[t];
    return {
      piece, at: (S, c) => S[c],
      hand: (S, p) => [6, 5, 7, 4, 3, 2, 1].filter((k) => S[N + p * 8 + k]).map((k) => ({ id: 'h' + k, x: k, n: S[N + p * 8 + k], name: NAME[k] })),
      check: (S) => (E.inCheck(S) ? E.king(S, E.turn(S)) : -1), took: (S, A, m) => !!S[m >> 7 & 127],
      moveName(m, S) { const f = m & 127, t = m >> 7 & 127; return (W - t % W) + '一二三四五六七八九'[Math.floor(t / W)] + (f >= N ? NAME[f - N] + '打' : full(S[f] & 15) + (m >> 14 ? '成' : '')); },
      choose(ms, S) { const a = ms.find((m) => m >> 14), t = S[a & 127] & 15, sorted = ms; return { title: '成りますか？', text: NAME[t] + 'は、成ると「' + full(t + 8) + '」になります。', items: sorted.map((m) => (m >> 14 ? { x: t + 8, label: '成る' } : { x: t, label: 'そのまま' })) }; },
      alert: (x) => (E.inCheck(x.S) ? '王手です！王を守ってください' : ''),
      reason: (r, W2, O) => ({ mate: O + 'の王が詰みました。', stuck: O + 'は指せる手がありません。', perp: O + 'が王手をかけ続けて、同じ局面が4回出ました。', rep: '同じ局面が4回出ました（千日手）。', long: '長くなったので、引き分けにします。', try: W2 + 'の王が、いちばん奥の段に着きました（トライ）。' }[r.why]),
    };
  };
})(typeof self !== 'undefined' ? self : globalThis);
