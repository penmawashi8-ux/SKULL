/* 海戦ゲームの計算。engine.js の数えかたと同じ式で、撃つ順を速く調べる */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <stdint.h>
#include <time.h>
typedef uint64_t u64; static u64 rs = 88172645463325252ULL;
static inline u64 rnd(void) { rs ^= rs << 13; rs ^= rs >> 7; rs ^= rs << 17; return rs * 2685821657736338717ULL; }
static inline int rn(int n) { return (int)((rnd() >> 32) * (u64)n >> 32); }
static int N, NF, FL[8], APART;                     /* 盤・船の数・長さ・となり合わせ禁止 */
typedef struct { int8_t c[5]; } Put; static Put PT[6][200]; static int NP[6]; static int8_t AR[100][5];
static void setn(int n) { static const int A[] = { 4, 3, 3, 2 }, B[] = { 5, 4, 3, 3, 2 }; N = n; NF = n == 8 ? 4 : 5; memcpy(FL, n == 8 ? A : B, NF * 4);
  for (int l = 2; l < 6; l++) { NP[l] = 0; for (int v = 0; v < 2; v++) for (int s = 0; s < n * n; s++) if ((v ? s / n : s % n) + l <= n) { for (int i = 0; i < l; i++) PT[l][NP[l]].c[i] = s + i * (v ? n : 1); NP[l]++; } }
  for (int s = 0; s < n * n; s++) { int k = 0; if (s >= n) AR[s][k++] = s - n; if (s % n < n - 1) AR[s][k++] = s + 1; if (s < n * n - n) AR[s][k++] = s + n; if (s % n) AR[s][k++] = s - 1; AR[s][k] = -1; } }
typedef struct { int8_t own[100], view[100], alive[8]; Put p[8]; } Side;
/* 船の置きかた how: 0くじ（全部の並びを同じ割合で） 1ふちにくっつける 2まん中寄り 3船どうしを離す（撃つ人は知らない） */
static int edge(const Put *q, int l) { int k = 0; for (int i = 0; i < l; i++) { int r = q->c[i] / N, c = q->c[i] % N; k += !r || !c || r == N - 1 || c == N - 1; } return k == l; }
static void deploy(Side *S, int how) {
  int ap = APART || how == 3;
  for (;;) { memset(S, 0, sizeof *S); memset(S->own, -1, 100); int ok = 1; for (int f = 0; f < NF && ok; f++) { int l = FL[f]; const Put *q; if (how == 0 || how == 3) q = &PT[l][rn(NP[l])]; else do q = &PT[l][rn(NP[l])]; while (how == 1 ? !edge(q, l) : ({ int b = 0; for (int i = 0; i < l; i++) { int r = q->c[i] / N, c = q->c[i] % N; b |= r < 2 || c < 2 || r > N - 3 || c > N - 3; } b; }));
      for (int i = 0; i < l && ok; i++) { if (S->own[q->c[i]] >= 0) ok = 0; if (ap) for (int8_t *t = AR[q->c[i]]; *t >= 0; t++) if (S->own[*t] >= 0) ok = 0; } if (ok) { for (int i = 0; i < l; i++) S->own[q->c[i]] = f; S->p[f] = *q; S->alive[f] = l; } } if (ok) return; } }
