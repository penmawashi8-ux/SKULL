#include "ks.h"
/* ./kaisen 種 測る中身 秒 盤 離す(0/1) …   shots 撃ちかた 置きかた / first 先に撃つ人の勝率 撃ちかた 続けて撃つ(0/1) / map 当たりやすさの地図 / duel 撃ちかたA 撃ちかたB */
int main(int ac, char **av) {
  rs += (u64)atoi(av[1]) * 0x9E3779B97F4A7C15ULL; for (int i = 0; i < 20; i++) rnd(); const char *c = av[2]; double lim = atof(av[3]); setn(atoi(av[4])); APART = atoi(av[5]); clock_t t0 = clock(); int A = ac > 6 ? atoi(av[6]) : 0, B = ac > 7 ? atoi(av[7]) : 0; static Side S[2]; int T = 0; for (int i = 0; i < NF; i++) T += FL[i];
#define GO ((double)(clock() - t0) / CLOCKS_PER_SEC < lim)
  if (!strcmp(c, "shots")) { long n = 0, h[101] = { 0 }; double s = 0, s2 = 0; while (GO) { deploy(S, B); int k = 0, l = T; while (l) { int x = aim(S, A); l -= fire(S, x) > 0; k++; } n++; s += k; s2 += k * k; h[k]++; } printf("shots:%d:%d:%d:%d %ld %.4f %.4f", N, APART, A, B, n, s / n, sqrt((s2 / n - s / n * s / n) / n) * 1.96); long a = 0; int q[3] = { 0 }; for (int k = 0; k <= 100; k++) { a += h[k]; if (!q[0] && a * 10 >= n) q[0] = k; if (!q[1] && a * 2 >= n) q[1] = k; if (!q[2] && a * 10 >= n * 9) q[2] = k; } printf(" %d %d %d\n", q[0], q[1], q[2]); }
  else if (!strcmp(c, "first")) { long n = 0, w = 0; while (GO) { deploy(&S[0], 0); deploy(&S[1], 0); int l[2] = { T, T }, p = 0; for (;;) { int r = fire(&S[1 - p], aim(&S[1 - p], A)); if (r && !--l[1 - p]) break; if (!(B && r)) p = 1 - p; } n++; w += !p; } printf("first:%d:%d:%d:%d %ld %ld\n", N, APART, A, B, n, w); }
  else if (!strcmp(c, "duel")) { long n = 0, w = 0; while (GO) { deploy(&S[0], 0); deploy(&S[1], 0); int l[2] = { T, T }, p = n & 1; for (;;) { int r = fire(&S[1 - p], aim(&S[1 - p], p ? B : A)); if (r && !--l[1 - p]) break; p = 1 - p; } n++; w += !p; } printf("duel:%d:%d:%d:%d %ld %ld\n", N, APART, A, B, n, w); }
  else { long n = 0; static long m[100]; while (GO) { deploy(S, 0); n++; for (int i = 0; i < N * N; i++) m[i] += S->own[i] >= 0; } printf("map:%d:%d %ld", N, APART, n); for (int i = 0; i < N * N; i++) printf(" %ld", m[i]); putchar('\n'); }
}
