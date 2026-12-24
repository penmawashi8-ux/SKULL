// バーチャル競馬。レースと馬券の元: gamekeiba リポジトリ backend/horse_engine.py, betting.py, game_engine.py
#pragma once
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <cmath>
#include <vector>
#include <string>
#include <random>
#include <algorithm>
using namespace std;
const int H = 8; const double LEN = 6000, DT = 0.05, VMIN = 185, VMAX = 210;
static thread_local mt19937_64 rng(1);
inline double U() { return (rng() >> 11) * 0x1p-53; }
// 正規分布（極座標法）
inline double N01() { static thread_local bool has = false; static thread_local double z; if (has) { has = false; return z; } double u, v, s; do { u = 2 * U() - 1; v = 2 * U() - 1; s = u * u + v * v; } while (s >= 1 || s == 0); double m = sqrt(-2 * log(s) / s); z = v * m; has = true; return u * m; }
struct Horse { int st, sty; };  // 強さ1〜5、脚質 0=逃げ 1=先行 2=差し 3=追い込み
struct Race { Horse h[H]; int ord[H]; int win[H], show[H]; double wo[H]; bool dead; };
inline double styleMult(int s, double x) {
  double p = min(1.0, x / LEN);
  if (s == 0) return p < .25 ? 1.23 : p < .6 ? 1.23 - (p - .25) / .35 * .35 : .88 - (p - .6) / .4 * .13;
  if (s == 1) return p < .5 ? 1.04 : 1.04 - (p - .5) / .5 * .24;
  if (s == 2) return p < .5 ? .82 : .82 + (p - .5) / .5 * .72;
  return p < .45 ? .83 : .83 + (p - .45) / .55 * 1.02;
}
inline void entry(Race& r) { static const int c[5] = {1, 4, 9, 12, 13}; for (Horse& h : r.h) { double u = U() * 13; int s = 0; while (u >= c[s]) s++; h.st = s + 1; h.sty = int(U() * 4); } }
// old=true は直す前（同じ瞬間にゴールしたら馬番の小さいほうが先）。今は、その瞬間に前へ出ているほうが先
inline void run(Race& r, bool old = false) {
  static const double SM[6] = {0, .88, .94, 1, 1.06, 1.12}; double x[H] = {}, b[H]; bool fin[H] = {}; int n = 0; r.dead = false;
  for (int i = 0; i < H; i++) b[i] = (VMIN + (VMAX - VMIN) * U()) * SM[r.h[i].st] * max(.7, min(1.3, 1 + .085 * N01()));
  while (n < H) { int s0 = n; for (int i = 0; i < H; i++) if (!fin[i]) { double v = b[i] * styleMult(r.h[i].sty, x[i]) + 3 * N01(); x[i] += max(VMIN * .55, min(VMAX * 1.5, v)) * DT; if (x[i] >= LEN) { fin[i] = true; r.ord[n++] = i; } }
    if (n - s0 > 1) { if (s0 == 0) r.dead = true; if (!old) stable_sort(r.ord + s0, r.ord + n, [&](int a, int c) { return x[a] > x[c]; }); } }
}
inline double rnd1(double v) { return nearbyint(v * 10) / 10; }
// CPU（単勝400件・複勝800件と、全馬に1件ずつ）の購入
inline void bots(Race& r) {
  static const int W[5] = {1000, 2000, 5000, 10000, 20000}; double cw[H], cs[H], a = 0, b = 0;
  for (int i = 0; i < H; i++) { r.win[i] = 500; r.show[i] = 1000; cw[i] = a += pow(r.h[i].st, 3); cs[i] = b += pow(r.h[i].st, 1.5); }
  for (int k = 0; k < 400; k++) { double u = U() * a; int i = 0; while (i < H - 1 && u >= cw[i]) i++; r.win[i] += W[rng() % 5]; }
  for (int k = 0; k < 800; k++) { double u = U() * b; int i = 0; while (i < H - 1 && u >= cs[i]) i++; r.show[i] += 2 * W[rng() % 5]; }
  double t = 0; for (int w : r.win) t += w; for (int i = 0; i < H; i++) r.wo[i] = max(1.0, rnd1(t * .8 / r.win[i]));
}
// 複勝の確定オッズ
inline double showOdds(const Race& r, int i) { double t = 0, in = 0; for (int w : r.show) t += w; for (int k = 0; k < 3; k++) in += r.show[r.ord[k]]; return max(1.0, rnd1((r.show[i] + (t - in) / 3) * .8 / r.show[i])); }
// 払い戻し（100円買ったとき。10円未満は切り捨て）
inline double pay(double odds) { return floor(100 * odds / 10 + 1e-9) * 10; }
