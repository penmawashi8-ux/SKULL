/* バックギャモンのルールと、自己対局で覚えるネット。
   a[p][i]: p の駒の数。i=1〜24 は「あと何目で盤の外か」、25 はバー、0 は上がった駒。相手から見た同じ場所は 25-i */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <stdint.h>
#include <time.h>
typedef uint64_t u64; static u64 rs = 88172645463325252ULL;
static inline u64 rnd(void) { rs ^= rs << 13; rs ^= rs >> 7; rs ^= rs << 17; return rs * 2685821657736338717ULL; }
static inline int rn(int n) { return (int)((rnd() >> 32) * (u64)n >> 32); }
static inline float rf(void) { return (rnd() >> 40) / 16777216.0f; }
typedef struct { int8_t a[2][26]; } Pos;          /* a[0] が次に振る人 */
static const Pos START0 = { { { 0 }, { 0 } } }; static Pos START;
static void init(void) { START = START0; for (int p = 0; p < 2; p++) START.a[p][24] = 2, START.a[p][13] = 5, START.a[p][8] = 3, START.a[p][6] = 5; }
static inline Pos flip(const Pos *p) { Pos q; memcpy(q.a[0], p->a[1], 26); memcpy(q.a[1], p->a[0], 26); return q; }
static int pip(const int8_t *a) { int s = 0; for (int i = 1; i < 26; i++) s += i * a[i]; return s; }
/* 1つ動かす。できなければ0 */
static inline int step(Pos *p, int f, int d) {
  int8_t *m = p->a[0], *o = p->a[1]; if (!m[f] || (m[25] && f != 25)) return 0; int t = f - d;
  if (t <= 0) { for (int i = 7; i < 26; i++) if (m[i]) return 0; if (t < 0) for (int i = f + 1; i < 7; i++) if (m[i]) return 0; m[f]--; m[0]++; return 1; }
  if (o[25 - t] > 1) return 0; if (o[25 - t] == 1) o[25 - t] = 0, o[25]++; m[f]--; m[t]++; return 1;
}
typedef struct { Pos p[4000]; int8_t mv[4000][4][2]; int8_t used[4000]; int n, best; } List;
static void rec(List *L, Pos p, const int *d, int k, int n, int top, int8_t (*mv)[2]) {
  int any = 0; if (k < n) for (int f = top; f > 0; f--) { Pos q = p; if (step(&q, f, d[k])) { any = 1; mv[k][0] = f; mv[k][1] = d[k]; rec(L, q, d, k + 1, n, d[0] == d[1] ? f : 25, mv); } }
  if (any || k < L->best) return; if (k > L->best) L->best = k, L->n = 0;
  for (int i = 0; i < L->n; i++) if (!memcmp(&L->p[i], &p, sizeof p)) return; if (L->n < 4000) { memcpy(L->mv[L->n], mv, 8); L->used[L->n] = k; L->p[L->n++] = p; }
}
/* 出目 a,b の動かしかた全部（動かしたあとの形）。使える目はできるだけ多く、1つしか使えないなら大きいほう */
static void gen(List *L, const Pos *p, int a, int b) {
  int8_t mv[4][2] = { { 0 } }; L->n = 0; L->best = 0;
  if (a == b) { int d[4] = { a, a, a, a }; rec(L, *p, d, 0, 4, 25, mv); return; }
  int d[2] = { a > b ? a : b, a > b ? b : a }, e[2] = { d[1], d[0] }; rec(L, *p, d, 0, 2, 25, mv); int n1 = L->n, b1 = L->best; rec(L, *p, e, 0, 2, 25, mv);
  if (b1 == 1 && L->best == 1) L->n = n1;
}
/* 終わり: 0まだ 1ふつう 2ギャモン 3バックギャモン（a[p] が上がったとき） */
static int done(const Pos *p, int w) { if (p->a[w][0] < 15) return 0; const int8_t *l = p->a[!w]; if (l[0]) return 1; for (int i = 19; i < 26; i++) if (l[i]) return 3; return 2; }
/* ── ネット ── 入力は次に振る人から見た形。出力 勝ち・ギャモン勝ち・ギャモン負け */
#define NI 200
#define NHM 80
static int NH = 40; static float W1[NHM][NI + 1], W2[3][NHM + 1];
static int feat(const Pos *p, int *ix, float *v) {
  int n = 0; for (int s = 0; s < 2; s++) { const int8_t *a = p->a[s]; int o = s * 100; for (int i = 1; i < 25; i++) { int c = a[i], b = o + (i - 1) * 4; if (c) { if (c == 1) ix[n] = b, v[n++] = 1; else { ix[n] = b + 1; v[n++] = 1; if (c > 2) ix[n] = b + 2, v[n++] = 1; if (c > 3) ix[n] = b + 3, v[n++] = (c - 3) / 2.0f; } } }
    if (a[25]) ix[n] = o + 96, v[n++] = a[25] / 2.0f; if (a[0]) ix[n] = o + 97, v[n++] = a[0] / 15.0f; ix[n] = o + 98; v[n++] = pip(a) / 167.0f; if (a[0] == 0) ix[n] = o + 99, v[n++] = 1; }
  return n;
}
static inline float sg(float x) { return 1 / (1 + expf(-x)); }
static void net(const int *ix, const float *v, int n, float *h, float *o) {
  for (int j = 0; j < NH; j++) { float s = W1[j][NI]; for (int k = 0; k < n; k++) s += W1[j][ix[k]] * v[k]; h[j] = sg(s); }
  for (int i = 0; i < 3; i++) { float s = W2[i][NH]; for (int j = 0; j < NH; j++) s += W2[i][j] * h[j]; o[i] = sg(s); }
}
static void eval(const Pos *p, float *o) { int ix[64]; float v[64], h[NHM]; int n = feat(p, ix, v); net(ix, v, n, h, o); }
static inline float eq(const float *o) { return 2 * o[0] - 1 + o[1] - o[2]; }          /* 点の見込み（ギャモン2点） */
/* 負けそうでまだ1つも上がれていないとき、相手の陣地に残した駒を急がせる（3点負けをさける）。engine.js と同じ */
static float left(const Pos *q) { const int8_t *m = q->a[0], *o = q->a[1]; if (m[0] || o[25] || pip(o) > 60) return 0; int s = 0; for (int i = 19; i < 26; i++) s += (i - 18) * m[i]; return s * .03f; }
/* 動かしたあとの形 q（a[0] が動かした人）の、動かした人にとっての見込み */
static float after(const Pos *q) { int d = done(q, 0); if (d) return d; Pos r = flip(q); float o[3]; eval(&r, o); return -eq(o) - left(q); }
static int choose(const List *L) { int b = 0; float bv = -9; for (int i = 0; i < L->n; i++) { float v = after(&L->p[i]); if (v > bv) bv = v, b = i; } return b; }
static float ply2(const Pos *q) {            /* 相手の21通りの出目と、いちばん良い返しまで読む */
  int d = done(q, 0); if (d) return d; static __thread List L; Pos r = flip(q); float s = 0; for (int a = 1; a < 7; a++) for (int b = 1; b <= a; b++) { gen(&L, &r, a, b); float bv = -9; for (int i = 0; i < L.n; i++) { float v = after(&L.p[i]); if (v > bv) bv = v; } s += (a == b ? 1 : 2) * bv; } return -s / 36;
}
static int choose2(const List *L, int top) { static __thread float v[4000]; int b = 0; float bv = -9; if (L->n == 1) return 0; for (int i = 0; i < L->n; i++) v[i] = after(&L->p[i]);
  for (int k = 0; k < top && k < L->n; k++) { int m = -1; for (int i = 0; i < L->n; i++) if (v[i] > -90 && (m < 0 || v[i] > v[m])) m = i; if (m < 0) break; v[m] = -99; float x = ply2(&L->p[m]); if (x > bv) bv = x, b = m; } return b; }
static int save(const char *f) { FILE *h = fopen(f, "wb"); fwrite(&NH, 4, 1, h); fwrite(W1, sizeof W1, 1, h); fwrite(W2, sizeof W2, 1, h); fclose(h); return 1; }
static int load(const char *f) { FILE *h = fopen(f, "rb"); if (!h) return 0; int k = fread(&NH, 4, 1, h) + fread(W1, sizeof W1, 1, h) + fread(W2, sizeof W2, 1, h); fclose(h); return k == 3; }
static void first(int *a, int *b) { do { *a = 1 + rn(6); *b = 1 + rn(6); } while (*a == *b); }
