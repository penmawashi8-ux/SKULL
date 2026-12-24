/* かべで通せんぼを、小さい盤で完全に解く。マスとかべの番号は engine.js と同じ
 * ./solve 広さ A B [書き出す局面の数]   A=先手のかべ B=後手のかべ
 * かべが多い形から順に解く。1つの形の中は、コマの動きだけの後ろ向き解析（決まらないものは引き分け） */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#include <omp.h>
typedef uint64_t u64; typedef uint8_t u8;
#define MC 25
#define NW 10                                   /* 625ビット */
static int N, M, NC, NS, A, B; static int P3[17]; static int32_t *IX; static u8 *TC;
typedef struct { u64 w[2][NW], l[2][NW]; } Rec;     /* 番の人が勝ち・負け */
static Rec *R[17]; static int32_t *CF[17]; static long CN[17];
#define BIT(x, i) ((x)[(i) >> 6] >> ((i) & 63) & 1)
#define SET(x, i) ((x)[(i) >> 6] |= 1ULL << ((i) & 63))
static void unpack(int code, u8 *w) { for (int i = 0; i < NS; i++) { w[i] = code % 3; code /= 3; } }
static int fits(const u8 *W, int s, int v) { int x = s % M, r = s / M; if (W[s]) return 0; return v == 1 ? !((x && W[s - 1] == 1) || (x < M - 1 && W[s + 1] == 1)) : !((r && W[s - M] == 2) || (r < M - 1 && W[s + M] == 2)); }
static void mkopen(const u8 *W, u8 *o) { for (int c = 0; c < NC; c++) o[c] = (c >= N ? 1 : 0) | (c % N < N - 1 ? 2 : 0) | (c < NC - N ? 4 : 0) | (c % N ? 8 : 0);
  for (int s = 0; s < NS; s++) { int c = s / M * N + s % M; if (W[s] == 1) o[c] &= ~4, o[c + 1] &= ~4, o[c + N] &= ~1, o[c + N + 1] &= ~1; if (W[s] == 2) o[c] &= ~2, o[c + N] &= ~2, o[c + 1] &= ~8, o[c + N + 1] &= ~8; } }
