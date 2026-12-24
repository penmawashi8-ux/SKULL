#include "bg.h"
/* 自分どうしの対局だけで覚える（TD学習）。 ./train 種 秒 隠れ層 学習率 出力 [続きの入力] */
static List L;
static void learn(const int *ix, const float *v, int n, const float *h, const float *o, const float *t, float al) {
  float g[3]; for (int i = 0; i < 3; i++) g[i] = al * (t[i] - o[i]);          /* 交差エントロピーの勾配 */
  for (int j = 0; j < NH; j++) { float s = 0; for (int i = 0; i < 3; i++) s += g[i] * W2[i][j]; s *= h[j] * (1 - h[j]); if (s) { for (int k = 0; k < n; k++) W1[j][ix[k]] += s * v[k]; W1[j][NI] += s; } }
  for (int i = 0; i < 3; i++) { for (int j = 0; j < NH; j++) W2[i][j] += g[i] * h[j]; W2[i][NH] += g[i]; }
}
int main(int ac, char **av) {
  rs += atoll(av[1]) * 0x9E3779B97F4A7C15ULL; for (int i = 0; i < 9; i++) rnd(); init(); double lim = atof(av[2]); NH = atoi(av[3]); float a0 = atof(av[4]);
  if (ac > 6) load(av[6]); else { for (int j = 0; j < NH; j++) for (int k = 0; k <= NI; k++) W1[j][k] = (rf() - .5f) * .2f; for (int i = 0; i < 3; i++) for (int j = 0; j <= NH; j++) W2[i][j] = (rf() - .5f) * .2f; }
  clock_t t0 = clock(); long g = 0, w1 = 0, gm = 0, ply = 0; double el = 0;
  while ((el = (double)(clock() - t0) / CLOCKS_PER_SEC) < lim) { float al = a0 * (1 - .95f * el / lim); Pos p = START; int a, b, n0 = 0; first(&a, &b);
    for (;; n0++) { int ix[64]; float v[64], h[NHM], o[3], t[3]; int n = feat(&p, ix, v); net(ix, v, n, h, o);
      if (n0) a = 1 + rn(6), b = 1 + rn(6); gen(&L, &p, a, b); Pos q = L.p[choose(&L)]; int d = done(&q, 0);
      if (d) { t[0] = 1; t[1] = d > 1; t[2] = 0; } else { Pos r = flip(&q); float u[3]; eval(&r, u); t[0] = 1 - u[0]; t[1] = u[2]; t[2] = u[1]; p = r; }
      if (n0) learn(ix, v, n, h, o, t, al); if (d) { w1 += !(n0 & 1); gm += d > 1; ply += n0 + 1; break; } }
    if (++g % 50000 == 0) { printf("%ld局 %.0f秒 先手%.2f%% ギャモン%.2f%% 手数%.1f\n", g, el, 100. * w1 / 50000, 100. * gm / 50000, ply / 50000.); fflush(stdout); w1 = gm = ply = 0; save(av[5]); } }
  save(av[5]); printf("合計 %ld局\n", g);
}
