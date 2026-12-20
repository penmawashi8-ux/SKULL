// 実装 (hub/public/play/neko/index.html) の 294〜631行目をそのまま抜き出したもの。
// Math.random だけ、やり直せるように種つきのものに差し替えてある。
let _s = 1;
export function seed(x) { _s = x >>> 0 || 1; }
const Math_random = () => { _s ^= _s << 13; _s >>>= 0; _s ^= _s >> 17; _s ^= _s << 5; _s >>>= 0; return _s / 4294967296; };
const Math = new Proxy(globalThis.Math, { get: (t, k) => k === "random" ? Math_random : t[k] });
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // ════════ 問題を作る ════════
  // 作り方の順番:
  //   1. 答え（各行1つ・各列1つ・上下で隣り合わない並び）を先に決める
  //   2. その9マスを種にして、色の区画を育てる
  //   3. 答え以外の解があるうちは、区画の形を直して潰す
  //   4. 当てずっぽうなしで解けるかを確かめる
  // 区画をでたらめに作ると、答えが1通りになることはほぼ無い（5×5以上では0%だった）。
  // 3の手直しを入れて、ようやく毎回作れるようになっている。

  const nb4 = (N, i) => {
    const r = (i / N) | 0, c = i % N, out = [];
    if (r > 0) out.push(i - N);
    if (r < N - 1) out.push(i + N);
    if (c > 0) out.push(i - 1);
    if (c < N - 1) out.push(i + 1);
    return out;
  };

  /** 各行1つ・各列1つ・上下の行で列が隣り合わない並び */
  function randomPlacement(N) {
    const p = new Array(N).fill(-1);
    const used = new Array(N).fill(false);
    const go = r => {
      if (r === N) return true;
      for (const c of shuffle([...Array(N).keys()])) {
        if (used[c]) continue;
        if (r > 0 && Math.abs(p[r - 1] - c) <= 1) continue;
        used[c] = true; p[r] = c;
        if (go(r + 1)) return true;
        used[c] = false; p[r] = -1;
      }
      return false;
    };
    return go(0) ? p : null;
  }

  /** 答えのマスを種にして、色の区画を育てる */
  function growRegions(N, p) {
    const reg = new Int8Array(N * N).fill(-1);
    const frontier = [];
    for (let r = 0; r < N; r++) { reg[r * N + p[r]] = r; frontier.push([]); }
    const push = (g, i) => { if (reg[i] < 0 && !frontier[g].includes(i)) frontier[g].push(i); };
    for (let r = 0; r < N; r++) for (const j of nb4(N, r * N + p[r])) push(r, j);
    const size = new Array(N).fill(1);
    let left = N * N - N;
    while (left > 0) {
      // 小さい区画を優先して育てる。ばらつきは残すので完全には揃えない
      const cand = [...Array(N).keys()].filter(g => frontier[g].some(i => reg[i] < 0));
      if (cand.length === 0) break;
      cand.sort((a, b) => size[a] - size[b]);
      const pool = cand.slice(0, Math.max(1, Math.ceil(cand.length / 2)));
      const g = pool[(Math.random() * pool.length) | 0];
      frontier[g] = frontier[g].filter(i => reg[i] < 0);
      const i = frontier[g][(Math.random() * frontier[g].length) | 0];
      reg[i] = g; size[g]++; left--;
      for (const j of nb4(N, i)) push(g, j);
    }
    if (left > 0) {
      // どの区画からも届かなかったマスは、隣の区画に入れてしまう
      let guard = N * N;
      while (left > 0 && guard-- > 0) {
        for (let i = 0; i < N * N; i++) {
          if (reg[i] >= 0) continue;
          for (const j of nb4(N, i)) if (reg[j] >= 0) { reg[i] = reg[j]; left--; break; }
        }
      }
      if (left > 0) return null;
    }
    return reg;
  }

  /** そのマスと同じ色でつながっているマスの集合 */
  function componentOf(N, reg, start) {
    const seen = new Set();
    if (start < 0) return seen;
    const g = reg[start];
    seen.add(start);
    const st = [start];
    while (st.length) {
      const i = st.pop();
      for (const j of nb4(N, i)) if (reg[j] === g && !seen.has(j)) { seen.add(j); st.push(j); }
    }
    return seen;
  }

  /** 区画がひとつながりか */
  function connected(N, reg, g) {
    let first = -1, n = 0;
    for (let i = 0; i < N * N; i++) if (reg[i] === g) { if (first < 0) first = i; n++; }
    if (first < 0) return false;
    return componentOf(N, reg, first).size === n;
  }

  const regionSizes = (N, reg) => {
    const out = new Array(N).fill(0);
    for (let i = 0; i < N * N; i++) out[reg[i]]++;
    return out;
  };

  /** 解を max 個まで集める */
  function findSolutions(N, reg, max) {
    const out = [];
    const cur = new Array(N).fill(-1);
    const colUsed = new Array(N).fill(false), regUsed = new Array(N).fill(false);
    const go = (r, prev) => {
      if (out.length >= max) return;
      if (r === N) { out.push(cur.slice()); return; }
      for (let c = 0; c < N; c++) {
        if (colUsed[c]) continue;
        if (prev >= 0 && Math.abs(prev - c) <= 1) continue;
        const g = reg[r * N + c];
        if (regUsed[g]) continue;
        colUsed[c] = true; regUsed[g] = true; cur[r] = c;
        go(r + 1, c);
        colUsed[c] = false; regUsed[g] = false; cur[r] = -1;
        if (out.length >= max) return;
      }
    };
    go(0, -1);
    return out;
  }

  /** 解の数を数える（max まで） */
  function countSolutions(N, reg, max) {
    return findSolutions(N, reg, max).length;
  }

  /**
   * 答え p 以外の解を潰す。
   * 別解が使っているマスを隣の色へ移すと、その色にねこが2ひき・元の色が0ひきになり、
   * その並べ方は必ず失格になる。種（答えのマス）は動かさないので、p は残る。
   */
  function refine(N, reg, p, rounds) {
    // 毎回数え直すと、残り少なくなったときの1回が重い。
    // いちど全部（上限まで）出しておき、手元の一覧から落としていく
    const CAP = 200;
    let sols = findSolutions(N, reg, CAP);
    const stillOk = s => {
      const seen = new Array(N).fill(false);
      for (let r = 0; r < N; r++) {
        const g = reg[r * N + s[r]];
        if (seen[g]) return false;
        seen[g] = true;
      }
      return true;
    };
    for (let k = 0; k < rounds; k++) {
      // 手元の一覧は減る一方だが、色を動かすと「同じ色に2ひきで失格」だった並べ方が
      // 生き返ることがある。空になったら数え直して確かめる
      if (sols.length <= 1) {
        const real = findSolutions(N, reg, 2);
        if (real.length <= 1) return real.length === 1;
        sols = findSolutions(N, reg, CAP);
      }
      const q = sols.find(s => s.some((c, r) => c !== p[r]));
      if (!q) return false;
      const rows = shuffle(q.map((c, r) => r).filter(r => q[r] !== p[r]));
      let done = false;
      const size = regionSizes(N, reg);
      // 1周目は1マスだけ動かす。それで足りないときだけ塊ごと動かす
      for (const chunk of [false, true]) {
        for (const r of rows) {
          const i = r * N + q[r], A = reg[i];
          const others = [...new Set(nb4(N, i).map(j => reg[j]).filter(g => g !== A))];
          shuffle(others);
          // 小さい色へ寄せると、区画の大きさが偏りにくい
          others.sort((a, b) => size[a] - size[b]);
          for (const B of others) {
            const saved = reg.slice();
            reg[i] = B;
            if (!chunk && !connected(N, reg, A)) { reg.set(saved); continue; }
            // A が切れたら、種が残らない側をまとめて B へ送る。
            // 切れた側は必ず i に接していたので、i を含む B とつながる
            if (!connected(N, reg, A)) {
              const seed = A * N + p[A];
              const keep = componentOf(N, reg, seed);
              const move = [];
              for (let m = 0; m < N * N; m++) if (reg[m] === A && !keep.has(m)) move.push(m);
              // まとめて送ると B がどんどん太る。9×9で200問作って測ったところ、
              // 上限を付けないといちばん大きい区画が中央値16マス・最大30マスになり、
              // 盤の3分の1が1色という問題が出ていた。2マスまでに絞ると中央値14・最大21
              if (move.length > 2 || move.includes(seed)) { reg.set(saved); continue; }
              for (const m of move) reg[m] = B;
            }
            if (connected(N, reg, A) && connected(N, reg, B)) { done = true; break; }
            reg.set(saved);
          }
          if (done) break;
        }
        if (done) break;
      }
      if (!done) return false;
      sols = sols.filter(stillOk);
    }
    return false;
  }

  // ── 当てずっぽうなしで解けるか ──
  const UNK = 0, CAT = 1, NO = 2;

  function groupsOf(N, reg) {
    const gs = [];
    for (let r = 0; r < N; r++) gs.push([...Array(N).keys()].map(c => r * N + c));
    for (let c = 0; c < N; c++) gs.push([...Array(N).keys()].map(r => r * N + c));
    const byReg = Array.from({ length: N }, () => []);
    for (let i = 0; i < N * N; i++) byReg[reg[i]].push(i);
    return gs.concat(byReg);
  }

  /** そのマスに置いたとき、同時に消えるマス（行・列・区画・まわりの8マス） */
  function killsOf(N, reg, i) {
    const r = (i / N) | 0, c = i % N, out = new Set();
    for (let k = 0; k < N; k++) { out.add(r * N + k); out.add(k * N + c); }
    for (let k = 0; k < N * N; k++) if (reg[k] === reg[i]) out.add(k);
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      const rr = r + dr, cc = c + dc;
      if (rr >= 0 && rr < N && cc >= 0 && cc < N) out.add(rr * N + cc);
    }
    out.delete(i);
    return [...out];
  }

  /**
   * 人が使う決め手だけで最後まで解けるかを確かめる。
   *  1. 行・列・色に残る候補が1つ → そこで確定
   *  2. 確定したら、同じ行・列・色とまわりの8マスを消す
   *  3. ある色の候補が1行（1列）に収まる → その行（列）の他のマスを消す
   *     行・列の候補が1色に収まる → その色の他のマスを消す
   *  4. そのマスに置くと、どこかの行・列・色の候補が全部消える → そのマスは無い
   *
   * easy を立てると 4 を使わない。4 は「置いてみて、別のどこかが行き詰まる」を
   * 見る一段深い読みで、ここだけ難しさが跳ね上がる。測ったところ 1〜3 だけで
   * 解ける問題は全体の13%しかなく、放っておくと「やさしい」も同じ重さになる
   */
  function logicSolve(N, reg, easy) {
    const st = new Uint8Array(N * N);
    const gs = groupsOf(N, reg);
    const kills = [];
    for (let i = 0; i < N * N; i++) kills.push(killsOf(N, reg, i));
    const cands = g => gs[g].filter(i => st[i] === UNK);
    const hasCat = g => gs[g].some(i => st[i] === CAT);
    const place = i => {
      st[i] = CAT;
      for (const j of kills[i]) if (st[j] === UNK) st[j] = NO;
    };
    let moved = true, guard = 4000;
    while (moved && guard-- > 0) {
      moved = false;
      for (let g = 0; g < gs.length; g++) {
        if (hasCat(g)) continue;
        const c = cands(g);
        if (c.length === 0) return null;          // 矛盾
        if (c.length === 1) { place(c[0]); moved = true; }
      }
      if (moved) continue;
      for (let g = 0; g < gs.length && !moved; g++) {
        if (hasCat(g)) continue;
        const c = cands(g);
        const rows = new Set(c.map(i => (i / N) | 0));
        const cols = new Set(c.map(i => i % N));
        const regs = new Set(c.map(i => reg[i]));
        const wipe = list => {
          for (const i of list) if (st[i] === UNK && !c.includes(i)) { st[i] = NO; moved = true; }
        };
        if (rows.size === 1) wipe(gs[[...rows][0]]);
        if (cols.size === 1) wipe(gs[N + [...cols][0]]);
        if (regs.size === 1) wipe(gs[2 * N + [...regs][0]]);
      }
      if (moved || easy) continue;
      for (let i = 0; i < N * N && !moved; i++) {
        if (st[i] !== UNK) continue;
        const dead = new Set(kills[i]);
        for (let g = 0; g < gs.length; g++) {
          if (hasCat(g)) continue;
          if (gs[g].includes(i)) continue;
          const c = cands(g);
          if (c.length && c.every(j => dead.has(j))) { st[i] = NO; moved = true; break; }
        }
      }
    }
    let n = 0;
    for (let i = 0; i < N * N; i++) if (st[i] === CAT) n++;
    return n === N ? st : null;
  }

  /** 大きい区画から小さい区画へ、境目のマスを移して形を整える */
  function balance(N, reg, p, rounds) {
    const seeds = new Set(p.map((c, r) => r * N + c));
    for (let k = 0; k < rounds; k++) {
      const size = regionSizes(N, reg);
      const big = size.indexOf(Math.max(...size));
      const small = Math.min(...size);
      if (size[big] - small <= 2) return;
      const moves = [];
      for (let i = 0; i < N * N; i++) {
        if (reg[i] !== big || seeds.has(i)) continue;
        for (const j of nb4(N, i)) {
          if (reg[j] !== big && size[reg[j]] < size[big] - 1) moves.push([i, reg[j]]);
        }
      }
      if (moves.length === 0) return;
      shuffle(moves);
      moves.sort((a, b) => size[a[1]] - size[b[1]]);
      let moved = false;
      for (const [i, B] of moves.slice(0, 6)) {
        const saved = reg.slice();
        reg[i] = B;
        if (connected(N, reg, big) && connected(N, reg, B)
            && countSolutions(N, reg, 2) === 1) { moved = true; break; }
        reg.set(saved);
      }
      if (!moved) return;
    }
  }

  /** 問題を1つ作る。答えが1通りで、当てずっぽうなしで解けるものだけ返す。
   *  easy のときは、やさしい決め手だけで解けるものに絞る */
  function generate(N, easy) {
    for (let t = 0; t < 120; t++) {
      const p = randomPlacement(N);
      if (!p) continue;
      const reg = growRegions(N, p);
      if (!reg) continue;
      if (!refine(N, reg, p, 400)) continue;
      if (!logicSolve(N, reg, easy)) continue;
      // 形を整える。整えた結果が当てずっぽう頼みになったら、整える前に戻す
      const before = reg.slice();
      balance(N, reg, p, 30);
      if (!logicSolve(N, reg, easy)) reg.set(before);
      return { reg, sol: p };
    }
    return null;
  }

  // 5×5は「やさしい」なので、一段深い読みが要る問題は出さない
  const easyOf = n => n <= 5;
export { shuffle, nb4, randomPlacement, growRegions, componentOf, connected, regionSizes, findSolutions, countSolutions, refine, groupsOf, killsOf, logicSolve, balance, generate, easyOf, UNK, CAT, NO };
