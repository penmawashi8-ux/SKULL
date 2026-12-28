// src/gameExamples.ts に書いた計算を、数え上げで確かめる。
//   node analysis/examples/check.mjs
let bad = 0, n = 0
const eq = (name, got, want, tol = 0) => { n++; const ok = Math.abs(got - want) <= tol; if (!ok) bad++; console.log(ok ? '○' : '×', name, got, want) }
const C = (a, b) => { let r = 1; for (let i = 0; i < b; i++) r = r * (a - i) / (i + 1); return r }
const atLeast = (N, k, p) => { let s = 0; for (let i = k; i <= N; i++) s += C(N, i) * p ** i * (1 - p) ** (N - i); return s * 100 }

// おいちょかぶ：2と3を引いたあとの38枚
{ const d = []; for (let m = 1; m <= 10; m++) for (let i = 0; i < 4; i++) d.push(m); d.splice(d.indexOf(2), 1); d.splice(d.indexOf(3), 1)
  const v = d.map(x => (5 + x) % 10); eq('おいちょ 残り', d.length, 38); eq('よくなる', v.filter(x => x > 5).length, 14); eq('同じ', v.filter(x => x === 5).length, 4); eq('悪くなる', v.filter(x => x < 5).length, 20) }
// ダウト：4つずつ進む番
{ const L = []; for (let i = 0; i < 13; i++) L.push((i * 4) % 13 + 1); eq('ダウト 13回で全部', new Set(L).size, 13); console.log(L.join(' ')) }
// 花合わせ
eq('花合わせ 札', 20 + 10 + 5 + 5 + 2 + 1, 43); eq('花合わせ 差', 43 - 88 + 40, -5)
eq('51 いま', 11 + 10 + 7 + 3 + 10, 41); eq('51 次', 11 + 10 + 7 + 10 + 10, 48)
// ライアーズダイス
eq('15個に6個以上', atLeast(15, 6, 1 / 3), 38.2, 0.05); eq('15個に7個以上', atLeast(15, 7, 1 / 3), 20.3, 0.05)
// ルドー
eq('3回', (5 / 6) ** 3 * 100, 57.9, 0.05); eq('10回', (5 / 6) ** 10 * 100, 16.2, 0.05); eq('2つの敵', (1 - (5 / 6) ** 2) * 100, 30.6, 0.05)
// 六百間
eq('鉄砲の3枚', 50 + 50 + 10 + 300, 410)
// オワリ：本物のエンジンで打つ
await import('../../public/play/lib/search.js').catch(() => {}); await import('../../public/play/owari/engine.js').catch(e => console.log(e.message))
{ const E = globalThis.Owari; if (E) { const S = E.start(); for (let i = 0; i < 12; i++) S[i] = 0; S[5] = 4; S[0] = 3; [3, 4, 1, 2].forEach((v, i) => { S[6 + i] = v }); S[10] = 4; const T = E.apply(S, 5) ; eq('オワリ 取った数', (T || S)[12], 5) } else { bad++; console.log('× オワリのエンジンが読めない') } }
// チンチロリン：親の目4に、子が最後の1投
{ let sum = 0, w = 0, t = 0, h = 0; for (let a = 1; a < 7; a++) for (let b = 1; b < 7; b++) for (let c = 1; c < 7; c++) { const [x, y, z] = [a, b, c].sort(); let e = 0
  if (x === z) e = 3; else if (x === 4 && y === 5 && z === 6) e = 2; else if (x === 1 && y === 2 && z === 3) { e = -2; h++ } else { const m = x === y ? z : y === z ? x : 0; e = m > 4 ? 1 : m === 4 ? 0 : -1; if (m === 4) t++ }
  if (e > 0) w++; sum += e } eq('勝ち', w, 42); eq('引き分け', t, 15); eq('ヒフミ', h, 6); eq('平均', sum / 216, -0.49, 0.005) }
// シックスティシックス、セブンブリッジ
eq('66', 11 + 10 + 40 + 3 + 2, 66); eq('7ブリッジ', (6 + 7 + 9 + 9 + 4 + 10 + 2) * 2, 94); eq('チーのあと', 9 + 9 + 4 + 2, 24)
// スラカルタ：両方の道に乗る点
{ let k = 0; const inn = [1, 4], out = [2, 3]; for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) if ((inn.includes(r) && out.includes(c)) || (out.includes(r) && inn.includes(c))) k++; eq('8点', k, 8) }
// 石取り（最後を取ったら負け）：わたす形はどれも、番の人の負け
{ const memo = {}; const win = h => { h = h.filter(x => x).sort(); const k = h.join(); if (k === '') return true; if (k in memo) return memo[k]; let r = false; h.forEach((x, i) => { for (let t = 1; t <= x && !r; t++) { const g = h.slice(); g[i] -= t; if (!win(g)) r = true } }); return memo[k] = r }
  for (const h of [[1, 3, 5, 7], [1, 4, 5], [1, 1, 1]]) eq('わたして勝ち ' + h, +win(h), 0); eq('1・1はだめ', +win([1, 1]), 1) }
