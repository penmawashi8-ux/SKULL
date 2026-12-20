// ボドゲ広場の「ねこさがし」の解析。
//
// 実装の問題づくりと解き筋の判定（core.mjs）をそのまま使う。
// Math.random だけ種つきに差し替えてあるので、何度でも同じ結果が出る。
//
// 測るもの
//   1. 色を無視したときの、ねこの並べ方の総数（全数え上げ）
//   2. 実際に出る問題で、答えが1通りであること
//   3. 必要な決め手の段階（1〜3だけで解けるか、4が要るか）
//   4. 区画（色）の大きさの分布
//   5. 問題を1問作るのに何回試しているか
//
// 使い方:
//   node solve.mjs count            色を無視した並べ方を数える（検算つき）
//   node solve.mjs gen <N> <n> <seed>   問題を作って調べる

import * as C from './core.mjs';
import { writeFileSync } from 'fs';

// ── 1. 色を無視した並べ方の総数 ──────────────────────────
// 各行に1ぴき、各列に1ぴき、ナナメも含めて隣り合わない。
// 行ごとの列番号を並べた順列 p で、|p[r+1] - p[r]| != 1 であればよい。
function countPlacements(N) {
  let total = 0;
  const used = new Array(N).fill(false);
  const p = new Array(N);
  const rec = (r) => {
    if (r === N) { total++; return; }
    for (let c = 0; c < N; c++) {
      if (used[c]) continue;
      if (r > 0 && Math.abs(c - p[r - 1]) === 1) continue;
      used[c] = true; p[r] = c;
      rec(r + 1);
      used[c] = false;
    }
  };
  rec(0);
  return total;
}

// 検算: 並べ方を1つずつ作り直して、規則を直に確かめる
function verifyPlacements(N) {
  let total = 0;
  const perm = [...Array(N).keys()];
  const rec = (k) => {
    if (k === N) {
      for (let r = 0; r + 1 < N; r++) {
        // ナナメ隣りの禁止は、行が隣り合う組だけで足りる
        if (Math.abs(perm[r] - perm[r + 1]) === 1) return;
      }
      total++;
      return;
    }
    for (let i = k; i < N; i++) {
      [perm[k], perm[i]] = [perm[i], perm[k]];
      rec(k + 1);
      [perm[k], perm[i]] = [perm[i], perm[k]];
    }
  };
  rec(0);
  return total;
}

function cmdCount() {
  // 他の方の結果（OEIS A002464 / Hertzsprung の問題）と照らし合わせる
  const known = { 1: 1, 2: 0, 3: 0, 4: 2, 5: 14, 6: 90, 7: 646, 8: 5242, 9: 47622 };
  console.log('■ 色を無視したときの、ねこの並べ方の総数');
  console.log('  （各行1ぴき・各列1ぴき・ナナメも含めて隣り合わない）');
  for (let n = 1; n <= 9; n++) {
    const a = countPlacements(n);
    const b = verifyPlacements(n);
    const k = known[n];
    console.log('  %d×%d: %s通り   （数え直し %s / 既知の値 %s）%s',
      n, n, a.toLocaleString(), b.toLocaleString(), k.toLocaleString(),
      a === b && a === k ? ' 一致' : ' ★ちがう★');
    if (a !== b || a !== k) throw new Error('数が合わない: ' + n);
  }
  console.log('  既知の値は OEIS A002464（Hertzsprung の問題）。こちらでは独立に2通りの方法で数え、');
  console.log('  どちらも同じ値になった。');
}

// ── 2〜5. 実際に出る問題を調べる ─────────────────────────

function analyse(N, n, seedVal) {
  C.seed(seedVal);
  const easy = C.easyOf(N);
  let made = 0, uniq = 0, needDeep = 0;
  const regSizes = [];
  let maxRegSum = 0, minRegSum = 0;
  let catsSum = 0;
  const t0 = Date.now();
  for (let t = 0; t < n; t++) {
    const g = C.generate(N, easy);
    if (!g) { continue; }
    made++;
    // 答えが1通りかを、色の条件まで入れて数え直す
    const sols = C.findSolutions(N, g.reg, 3);
    if (sols.length === 1) uniq++;
    else throw new Error('答えが1通りでない問題ができた: ' + sols.length);
    // 本物の答えが、数え上げた答えと一致するか
    const got = sols[0];
    for (let r = 0; r < N; r++) {
      if (got[r] !== g.sol[r]) throw new Error('答えが食い違う');
    }
    // 決め手の段階。1〜3 だけで解けるか（easy=true が 1〜3 だけ）
    const shallow = C.logicSolve(N, g.reg, true);
    if (!shallow) needDeep++;
    // 1〜4 で解けることは generate が保証しているが、念のため
    if (!C.logicSolve(N, g.reg, false)) throw new Error('4まで使っても解けない問題ができた');
    const size = C.regionSizes(N, g.reg);
    regSizes.push(...size);
    maxRegSum += Math.max(...size);
    minRegSum += Math.min(...size);
    catsSum += N;
  }
  const ms = Date.now() - t0;
  const hist = {};
  for (const s of regSizes) hist[s] = (hist[s] || 0) + 1;
  const res = {
    N, n, seed: seedVal, easy,
    made, unique: uniq,
    need_deep: needDeep,
    need_deep_rate: needDeep / made,
    region_mean: regSizes.reduce((a, b) => a + b, 0) / regSizes.length,
    region_max_mean: maxRegSum / made,
    region_min_mean: minRegSum / made,
    region_max: Math.max(...regSizes),
    region_min: Math.min(...regSizes),
    region_hist: hist,
    ms_per_puzzle: ms / made,
    placements_ignoring_colour: countPlacements(N),
  };
  console.log('');
  console.log(`■ ${N}×${N}（${easy ? 'やさしい決め手だけで解ける問題に絞る' : '一段深い読みも許す'}）${made}問`);
  console.log(`  答えが1通りだった問題: ${uniq} / ${made}`);
  console.log(`  色を無視した並べ方の総数: ${res.placements_ignoring_colour.toLocaleString()}通り`);
  console.log(`  1〜3の決め手だけで解ける: ${(100 * (1 - res.need_deep_rate)).toFixed(1)}%（残り ${(100 * res.need_deep_rate).toFixed(1)}% は4が要る）`);
  console.log(`  区画の大きさ: いちばん小さい区画 ${res.region_min}マス / いちばん大きい区画 ${res.region_max}マス（平均は必ず${N}マス）`);
  console.log(`  1問のなかで いちばん大きい区画: 平均 ${res.region_max_mean.toFixed(2)}マス / いちばん小さい区画: 平均 ${res.region_min_mean.toFixed(2)}マス`);
  console.log(`  1問作るのにかかった時間: 平均 ${res.ms_per_puzzle.toFixed(1)}ms`);
  console.log('  区画の大きさの内訳:', JSON.stringify(hist));
  writeFileSync(new URL('./results_' + N + '.json', import.meta.url),
    JSON.stringify(res, null, 1));
}

const cmd = process.argv[2] || 'count';
if (cmd === 'count') cmdCount();
else analyse(+process.argv[3], +process.argv[4], +(process.argv[5] || 1));
