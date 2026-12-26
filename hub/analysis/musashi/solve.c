// 十六むさし：子が k 個（偶数）の局面を全部、後ろから調べる。子が必ず閉じこめられるか（引き分けは無く、追いこめなければ親の勝ち）。
//   gcc -O3 -march=native -fopenmp solve.c -o /tmp/musashi && /tmp/musashi 10 > solve.json
// 局面は「親の場所 33 × 残り32点から子 k 個」。勝ちの印を1ビットで持つ。Wc＝子の番で子の勝ち、Wp＝親の番で子の勝ち。
#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
#include <string.h>
#define N 33
typedef uint32_t u32; typedef uint64_t u64;
static int X[N], Y[N], id[5][7], adj[N][8], na[N], pr[N][4][2], np[N]; static u64 A[N];
static u32 C[17][17], rk[65536], *lst[17], cntl[17]; static u64 off[40][17], tot[40]; static u64 *Wc[40], *Wp[40];
static int link_(int a, int dx, int dy) { int x = X[a], y = Y[a]; if (dx && dy && (x + y) % 2) return -1; int u = x + dx, v = y + dy; if (u < 0 || u > 4 || v < 0 || v > 6 || id[u][v] < 0) return -1; int b = id[u][v]; if ((a < 25) != (b < 25) && a != 22 && b != 22) return -1; return b; }
static inline u32 squeeze(u64 m, int p) { return (u32)((m & ((1ull << p) - 1)) | ((m >> (p + 1)) << p)); }
static inline u64 spread(u32 c, int p) { return ((u64)c & ((1ull << p) - 1)) | (((u64)c >> p) << (p + 1)); }
static inline u64 rank_(u32 c, int k) { u32 lo = c & 65535, hi = c >> 16; int a = __builtin_popcount(lo); return off[k][a] + (u64)rk[lo] * C[16][k - a] + rk[hi]; }
static inline u64 ix(int p, u64 m, int k) { return (u64)p * tot[k] + rank_(squeeze(m, p), k); }
static inline int get(u64 *w, u64 i) { return w[i >> 6] >> (i & 63) & 1; }
static inline int put(u64 *w, u64 i) { u64 b = 1ull << (i & 63); if (w[i >> 6] & b) return 0; return !(__atomic_fetch_or(&w[i >> 6], b, __ATOMIC_RELAXED) & b); }
static inline u64 taken(int p, u64 m) { u64 t = 0; for (int i = 0; i < np[p]; i++) { u64 q = 1ull << pr[p][i][0] | 1ull << pr[p][i][1]; if ((m & q) == q) t |= q; } return t; }
/* 親の番：どこへ動いても子の勝ちか */
static int lostp(int p, u64 m, int k) { for (int i = 0; i < na[p]; i++) { int x = adj[p][i]; if (m >> x & 1) continue; u64 t = taken(x, m); int j = __builtin_popcountll(t); if (k - j <= 4) return 0; if (!get(Wc[k - j], ix(x, m & ~t, k - j))) return 0; } return 1; }
#define EACH(k, p, BODY) for (int a = 0; a <= 16; a++) if (a <= (k) && (k) - a <= 16) _Pragma("omp parallel for schedule(dynamic,16) reduction(+:cnt)") for (u32 li = 0; li < cntl[a]; li++) for (u32 hi_ = 0; hi_ < cntl[(k) - a]; hi_++) { u32 c = lst[a][li] | lst[(k) - a][hi_] << 16; u64 m = spread(c, p); BODY }
int main(int argc, char **argv) {
  int K = argc > 1 ? atoi(argv[1]) : 8; memset(id, -1, sizeof id); for (int i = 0; i < N; i++) { X[i] = i < 25 ? i % 5 : i < 28 ? i - 24 : i - 28; Y[i] = i < 25 ? i / 5 : i < 28 ? 5 : 6; id[X[i]][Y[i]] = i; }
  int D[8][2] = {{-1,0},{1,0},{0,-1},{0,1},{-1,-1},{1,1},{-1,1},{1,-1}}, Q[4][2] = {{1,0},{0,1},{1,1},{1,-1}};
  for (int i = 0; i < N; i++) { for (int d = 0; d < 8; d++) { int b = link_(i, D[d][0], D[d][1]); if (b >= 0) { adj[i][na[i]++] = b; A[i] |= 1ull << b; } } for (int d = 0; d < 4; d++) { int u = link_(i, Q[d][0], Q[d][1]), v = link_(i, -Q[d][0], -Q[d][1]); if (u >= 0 && v >= 0) { pr[i][np[i]][0] = u; pr[i][np[i]++][1] = v; } } }
  for (int n = 0; n < 17; n++) { C[n][0] = 1; for (int k = 1; k < 17; k++) C[n][k] = n ? C[n - 1][k - 1] + (k <= n - 1 ? C[n - 1][k] : 0) : 0; }
  for (int a = 0; a < 17; a++) lst[a] = malloc(4 * C[16][a]); for (u32 i = 0; i < 65536; i++) { int a = __builtin_popcount(i); rk[i] = cntl[a]; lst[a][cntl[a]++] = i; }
  printf("{\n");
  for (int k = 6; k <= K; k += 2) {
    u64 s = 0; for (int a = 0; a < 17; a++) { off[k][a] = s; if (a <= k && k - a <= 16) s += (u64)C[16][a] * C[16][k - a]; } tot[k] = s; u64 words = (s * N >> 6) + 1; Wc[k] = calloc(words, 8); Wp[k] = calloc(words, 8); u64 *F = calloc(words, 8), *G = calloc(words, 8);
    u64 cnt = 0; for (int p = 0; p < N; p++) { EACH(k, p, { if (lostp(p, m, k)) { u64 i = ix(p, m, k); put(Wp[k], i); put(F, i); cnt++; } }) }
    int step = 1; u64 wp = cnt, wc = 0;
    while (cnt) {                                                         /* F：新しく決まった「親の番で子の勝ち」。子の手を逆にたどって Wc を足し、さらに親の番を調べる */
      cnt = 0; for (int p = 0; p < N; p++) { EACH(k, p, { u64 i = p * tot[k] + off[k][a] + (u64)li * C[16][k - a] + hi_; if (!get(F, i)) continue; u64 e = ~m & ~(1ull << p) & ((1ull << N) - 1); for (u64 r = m; r; r &= r - 1) { int x = __builtin_ctzll(r); for (u64 f = A[x] & e; f; f &= f - 1) { int y = __builtin_ctzll(f); u64 j = ix(p, (m & ~(1ull << x)) | 1ull << y, k); if (put(Wc[k], j)) { put(G, j); cnt++; } } } }) } wc += cnt; memset(F, 0, words * 8); if (!cnt) break;
      cnt = 0; for (int p = 0; p < N; p++) { EACH(k, p, { u64 i = p * tot[k] + off[k][a] + (u64)li * C[16][k - a] + hi_; if (!get(G, i)) continue; if (taken(p, m)) continue; for (int d = 0; d < na[p]; d++) { int y = adj[p][d]; if (m >> y & 1) continue; u64 j = ix(y, m, k); if (get(Wp[k], j)) continue; if (lostp(y, m, k) && put(Wp[k], j)) { put(F, j); cnt++; } } }) } wp += cnt; memset(G, 0, words * 8); step++;
    }
    /* 検算：印の有る無しが、1手先の印と合っているか（全部の局面） */
    cnt = 0; for (int p = 0; p < N; p++) { EACH(k, p, { u64 i = p * tot[k] + off[k][a] + (u64)li * C[16][k - a] + hi_; int w = 0; for (u64 r = m; r && !w; r &= r - 1) { int x = __builtin_ctzll(r); for (u64 f = A[x] & ~m & ~(1ull << p) & ((1ull << N) - 1); f; f &= f - 1) { int y = __builtin_ctzll(f); if (get(Wp[k], ix(p, (m & ~(1ull << x)) | 1ull << y, k))) { w = 1; break; } } } if (w != get(Wc[k], i)) cnt++; if (lostp(p, m, k) != get(Wp[k], i)) cnt++; }) }
    u64 bad = cnt; printf("%s \"%d\": {\"n\": %llu, \"子番\": %llu, \"親番\": %llu, \"段\": %d, \"合わない\": %llu, \"場所\": [", k > 6 ? ",\n" : "", k, (unsigned long long)(tot[k] * N), (unsigned long long)wc, (unsigned long long)wp, step, (unsigned long long)bad);
    for (int p = 0; p < N; p++) { cnt = 0; EACH(k, p, { (void)m; if (get(Wc[k], p * tot[k] + off[k][a] + (u64)li * C[16][k - a] + hi_)) cnt++; }) printf("%s%.4f", p ? ", " : "", 100.0 * cnt / tot[k]); } printf("]}"); fflush(stdout); fprintf(stderr, "k=%d wc=%.2f%% wp=%.2f%% step=%d bad=%llu\n", k, 100.0 * wc / tot[k] / N, 100.0 * wp / tot[k] / N, step, (unsigned long long)bad); free(F); free(G);
  }
  printf("\n}\n"); return 0;
}