eq('マークルック 舟', 16 - 3, 13); eq('コーン2つ', 22 - 4, 18)
{ const s = 26 + 14 + 10 + 6 + 6 + 10; eq('チャンギ', s, 72); eq('楚', s - 9, 63); eq('漢', s + 1.5 - 10, 63.5); eq('漢 車', s + 1.5 - 13, 60.5) }
eq('バグチャル', 25 - 4 - 20, 1); eq('ピノクル 札の点', 8 * (11 + 10 + 4 + 3 + 2) + 10, 250); eq('カシノ', 3 + 1 + 2 + 1 + 4, 11)
{ let s = 0, k = 0; for (let a = 0; a < 7; a++) for (let b = a; b < 7; b++) { s += a + b; k++ } eq('ドミノ 枚数', k, 28); eq('目の合計', s, 168) }
eq('ゴニンカン', 3 - 2 + 2 + 6, 9); eq('50枚', 52 - 3 + 1, 50); eq('ドボン', 11 + 5 + 30, 46); eq('ドボン返し', 2 + 6 + 60, 68)
eq('ツーテンジャック', 30 + 15 - 30 - 10 - 15 + 10, 0); eq('ウル', 6 / 16 * 100, 37.5)
// クリベッジ
{ const pts = h => { let p = 0; for (let m = 1; m < 1 << h.length; m++) { const s = h.filter((_, i) => m >> i & 1); if (s.reduce((a, x) => a + Math.min(x, 10), 0) === 15) p += 2; if (s.length === 2 && s[0] === s[1]) p += 2 }
  for (let L = 5; L > 2; L--) { let q = 0; for (let m = 1; m < 1 << h.length; m++) { const s = h.filter((_, i) => m >> i & 1).sort((a, b) => a - b); if (s.length === L && s.every((x, i) => !i || x === s[i - 1] + 1)) q += L } if (q) { p += q; break } } return p }
  eq('クリベッジ', pts([6, 7, 8, 8, 9]), 16); eq('4枚だけ', pts([7, 8, 8, 9]), 12) }
eq('パチーシ 3', 20 / 64 * 100, 31.2, 0.06); eq('パチーシ 2', 15 / 64 * 100, 23.4, 0.05); eq('パチーシ 1', 6 / 64 * 100, 9.4, 0.05)
eq('クレイジー', 10 + 6 + 50, 66); eq('ジン 余り', 4 + 3 + 2 + 1, 10); eq('スペード', 72 + 70, 142); eq('チャトランガ', 2.8 + 1 + 0.6, 4.4, 1e-9)
eq('ミニブリッジ', 4 * 30 + 300, 420); eq('ふつう', 4 * 30 + 50, 170); eq('9回', 3 * 30 + 50, 140); eq('囲碁', 81 - 44 + 7, 44); eq('囲碁 45', 81 - 45 + 7, 43)
// チェス：学者のメイト。本物のエンジンで、名前どおりの手を順に指す
{ await import('../../public/play/lib/search.js').catch(() => {}); await import('../../public/play/chess/engine.js'); const E = globalThis.Chess
  const sq = a => (8 - +a[1]) * 8 + 'abcdefgh'.indexOf(a[0]); let S = E.start({})
  const go = (S, f, t) => { const m = E.legal(S).find(m => { const x = E.steps(m); return x[0] === sq(f) && x[x.length - 1] === sq(t) }); if (m === undefined) throw new Error(f + t); return E.apply(S, m) }
  const play = L => { let S = E.start({}); for (const x of L) S = go(S, x.slice(0, 2), x.slice(2)); return S }
  S = play(['e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g8f6', 'h5f7']); eq('チェス 詰み（指せる手）', E.legal(S).length, 0); eq('王手', +!!(E.inCheck ? E.inCheck(S, 1) : 1), 1)
  play(['e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g7g6']) }
console.log(`${n}個中、×は${bad}個`); process.exit(bad ? 1 : 0)
