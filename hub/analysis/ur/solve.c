// ウルのゲーム（20マス・駒7つずつ・4本のさいころ）を全部解く。値＝動かす側が勝つ確率。
//   gcc -O3 -march=native -fopenmp solve.c -o /tmp/ur -lm && /tmp/ur 局面.txt > solve.json   （局面.txt：CPUの評価を合わせるための、局面と手の値）
// 局面：上がった数(a,b)ごとに、自分だけのマス6つ(2^6)×相手だけのマス6つ(2^6)×いっしょに通るマス8つ(3^8)。上がった数は減らないので、多いほうから順に決まる。
#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
#include <math.h>
#define SH 6561
#define SZ (4096u * SH)
static float *V[8][8]; static int p3[9]; static uint8_t dg[SH][8]; static uint8_t c1[SH], c2[SH]; static uint16_t sw[SH]; static uint32_t *L[8][8]; static uint32_t nL[8][8];
static const double PR[5] = {1/16., 4/16., 6/16., 4/16., 1/16.};
/* 自分の道 1..14：1〜4 と 13,14 が自分だけ（bit 0..3, 4, 5）、5〜12 がいっしょ。花のマスは 4,8,14 */
static inline int hasme(int m, int s, int q) { return q < 5 ? m >> (q - 1) & 1 : q > 12 ? m >> (q - 9) & 1 : dg[s][q - 5] == 1; }
static inline float val(int a, int b, int m, int o, int s) { return V[a][b][((uint32_t)m << 6 | o) * SH + s]; }
int moves(int a, int m, int s, int r, int *f) { int n = 0, on = __builtin_popcount(m) + c1[s]; for (int q = (a + on < 7 ? 0 : 1); q <= 14; q++) { if (q && !hasme(m, s, q)) continue; int t = q + r; if (t > 15) continue; if (t < 15) { if (hasme(m, s, t)) continue; if (t == 8 && dg[s][3] == 2) continue; } f[n++] = q; } return n; }
/* q から r 進めたあとの、いま動かした側の勝つ確率 */
float after(int a, int b, int m, int o, int s, int q, int r) {
  int t = q + r; if (q) { if (q < 5) m &= ~(1 << (q - 1)); else if (q > 12) m &= ~(1 << (q - 9)); else s -= p3[q - 5]; }
  if (t == 15) { if (a == 6) return 1; return 1 - val(b, a + 1, o, m, sw[s]); }
  if (t < 5) m |= 1 << (t - 1); else if (t > 12) m |= 1 << (t - 9); else s += p3[t - 5] - dg[s][t - 5] * p3[t - 5];
  if (t == 4 || t == 8 || t == 14) return val(a, b, m, o, s); return 1 - val(b, a, o, m, sw[s]);
}
static double best(int a, int b, int m, int o, int s) { double v = PR[0] * (1 - val(b, a, o, m, sw[s])); int f[9]; for (int r = 1; r < 5; r++) { int n = moves(a, m, s, r, f); double x = 0; if (!n) x = 1 - val(b, a, o, m, sw[s]); for (int i = 0; i < n; i++) { double y = after(a, b, m, o, s, f[i], r); if (y > x) x = y; } v += PR[r] * x; } return v; }
/* ── 解けた表を使った対局と集計 ── */
typedef struct { uint64_t x; } Rn; static inline uint32_t rn(Rn *r) { r->x ^= r->x << 13; r->x ^= r->x >> 7; r->x ^= r->x << 17; return r->x >> 32; }
static inline int roll(Rn *r) { return __builtin_popcount(rn(r) >> 7 & 15); }
static inline int flower(int t) { return t == 4 || t == 8 || t == 14; }
static inline int hit(int s, int t) { return t > 4 && t < 13 && dg[s][t - 5] == 2; }
/* 方針：0 完全な手、1 でたらめ、2 いちばん前の駒、3 いちばん後ろの駒、4 花→取る→前、5 取る→花→前、6 花→取る→上がる→出す→後ろ */
int pick(int pol, int a, int b, int m, int o, int s, int r, int n, int *f, Rn *g) {
  if (pol == 0) { int k = 0; float v = -1; for (int i = 0; i < n; i++) { float y = after(a, b, m, o, s, f[i], r); if (y > v) v = y, k = i; } return f[k]; }
  if (pol == 1) return f[rn(g) % n]; if (pol == 2) return f[n - 1]; if (pol == 3) return f[0];
  int k = f[0], w = -999; for (int i = 0; i < n; i++) { int t = f[i] + r, v; if (pol == 6) v = 200 * flower(t) + 100 * hit(s, t) + 50 * (t == 15) + 40 * (f[i] == 0) - f[i]; else v = (pol == 4 ? 200 : 100) * flower(t) + (pol == 4 ? 100 : 200) * hit(s, t) + f[i]; if (v > w) w = v, k = f[i]; } return k;
}
static uint64_t K[24]; static uint64_t rollsum;
int game(int p0, int p1, Rn *g, int stat, FILE *dump) {                   /* 先手が勝てば 1 */
  int a[2] = {0, 0}, m[2] = {0, 0}, s = 0, t = 0; int pol[2] = {p0, p1};     /* s は動かす側から見た形 */
  for (int n = 0;; n++) {
    int r = roll(g), f[9], c = r ? moves(a[t], m[t], s, r, f) : 0; if (stat) rollsum++;
    if (!c) { s = sw[s]; t ^= 1; continue; }
    if (stat && c > 1) {                                                      /* 完全な手が何を選んだか */
      int q = pick(0, a[t], a[t ^ 1], m[t], m[t ^ 1], s, r, c, f, g), u = q + r, fl = 0, hi = 0, in = 0, mid = 0, off = 0; for (int i = 0; i < c; i++) { int v = f[i] + r; fl |= flower(v); hi |= hit(s, v); in |= f[i] == 0; mid |= f[i] == 8; off |= v == 15; }
      K[0]++; if (fl) { K[1]++; K[2] += flower(u); } if (hi && !fl) { K[3]++; K[4] += hit(s, u); } if (hi && fl) { K[5]++; K[6] += flower(u); K[7] += hit(s, u); } if (in && !fl && !hi) { K[8]++; K[9] += q == 0; } if (mid && !fl && !hi) { K[10]++; K[11] += q == 8; } if (off && !fl && !hi) { K[12]++; K[13] += u == 15; }
    }
    if (dump && c > 1 && rn(g) % 40 == 0) { fprintf(dump, "%d %d %d %d %d %d", a[t], a[t ^ 1], m[t], m[t ^ 1], s, r); for (int i = 0; i < c; i++) fprintf(dump, " %d:%.5f", f[i], after(a[t], a[t ^ 1], m[t], m[t ^ 1], s, f[i], r)); fprintf(dump, "\n"); }
    int q = pick(pol[t], a[t], a[t ^ 1], m[t], m[t ^ 1], s, r, c, f, g), u = q + r;
    if (q) { if (q < 5) m[t] &= ~(1 << (q - 1)); else if (q > 12) m[t] &= ~(1 << (q - 9)); else s -= p3[q - 5]; }
    if (u == 15) { if (++a[t] == 7) return t == 0; } else if (u < 5) m[t] |= 1 << (u - 1); else if (u > 12) m[t] |= 1 << (u - 9); else s += p3[u - 5] * (1 - dg[s][u - 5]);
    if (!flower(u)) { s = sw[s]; t ^= 1; }
  }
}
int main(int argc, char **argv) {
  p3[0] = 1; for (int i = 0; i < 8; i++) p3[i + 1] = p3[i] * 3;
  for (int s = 0; s < SH; s++) { int w = 0; for (int i = 0, x = s; i < 8; i++, x /= 3) { int d = x % 3; dg[s][i] = d; c1[s] += d == 1; c2[s] += d == 2; w += (d ? 3 - d : 0) * p3[i]; } sw[s] = w; }
  uint64_t tot = 0; int maxsw = 0; double maxerr = 0;
  for (int a = 0; a < 7; a++) for (int b = 0; b < 7; b++) { V[a][b] = malloc(SZ * sizeof(float)); L[a][b] = malloc(4); uint32_t cap = 1 << 16, n = 0; L[a][b] = realloc(L[a][b], cap * 4); for (int m = 0; m < 64; m++) for (int o = 0; o < 64; o++) { int pm = __builtin_popcount(m) + a, po = __builtin_popcount(o) + b; if (pm > 7 || po > 7) continue; for (int s = 0; s < SH; s++) if (pm + c1[s] <= 7 && po + c2[s] <= 7) { if (n == cap) { cap *= 2; L[a][b] = realloc(L[a][b], cap * 4); } uint32_t i = (m << 6 | o) * SH + s; L[a][b][n++] = i; V[a][b][i] = .5; } } nL[a][b] = n; tot += n; }
  fprintf(stderr, "states %llu\n", (unsigned long long)tot);
  for (int sum = 12; sum >= 0; sum--) for (int a = 0; a < 7; a++) { int b = sum - a; if (b < a || b > 6) continue; int k; double d = 1;
    for (k = 0; d > 1e-7 && k < 600; k++) { d = 0; for (int side = 0; side < (a == b ? 1 : 2); side++) { int x = side ? b : a, y = side ? a : b; uint32_t n = nL[x][y];
      #pragma omp parallel for schedule(dynamic, 4096) reduction(max:d)
      for (uint32_t j = 0; j < n; j++) { uint32_t jj = n - 1 - j, i = L[x][y][jj]; int s = i % SH, mo = i / SH; double v = best(x, y, mo >> 6, mo & 63, s), e = fabs(v - V[x][y][i]); if (e > d) d = e; V[x][y][i] = v; } } }
    if (k > maxsw) maxsw = k; if (d > maxerr) maxerr = d; fprintf(stderr, "%d-%d %d %.1e\n", a, b, k, d); }
  /* 検算：全部の局面で「値＝次の手から計算した値」になっているか */
  double res = 0; for (int a = 0; a < 7; a++) for (int b = 0; b < 7; b++) { uint32_t n = nL[a][b];
    #pragma omp parallel for reduction(max:res)
    for (uint32_t j = 0; j < n; j++) { uint32_t i = L[a][b][j]; int mo = i / SH; double e = fabs(best(a, b, mo >> 6, mo & 63, i % SH) - V[a][b][i]); if (e > res) res = e; } }
  printf("{\"局面\": %llu, \"先手\": %.6f, \"ずれ\": %.2e, \"くり返し\": %d,\n", (unsigned long long)tot, 100 * V[0][0][0], res, maxsw);
  /* 方針どうしの対局（先手・後手を半分ずつ） */
  const int G = 400000; printf(" \"対局数\": %d, \"完全な手に対する勝率\": [", G); for (int p = 0; p < 7; p++) { uint64_t w = 0;
    #pragma omp parallel for reduction(+:w) schedule(static)
    for (int c = 0; c < 64; c++) { Rn g = {88172645463325252ull ^ (uint64_t)(c + 1) * 0x9E3779B97F4A7C15ull ^ p * 977}; for (int i = 0; i < 10; i++) rn(&g); for (int i = 0; i < G / 64; i++) w += i & 1 ? game(p, 0, &g, 0, 0) : !game(0, p, &g, 0, 0); }
    printf("%s%.3f", p ? ", " : "", 100. * w / (G / 64 * 64)); }
  Rn g = {1234567891011ull}; int M = 100000, w = 0; for (int i = 0; i < M; i++) w += game(0, 0, &g, 1, 0);
  printf("],\n \"完全どうし\": {\"局\": %d, \"先手勝ち\": %d, \"ふった回数\": %.2f, \"数\": [", M, w, (double)rollsum / M); for (int i = 0; i < 14; i++) printf("%s%llu", i ? ", " : "", (unsigned long long)K[i]);
  printf("]},\n \"最初の目\": ["); for (int r = 0; r < 5; r++) printf("%s%.3f", r ? ", " : "", 100 * (r ? after(0, 0, 0, 0, 0, 0, r) : 1 - val(0, 0, 0, 0, 0))); printf("]}\n");
  if (argc > 1) { FILE *d = fopen(argv[1], "w"); for (int i = 0; i < 40000; i++) game(i % 7 ? 0 : 1, i % 3 ? 0 : 6, &g, 0, d); fclose(d); } return 0;
}