static int fire(Side *S, int s) { int f = S->own[s]; if (f < 0) { S->view[s] = 1; return 0; } S->view[s] = 2; if (!--S->alive[f]) { for (int i = 0; i < FL[f]; i++) S->view[S->p[f].c[i]] = 3; return 2; } return 1; }
static double H[100];
static void heat(const Side *S) {
  int8_t bad[100]; int hits = 0, n2 = N * N; for (int i = 0; i < n2; i++) H[i] = 0, bad[i] = S->view[i] == 1 || S->view[i] == 3, hits += S->view[i] == 2; if (APART) for (int i = 0; i < n2; i++) if (S->view[i] == 3) for (int8_t *t = AR[i]; *t >= 0; t++) bad[*t] = 1;
  static const double W[] = { 1, 1, 20, 400, 8000 }; for (int f = 0; f < NF; f++) if (S->alive[f]) { int l = FL[f]; for (int k = 0; k < NP[l]; k++) { const int8_t *c = PT[l][k].c; int t = 0, b = 0; for (int i = 0; i < l; i++) b |= bad[c[i]], t += S->view[c[i]] == 2; if (b || (hits && !t) || t == l) continue; double w = W[t]; for (int i = 0; i < l; i++) if (!S->view[c[i]]) H[c[i]] += w; } }
}
static int most(const Side *S) { int b = -1, k = 0; double bv = -1; for (int i = 0; i < N * N; i++) if (!S->view[i]) { if (H[i] > bv + 1e-9) bv = H[i], b = i, k = 1; else if (H[i] > bv - 1e-9 && rn(++k) == 0) b = i; } return b; }
/* 撃ちかた 0くじだけ 1くじ+当たったらとなり 2一つおき+となり+のばす 3数える 4数える（くじ引きの見本を並べて数える） */
static int LV4 = 300;
static int aim(const Side *S, int lv) {
  int n2 = N * N, C[400], c = 0; if (lv == 3) { heat(S); return most(S); }
  if (lv == 4) { /* いま見えていることと合う並びを、くじで作って重ねる */
    int8_t bad[100]; int hits = 0; for (int i = 0; i < n2; i++) bad[i] = S->view[i] == 1 || S->view[i] == 3, hits += S->view[i] == 2, H[i] = 0; if (APART) for (int i = 0; i < n2; i++) if (S->view[i] == 3) for (int8_t *t = AR[i]; *t >= 0; t++) bad[*t] = 1;
    static int ok[8][200]; int nk[8]; for (int f = 0; f < NF; f++) { nk[f] = 0; if (!S->alive[f]) continue; int l = FL[f]; for (int k = 0; k < NP[l]; k++) { int b = 0, t = 0; for (int i = 0; i < l; i++) b |= bad[PT[l][k].c[i]], t += S->view[PT[l][k].c[i]] == 2; if (!b && t < l) ok[f][nk[f]++] = k; } }
    int got = 0; for (int tr = 0; tr < 60000 && got < LV4; tr++) { int8_t u[100] = { 0 }; int h = 0, good = 1; for (int f = 0; f < NF && good; f++) if (S->alive[f]) { const int8_t *q = PT[FL[f]][ok[f][rn(nk[f])]].c; for (int i = 0; i < FL[f]; i++) { if (u[q[i]]) good = 0; if (APART) for (int8_t *t = AR[q[i]]; *t >= 0; t++) if (u[*t] && u[*t] != f + 1) good = 0; u[q[i]] = f + 1; h += S->view[q[i]] == 2; } } if (!good || h < hits) continue; got++; for (int i = 0; i < n2; i++) if (u[i] && !S->view[i]) H[i]++; }
    if (got < 20) heat(S); return most(S); }
  if (lv) for (int i = 0; i < n2; i++) if (S->view[i] == 2) for (int8_t *t = AR[i]; *t >= 0; t++) if (!S->view[*t]) C[c++] = *t;
  if (c && lv == 2) { int D[400], d = 0; for (int i = 0; i < c; i++) { int t = C[i], g = 0; for (int8_t *x = AR[t]; *x >= 0; x++) { int o = 2 * *x - t; if (S->view[*x] == 2 && o >= 0 && o < n2 && S->view[o] == 2) for (int8_t *y = AR[*x]; *y >= 0; y++) g |= *y == o; } if (g) D[d++] = t; } if (d) return D[rn(d)]; }
  if (c) return C[rn(c)]; for (int i = 0; i < n2; i++) if (!S->view[i] && (lv < 2 || !((i + i / N) & 1))) C[c++] = i; if (!c) for (int i = 0; i < n2; i++) if (!S->view[i]) C[c++] = i; return C[rn(c)];
}
