// マークルック：王だけになった相手を、決められた手数のうちに詰ませられるか。攻める側の駒が王＋1〜2個の局面を、全部後ろから調べる。
//   gcc -O3 -march=native -fopenmp endgame.c -o /tmp/mk && /tmp/mk > endgame.json
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
/* 駒：2馬 3コーン（前は上へ） 4舟 5メット */
static int N8[64][8], nn[64], KM[64][8], nk[64], CM[64][5], nc[64], FM[64][4], nf[64], RAY[64][4][7], rl[64][4];
static int at(int r, int c) { return r < 0 || r > 7 || c < 0 || c > 7 ? -1 : r * 8 + c; }
static int att(int q, int f, int x, int b1, int b2) { if (q == 2) { for (int i = 0; i < nn[f]; i++) if (N8[f][i] == x) return 1; } else if (q == 3) { for (int i = 0; i < nc[f]; i++) if (CM[f][i] == x) return 1; } else if (q == 5) { for (int i = 0; i < nf[f]; i++) if (FM[f][i] == x) return 1; } else if (q == 4) for (int d = 0; d < 4; d++) for (int i = 0; i < rl[f][d]; i++) { int s = RAY[f][d][i]; if (s == x) return 1; if (s == b1 || s == b2) break; } return 0; }
static int near_(int a, int b) { int r = abs(a / 8 - b / 8), c = abs(a % 8 - b % 8); return r < 2 && c < 2; }
/* 64 は「駒なし」 */
static int check(int q1, int q2, int K, int k, int a, int b, int skip) { if (a < 64 && a != skip && att(q1, a, k, K, b == skip ? 64 : b)) return 1; if (b < 64 && b != skip && att(q2, b, k, K, a == skip ? 64 : a)) return 1; return 0; }
int main(void) {
  for (int s = 0; s < 64; s++) { int r = s / 8, c = s % 8, x; for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++) { if (abs(i) + abs(j) == 3 && (x = at(r + i, c + j)) >= 0) N8[s][nn[s]++] = x; if (abs(i) < 2 && abs(j) < 2 && (i || j) && (x = at(r + i, c + j)) >= 0) { KM[s][nk[s]++] = x; if (i && j) { FM[s][nf[s]++] = x; CM[s][nc[s]++] = x; } else if (i == -1) CM[s][nc[s]++] = x; } } int D[4][2] = {{-1,0},{1,0},{0,-1},{0,1}}; for (int d = 0; d < 4; d++) for (int k = 1; (x = at(r + D[d][0] * k, c + D[d][1] * k)) >= 0; k++) RAY[s][d][rl[s][d]++] = x; }
  struct { const char *n; int q1, q2, lim; } T[] = {{"舟1つ", 4, 0, 16}, {"舟2つ", 4, 4, 8}, {"コーン1つ", 3, 0, 44}, {"コーン2つ", 3, 3, 22}, {"馬2つ", 2, 2, 32}, {"コーンとメット", 3, 5, 44}, {"馬とコーン", 2, 3, 44}, {"馬とメット", 2, 5, 64}, {"メット2つ", 5, 5, 64}};
  printf("{\n"); static uint8_t *A, *B; size_t Z = 64ull * 64 * 64 * 65; A = malloc(Z); B = malloc(Z);
  #define I(K, k, a, b) ((((size_t)(K) * 64 + (k)) * 64 + (a)) * 65 + (b))
  for (int t = 0; t < 9; t++) {
    int q1 = T[t].q1, q2 = T[t].q2, two = q2 != 0; memset(A, 255, Z); memset(B, 255, Z);           /* A：攻める側の番で、あと何手で詰むか。B：王の番で、あと何手で詰むか（0＝詰み） */
    long bad = 0; int ply = 0; long ch = 1;
    #define LOOP for (int K = 0; K < 64; K++) for (int k = 0; k < 64; k++) if (!near_(K, k)) for (int a = 0; a < 64; a++) if (a != K && a != k) for (int b = two ? 0 : 64; b < (two ? 64 : 65); b++) if (b != K && b != k && b != a)
    for (ply = 0; ch && ply < 120; ply++) { ch = 0;
      _Pragma("omp parallel for reduction(+:ch) schedule(dynamic,1)") LOOP { if (B[I(K, k, a, b)] != 255) continue; int ok = 1, mv = 0, mx = 0; for (int i = 0; i < nk[k] && ok; i++) { int x = KM[k][i]; if (near_(K, x)) continue; if (x == a || x == b) { if (!check(q1, q2, K, x, a, b, x)) ok = 0; continue; } if (check(q1, q2, K, x, a, b, -1)) continue; mv++; int v = A[I(K, x, a, b)]; if (v == 255) ok = 0; else if (v > mx) mx = v; } if (!ok) continue; if (!mv) { if (ply || !check(q1, q2, K, k, a, b, -1)) continue; B[I(K, k, a, b)] = 0; ch++; continue; } if (mx <= ply) { B[I(K, k, a, b)] = mx; ch++; } }
      _Pragma("omp parallel for reduction(+:ch) schedule(dynamic,1)") LOOP { if (A[I(K, k, a, b)] != 255 || check(q1, q2, K, k, a, b, -1)) continue; int best = 255; for (int i = 0; i < nk[K]; i++) { int x = KM[K][i]; if (x != a && x != b && !near_(x, k)) { int v = B[I(x, k, a, b)]; if (v < best) best = v; } }
        for (int w = 0; w < 1 + two; w++) { int q = w ? q2 : q1, f = w ? b : a, o = w ? a : b; int L[14], n = 0; if (q == 4) { for (int d = 0; d < 4; d++) for (int i = 0; i < rl[f][d]; i++) { int s = RAY[f][d][i]; if (s == K || s == k || s == o) break; L[n++] = s; } } else { int m = q == 2 ? nn[f] : q == 3 ? nc[f] : nf[f]; for (int i = 0; i < m; i++) { int s = q == 2 ? N8[f][i] : q == 3 ? CM[f][i] : FM[f][i]; if (s != K && s != k && s != o) L[n++] = s; } } for (int i = 0; i < n; i++) { int v = w ? B[I(K, k, a, L[i])] : B[I(K, k, L[i], b)]; if (v < best) best = v; } }
        if (best < 255 && best + 1 <= ply + 1) { A[I(K, k, a, b)] = best + 1; ch++; } } }
    long all = 0, win = 0, in = 0; int mx = 0, lim = T[t].lim - (3 + two); static long H[256]; memset(H, 0, sizeof H); LOOP { if (check(q1, q2, K, k, a, b, -1)) continue; all++; int v = A[I(K, k, a, b)]; if (v < 255) { win++; if (v > mx) mx = v; if (v <= lim) in++; H[v]++; } }
    long s = 0; int med = 0; for (int i = 0; i < 256; i++) { s += H[i]; if (win && s * 2 >= win) { med = i; break; } } (void)bad;
    printf(" \"%s\": {\"局面\": %ld, \"詰む\": %ld, \"数えのうち\": %ld, \"制限\": %d, \"最長\": %d, \"まん中\": %d}%s\n", T[t].n, all, win, in, lim, mx, med, t < 8 ? "," : ""); fflush(stdout);
  }
  printf("}\n"); return 0;
}