static uint32_t reach(const u8 *o, int p) { const int st[4] = { -N, 1, N, -1 }; int q[MC], a = 0, b = 0; uint32_t s = 0; for (int x = 0; x < N; x++) { int c = p ? NC - N + x : x; s |= 1u << c; q[b++] = c; } while (a < b) { int c = q[a++]; for (int k = 0; k < 4; k++) if (o[c] >> k & 1 && !(s >> (c + st[k]) & 1)) s |= 1u << (c + st[k]), q[b++] = c + st[k]; } return s; }
static int steps(const u8 *o, int me, int op, int *L) { const int st[4] = { -N, 1, N, -1 }; int n = 0; for (int k = 0; k < 4; k++) if (o[me] >> k & 1) { int c = me + st[k]; if (c != op) { L[n++] = c; continue; } if (o[op] >> k & 1) L[n++] = op + st[k]; else for (int j = 1; j < 4; j += 2) { int q = (k + j) & 3; if (o[op] >> q & 1) L[n++] = op + st[q]; } } return n; }
#define ID(a, b) ((a) * NC + (b))
/* 形 code・先手の残り a の1つを解く。後手の残りは A+B-t-a */
static void solve(int t, int code, int a, Rec *out) {
  u8 W[16], o[MC]; unpack(code, W); mkopen(W, o); int b = A + B - t - a; uint32_t g0 = reach(o, 0), g1 = reach(o, 1); u64 win[2][NW] = { { 0 } }, notl[2][NW] = { { 0 } };
  for (int p = 0; p < 2; p++) if (p ? b : a) for (int s = 0; s < NS; s++) for (int v = 1; v < 3; v++) if (fits(W, s, v)) { int nc = code + v * P3[s], na = a - !p, lo = A - (t + 1) > 0 ? A - (t + 1) : 0; (void)lo; const Rec *r = &R[t + 1][(long)IX[nc] * (A + 1) + na]; for (int i = 0; i < NW; i++) win[p][i] |= r->l[1 - p][i], notl[p][i] |= ~r->w[1 - p][i]; }
  static __thread int8_t val[2][625]; static __thread u8 cnt[2][625]; static __thread uint16_t q[1300]; int qa = 0, qb = 0; memset(out, 0, sizeof *out);
  /* 値 1勝ち -1負け 0未定 9つかわない */
  for (int x = 0; x < NC; x++) for (int y = 0; y < NC; y++) { int i = ID(x, y); int bad = x == y || !(g0 >> x & 1) || !(g1 >> y & 1); int e0 = x < N, e1 = y >= NC - N; for (int p = 0; p < 2; p++) { cnt[p][i] = 0; if (bad || (e0 && e1)) { val[p][i] = 9; continue; } if (e0 || e1) { val[p][i] = (p ? e1 : e0) ? 9 : -1; if (val[p][i] == -1) q[qb++] = p * 625 + i; continue; } val[p][i] = 0; if (BIT(win[p], i)) { val[p][i] = 1; q[qb++] = p * 625 + i; continue; } int L[8]; cnt[p][i] = steps(o, p ? y : x, p ? x : y, L) + (BIT(notl[p], i) ? 100 : 0); } }
  /* 前の手を作るかわりに、変わらなくなるまで見なおす（形が小さいので速い） */
  static __thread uint16_t pr[2][625][8]; static __thread u8 pn[2][625]; memset(pn, 0, sizeof pn);
  for (int x = 0; x < NC; x++) for (int y = 0; y < NC; y++) for (int p = 0; p < 2; p++) { int i = ID(x, y); if (val[p][i]) continue; int L[8], n = steps(o, p ? y : x, p ? x : y, L); for (int k = 0; k < n; k++) { int j = p ? ID(x, L[k]) : ID(L[k], y); pr[1 - p][j][pn[1 - p][j]++] = i; } }
  while (qa < qb) { int e = q[qa++], p = e / 625, i = e % 625; for (int k = 0; k < pn[p][i]; k++) { int j = pr[p][i][k], u = 1 - p; if (val[u][j]) continue; if (val[p][i] == -1) val[u][j] = 1, q[qb++] = u * 625 + j; else if (--cnt[u][j] == 0) val[u][j] = -1, q[qb++] = u * 625 + j; } }
  for (int p = 0; p < 2; p++) for (int i = 0; i < NC * NC; i++) { if (val[p][i] == 1 || val[p][i] == 9) SET(out->w[p], i); if (val[p][i] == -1) SET(out->l[p], i); }
}
static int value(int t, int code, int a, int x, int y, int p) { const Rec *r = &R[t][(long)IX[code] * (A + 1) + a]; return BIT(r->w[p], ID(x, y)) ? 1 : BIT(r->l[p], ID(x, y)) ? -1 : 0; }
int main(int ac, char **av) {
  N = atoi(av[1]); A = atoi(av[2]); B = atoi(av[3]); int keep = ac > 4 ? atoi(av[4]) : 0; M = N - 1; NC = N * N; NS = M * M; P3[0] = 1; for (int i = 1; i <= NS; i++) P3[i] = P3[i - 1] * 3; IX = malloc(4L * P3[NS]); TC = calloc(P3[NS], 1); long tot = 0; int T = A + B;
  /* 重ならない形を全部ならべる */
  #pragma omp parallel for schedule(dynamic, 4096)
  for (int c = 0; c < P3[NS]; c++) { u8 W[16]; unpack(c, W); int t = 0, ok = 1; for (int s = 0; s < NS && ok; s++) if (W[s]) { int v = W[s]; t++; if (v == 1 && s % M < M - 1 && W[s + 1] == 1) ok = 0; if (v == 2 && s / M < M - 1 && W[s + M] == 2) ok = 0; } TC[c] = ok ? t : 255; }
  long all = 0; for (int c = 0; c < P3[NS]; c++) if (TC[c] < 255) { all++; if (TC[c] <= T) IX[c] = CN[TC[c]]++; } for (int t = 0; t <= T; t++) CF[t] = malloc(4 * (CN[t] + 1)), CN[t] = 0; for (int c = 0; c < P3[NS]; c++) if (TC[c] <= T) CF[TC[c]][CN[TC[c]]++] = c;
  int mx = T; while (mx > 0 && !CN[mx]) mx--; if (mx < T) { /* 置ける場所が先に無くなる */ }
  R[mx + 1] = NULL; for (int t = mx; t >= 0; t--) { R[t] = calloc(CN[t] * (A + 1), sizeof(Rec)); if (!R[t]) { puts("メモリ不足"); return 1; } long n = 0;
    #pragma omp parallel for schedule(dynamic, 256) reduction(+:n)
    for (long i = 0; i < CN[t]; i++) for (int a = 0; a <= A; a++) { int b = T - t - a; if (b < 0 || b > B) continue; solve(t, CF[t][i], a, &R[t][i * (A + 1) + a]); n++; }
    tot += n; if (!keep && t < mx && t > 0) { free(R[t + 1]); R[t + 1] = NULL; } }
  int s0 = NC - 1 - (N >> 1), s1 = N >> 1; printf("solve:%d:%d:%d %d %ld %ld\n", N, A, B, value(0, 0, A, s0, s1, 0), all, tot * NC * NC * 2);
  /* 最初の1手ごとの値（先手から見て 1勝ち -1負け） */
  { u8 W[16] = { 0 }, o[MC]; mkopen(W, o); int L[8], n = steps(o, s0, s1, L); printf("root:%d:%d:%d", N, A, B); for (int i = 0; i < n; i++) printf(" %d %d", L[i], -value(0, 0, A, L[i], s1, 1)); if (A) for (int s = 0; s < NS; s++) for (int v = 1; v < 3; v++) printf(" %d %d", 100 + s * 2 + v - 1, -value(1, v * P3[s], A - 1, s0, s1, 1)); putchar('\n'); }
  /* でたらめに進めた局面と、その値・勝てる手（値がいちばん良い手）を書く: 盤 番 x y a b かべ… | 値 手… */
  unsigned rs = 12345; for (int k = 0; k < keep; k++) { int x = s0, y = s1, a = A, b = B, p = 0, code = 0, t = 0, len = 1 + rand_r(&rs) % 14; for (int z = 0;; z++) { u8 W[16], o[MC]; unpack(code, W); mkopen(W, o); int L[8], n = steps(o, p ? y : x, p ? x : y, L), mv[80], vl[80], nm = 0; for (int i = 0; i < n; i++) { int X = p ? x : L[i], Y = p ? L[i] : y; mv[nm] = L[i]; vl[nm++] = (p ? Y >= NC - N : X < N) ? 1 : -value(t, code, a, X, Y, 1 - p); }
      if (p ? b : a) for (int s = 0; s < NS; s++) for (int v = 1; v < 3; v++) if (fits(W, s, v)) { u8 W2[16], o2[MC]; memcpy(W2, W, 16); W2[s] = v; mkopen(W2, o2); if (!(reach(o2, 0) >> x & 1) || !(reach(o2, 1) >> y & 1)) continue; mv[nm] = 100 + s * 2 + v - 1; vl[nm++] = -value(t + 1, code + v * P3[s], a - !p, x, y, 1 - p); }
      if (z == len) { printf("%d %d %d %d %d", p, x, y, a, b); for (int s = 0; s < NS; s++) printf(" %d", W[s]); printf(" %d %d", value(t, code, a, x, y, p), nm); for (int i = 0; i < nm; i++) printf(" %d %d", mv[i], vl[i]); putchar('\n'); break; }
      int i; do i = rand_r(&rs) % (rand_r(&rs) % 3 ? n : nm); while (0); int m = mv[i]; if (m < 100) { if (p ? m >= NC - N : m < N) { k--; break; } if (p) y = m; else x = m; } else { code += ((m & 1) + 1) * P3[(m - 100) / 2]; t++; if (p) b--; else a--; } p = 1 - p; } }
}
