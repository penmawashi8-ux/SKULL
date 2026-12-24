#include "ms.h"
#include <time.h>
/* ./minishogi 種 測る中身 引数…   局数を分けて並列に回し、sum.py で足す */
static int ORD[120][5], NO;
static void perms(void) { int a[5]; for (a[0] = 1; a[0] < 6; a[0]++) for (a[1] = 1; a[1] < 6; a[1]++) for (a[2] = 1; a[2] < 6; a[2]++) for (a[3] = 1; a[3] < 6; a[3]++) for (a[4] = 1; a[4] < 6; a[4]++) { int s = 0; for (int i = 0; i < 5; i++) s |= 1 << a[i]; if (s != 62) continue; for (int i = 0; i < 5; i++) ORD[NO][i] = a[i] == 1 ? KI : a[i]; NO++; } }
/* 並べ替え: 先手から見て左から ORD の順。歩は王の前。後手は点対称 */
static void setup(Pos *p, const int *o) { memset(p, 0, sizeof *p); for (int i = 0; i < 5; i++) { p->b[20 + i] = o[i]; p->b[4 - i] = o[i] | 16; if (o[i] == KI) p->b[15 + i] = P, p->b[9 - i] = P | 16; } refresh(p); }
typedef struct { int w, ply, rep; } Res;
static Pos rec[600]; static int nrec;
/* 1局。d[2]:深さ noise:手のゆらぎ first:最初の手を決める（0なら自由） rnd:でたらめに指す手数 */
static Res game(Pos p, const int *d, int noise, int first, int rndp) {
  Res r = { 3, 0, 0 }; hn = 0; nrec = 0; memset(tt, 0, sizeof(TT) << TTB);
  for (int k = 0; k < 300; k++) {
    hist[hn] = p.key; hck[hn] = incheck(&p); int e = rep4(); if (e) { r.w = e; r.rep = 1; r.ply = k; return r; }
    int l[256], n = legal(&p, l); if (!n) { r.w = p.t ? 1 : 2; r.ply = k; return r; }
    rec[nrec++] = p;
    int m = k == 0 && first ? first : k < rndp ? l[rn(n)] : think(&p, d[p.t], k < 12 ? noise : 4); mk(&p, m); hn++;
  }
  r.ply = 300; return r;
}
static const char *PN = " 歩銀金角飛王";
static void pm(const Pos *p, int m) { int f = m & 31, t = (m >> 5) & 31, k = f >= 25 ? f - 25 : TY(p->b[f]); printf("%d%d%.3s%s", 5 - t % 5, t / 5 + 1, PN + 1 + 3 * (k - 1), f >= 25 ? "打" : m >> 10 ? "成" : ""); }
/* 証明の確かめ: 手番側が n 手以内に詰ませられるか。攻めは探索の手、受けは全部の手をたどり、終わりが本当に詰みかを見る */
static long vn;
static int verify(const Pos *p, int n) {
  int l[256], k; Pos q, r; if (n <= 0) return 0; hn = 0; int m = think(p, n + 1, 0); if (rootv < MATE - 200) return 0;
  q = *p; mk(&q, m); k = legal(&q, l); vn++; if (!k) return incheck(&q); 
  for (int i = 0; i < k; i++) { r = q; mk(&r, l[i]); if (!verify(&r, n - 2)) return 0; } return 1;
}
int main(int ac, char **av) {
  rs = 88172645463325252ULL + (u64)atoi(av[1]) * 0x9E3779B97F4A7C15ULL; init(); for (int i = 0; i < 20; i++) rnd(); tt = calloc(1 << TTB, sizeof(TT)); perms(); Pos p; start(&p); const char *c = av[2]; double lim = ac > 3 ? atof(av[3]) : 20; time_t t0 = time(0);
#define A(i, d) (ac > i ? atoi(av[i]) : d)
  if (!strcmp(c, "self")) {          /* 秒 深さ先手 深さ後手 千日手 ゆらぎ */
    int d[2] = { A(4, 5), A(5, 5) }; REP = A(6, 1); int w[4] = { 0 }, rp = 0; long pl = 0; int n = 0; while (time(0) - t0 < lim) { Res r = game(p, d, A(7, 40), 0, 0); w[r.w]++; rp += r.rep; pl += r.ply; n++; }
    printf("self d%d-%d REP%d n %d w %d l %d dr %d rep %d ply %ld\n", d[0], d[1], REP, n, w[1], w[2], w[3], rp, pl);
  } else if (!strcmp(c, "first")) {  /* 秒 深さ 千日手 */
    int d[2] = { A(4, 5), A(4, 5) }; REP = A(5, 1); int l[256], n = legal(&p, l); int w[64][4] = { 0 }; for (int i = 0; time(0) - t0 < lim; i = (i + 1) % n) w[i][game(p, d, 40, l[i], 0).w]++;
    for (int i = 0; i < n; i++) { printf("first d%d REP%d ", d[0], REP); pm(&p, l[i]); printf(" w %d l %d dr %d\n", w[i][1], w[i][2], w[i][3]); }
  } else if (!strcmp(c, "setup")) {  /* 秒 深さ 千日手 */
    int d[2] = { A(4, 4), A(4, 4) }; REP = A(5, 1); static int w[120][4]; for (int i = rn(120); time(0) - t0 < lim; i = (i + 1) % 120) { setup(&p, ORD[i]); w[i][game(p, d, 40, 0, 0).w]++; }
    for (int i = 0; i < 120; i++) { printf("setup d%d REP%d ", d[0], REP); for (int j = 0; j < 5; j++) printf("%.3s", PN + 1 + 3 * (ORD[i][j] - 1)); printf(" w %d l %d dr %d\n", w[i][1], w[i][2], w[i][3]); }
  } else if (!strcmp(c, "pick")) {   /* 秒 深さ 千日手: picks.txt の並べ方だけを、別の種でやり直す */
    int id[64], n = 0; static int w[64][4]; FILE *f = fopen(ac > 6 ? av[6] : "picks.txt", "r"); while (n < 64 && fscanf(f, "%d", &id[n]) == 1) n++; fclose(f);
    int d[2] = { A(4, 4), A(4, 4) }; REP = A(5, 1); for (int i = rn(n); time(0) - t0 < lim; i = (i + 1) % n) { setup(&p, ORD[id[i]]); w[i][game(p, d, 40, 0, 0).w]++; }
    for (int i = 0; i < n; i++) { printf("pick d%d REP%d ", d[0], REP); for (int j = 0; j < 5; j++) printf("%.3s", PN + 1 + 3 * (ORD[id[i]][j] - 1)); printf(" w %d l %d dr %d\n", w[i][1], w[i][2], w[i][3]); }
  } else if (!strcmp(c, "feat")) {   /* 秒 深さ: 局面の駒の差と勝敗（value.py が駒の値打ちを出す） */
    int d[2] = { A(4, 4), A(4, 4) }; while (time(0) - t0 < lim) { Res r = game(p, d, 40, 0, 4); if (r.w == 3) continue; for (int k = 0; k < 3 && nrec > 12; k++) { Pos *q = &rec[6 + rn(nrec - 8)]; if (incheck(q)) continue; int f[16] = { 0 }; for (int s = 0; s < 25; s++) { int x = q->b[s]; if (x && TY(x) != KI) f[x & 15] += SD(x) == q->t ? 1 : -1; } for (int i = 1; i < 6; i++) printf("%d ", f[i]); printf("%d %d %d %d ", f[9], f[10], f[12], f[13]); for (int i = 1; i < 6; i++) printf("%d ", q->h[q->t][i] - q->h[q->t ^ 1][i]); printf("%d\n", (r.w == 1) == (q->t == 0)); } }
  } else if (!strcmp(c, "prove")) {  /* 1通りあたりの秒 千日手 分担 全分担: 並べ方ごとに、最初の局面から詰みまで読み切れるか */
    REP = A(4, 1); for (int i = A(5, 0); i < 120; i += A(6, 1)) { setup(&p, ORD[i]); memset(tt, 0, sizeof(TT) << TTB); hn = 0; clock_t a = clock(); int d = 0, m = 0, mate = 0; double prev = 0;
      for (d = 1; d < 40; d++) { hn = 0; clock_t b = clock(); m = think(&p, d, 0); double u = (double)(clock() - b) / CLOCKS_PER_SEC, el = (double)(clock() - a) / CLOCKS_PER_SEC; if (abs(rootv) > MATE - 200) { mate = rootv > 0 ? MATE - rootv : -(MATE + rootv); break; } if (el + u * 3 > lim) break; prev = u; } (void)prev;
      int v = -1; if (mate) { vn = 0; if (mate > 0) v = verify(&p, mate); else { int l[256], n = legal(&p, l); v = 1; for (int j = 0; j < n && v; j++) { Pos q = p; mk(&q, l[j]); v = verify(&q, -mate - 1); } } }
      printf("prove "); for (int j = 0; j < 5; j++) printf("%.3s", PN + 1 + 3 * (ORD[i][j] - 1)); printf(" id %d 詰み %d 深さ %d 初手 ", i, mate, d); pm(&p, m); printf(" 評価 %d 確かめ %d 局面 %ld\n", rootv, v, mate ? vn : 0); fflush(stdout); }
  } else if (!strcmp(c, "deep")) {   /* 深さを増やしながら最初の局面を読む */
    REP = A(4, 1); for (int d = 1; d <= A(5, 14); d++) { nodes = 0; hn = 0; clock_t a = clock(); int m = think(&p, d, 0); printf("deep REP%d 深さ%d ", REP, d); pm(&p, m); printf(" 評価 %d 局面 %llu %.1f秒\n", rootv, (unsigned long long)nodes, (double)(clock() - a) / CLOCKS_PER_SEC); fflush(stdout); if (time(0) - t0 > lim) break; }
  }
}
