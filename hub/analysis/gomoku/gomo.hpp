// 五目並べの盤と、四を続けて勝つ読み（VCF）。5つ以上並べたら勝ち（サイトと同じ）。
#pragma once
#include <unistd.h>
#include <cstdio>
#include <cstdlib>
#include <cstdint>
#include <cstring>
#include <vector>
#include <algorithm>
#include <random>
#include <unordered_map>
#include <chrono>
typedef uint64_t U; typedef uint32_t u32; typedef uint8_t u8;
#ifndef SZ
#define SZ 11
#endif
constexpr int S = SZ, NN = S * S;
static const int DR[4] = {0, 1, 1, 1}, DC[4] = {1, 0, 1, -1};
// 種類: 6=五 5=活四(次に五になる所が2つ以上) 4=四 3=活三 2=活二 1=眠三 0=なし
static u8 CAT[2][65536];
static int fives(const int *a, int *out = nullptr) {   // a[4] を含む五になる空きマスの数
  int n = 0; for (int e = 0; e < 9; e++) if (a[e] == 0) { int l = std::min(e, 4), r = std::max(e, 4); bool ok = true; for (int i = l; i <= r && ok; i++) if (i != e && a[i] != 1) ok = false; if (!ok) continue; int x = l - 1, y = r + 1; while (x >= 0 && a[x] == 1) x--; while (y < 9 && a[y] == 1) y++; if (y - x - 1 >= 5) { if (out) out[n] = e; n++; } } return n;
}
static int classify(int *a) {
  int x = 3, y = 5; while (x >= 0 && a[x] == 1) x--; while (y < 9 && a[y] == 1) y++; if (y - x - 1 >= 5) return 6;
  int f = fives(a); if (f >= 2) return 5; if (f == 1) return 4;
  bool half = false; for (int e = 0; e < 9; e++) if (!a[e]) { a[e] = 1; int g = fives(a); a[e] = 0; if (g >= 2) return 3; if (g) half = true; }
  for (int e = 0; e < 9; e++) if (!a[e]) for (int h = e + 1; h < 9; h++) if (!a[h]) { a[e] = a[h] = 1; int g = fives(a); a[e] = a[h] = 0; if (g >= 2) return 2; }
  return half ? 1 : 0;
}
static u32 WT[7] = {0, 1, 1u << 4, 1u << 8, 1u << 16, 1u << 20, 1u << 24};
constexpr u32 V5 = 1u << 24, VO4 = 1u << 20, V4 = 1u << 16, V3 = 1u << 8;
static U Z[2][NN][8]; static short NB[NN][4][8];   // NB: 方向ごとの、ずれ -4..-1,1..4 のマス（盤の外は -1）
static void init() {
  for (int c = 0; c < 65536; c++) for (int p = 0; p < 2; p++) { int a[9]; for (int i = 0; i < 8; i++) { int v = c >> (2 * i) & 3; a[i < 4 ? i : i + 1] = v == 0 ? 0 : v == p + 1 ? 1 : 2; } a[4] = 1; CAT[p][c] = classify(a); }
  std::mt19937_64 g(2026); static U z[2][NN]; for (auto &x : z) for (auto &y : x) y = g();
  for (int p = 0; p < 2; p++) for (int r = 0; r < S; r++) for (int c = 0; c < S; c++) for (int k = 0; k < 8; k++) { int a = r, b = c; if (k & 1) a = S - 1 - a; if (k & 2) b = S - 1 - b; if (k & 4) std::swap(a, b); Z[p][r * S + c][k] = z[p][a * S + b]; }
  for (int r = 0; r < S; r++) for (int c = 0; c < S; c++) for (int d = 0; d < 4; d++) for (int i = 0; i < 8; i++) { int o = i < 4 ? i - 4 : i - 3, a = r + DR[d] * o, b = c + DC[d] * o; NB[r * S + c][d][i] = a < 0 || b < 0 || a >= S || b >= S ? -1 : a * S + b; }
}
struct Pos {
  alignas(64) u32 v[2][NN]; u32 raw[2][NN]; uint16_t code[NN][4]; u8 b[NN]; U h[8]; int n;
  void clear() { n = 0; memset(b, 0, sizeof b); memset(h, 0, sizeof h); for (int i = 0; i < NN; i++) { raw[0][i] = raw[1][i] = 0; for (int d = 0; d < 4; d++) { int c = 0; for (int k = 0; k < 8; k++) if (NB[i][d][k] < 0) c |= 3 << (2 * k); code[i][d] = c; for (int p = 0; p < 2; p++) raw[p][i] += WT[CAT[p][c]]; } v[0][i] = raw[0][i]; v[1][i] = raw[1][i]; } }
  void upd(int m, int p, int s) { for (int d = 0; d < 4; d++) for (int k = 0; k < 8; k++) { int q = NB[m][d][k]; if (q < 0) continue; int o = code[q][d], c = o ^ ((p + 1) << (2 * (7 - k))); code[q][d] = c; for (int e = 0; e < 2; e++) { raw[e][q] += WT[CAT[e][c]] - WT[CAT[e][o]]; v[e][q] = b[q] ? 0 : raw[e][q]; } } for (int k = 0; k < 8; k++) h[k] ^= Z[p][m][k]; n += s; }
  void put(int m, int p) { b[m] = p + 1; v[0][m] = v[1][m] = 0; upd(m, p, 1); }
  void undo(int m, int p) { b[m] = 0; v[0][m] = raw[0][m]; v[1][m] = raw[1][m]; upd(m, p, -1); }
  u32 mx(int p) const { u32 r = 0; for (int i = 0; i < NN; i++) r = std::max(r, v[p][i]); return r; }
  int five(int p, int *o) const { int k = 0; for (int i = 0; i < NN; i++) if (v[p][i] >= V5) { if (k < 2) o[k] = i; k++; } return k; }
  U key() const { U r = h[0]; for (int k = 1; k < 8; k++) r = std::min(r, h[k]); return r; }
};
static int VL = 3000;
struct VCF {   // 四を続けるだけの勝ち。負けの見落としはあっても、勝ちの誤りはない
  static constexpr int B = 20; std::vector<U> bad = std::vector<U>(1 << B); int left; int line[128], len;
  bool go(Pos &P, int p, int dep) {
    if (--left < 0) return false; u32 m = P.mx(p); if (m >= V5) { for (int i = 0; i < NN; i++) if (P.v[p][i] >= V5) { line[dep] = i; len = dep + 1; return true; } }
    int f[2], k = P.five(1 - p, f); if (k > 1 || m < V4) return false; if (k == 1 && P.v[p][f[0]] < V4) return false;
    for (int i = 0; i < NN; i++) { u32 x = P.v[p][i]; if (x >= 2 * V4 && (k == 0 || i == f[0])) { line[dep] = i; len = dep + 1; return true; } }
    U key = P.h[0] ^ (p ? 0x9E3779B97F4A7C15ULL : 0); U &s = bad[key & ((1 << B) - 1)]; if (s == key) return false; if (dep > 100) return false;
    for (int i = 0; i < NN; i++) { u32 x = P.v[p][i]; if (x < V4 || (k == 1 && i != f[0])) continue; P.put(i, p); int e[2]; P.five(p, e); P.put(e[0], 1 - p); line[dep] = i; line[dep + 1] = e[0]; bool r = go(P, p, dep + 2); P.undo(e[0], 1 - p); P.undo(i, p); if (r) return true; if (left < 0) return false; }
    s = key; return false;
  }
  bool win(Pos &P, int p, int lim = VL) { if (P.mx(p) < V4) return false; left = lim; len = 0; return go(P, p, 0); }
  // 相手の石 w が1つふえても、同じ手順で勝てるか
  bool replay(Pos &P, int p, const int *ln, int L) { int i = 0; bool ok = false; int e[2]; for (;; i += 2) { int m = ln[i]; if (P.b[m]) break; if (P.v[p][m] >= V5) { ok = true; break; } int k = P.five(1 - p, e); if (k > 1 || (k == 1 && e[0] != m) || P.v[p][m] < V4) break; if (P.v[p][m] >= 2 * V4) { ok = true; break; } if (i + 2 >= L) break; P.put(m, p); int q = P.five(p, e); if (q != 1 || e[0] != ln[i + 1]) { P.undo(m, p); break; } P.put(e[0], 1 - p); } for (int j = i - 2; j >= 0; j -= 2) { P.undo(ln[j + 1], 1 - p); P.undo(ln[j], p); } return ok; }
};
