// 小さな盤の囲碁を最後まで解く（面積で数える・打ち上げのあと同じ盤面の再現は禁止・自殺手は禁止・2回続けてパスで終わり）。
//   gcc -O3 small.c -o small && ./small <たて> <よこ>      1手目ごとに「おたがい最善のときの、黒の得」を出す
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
typedef unsigned long long u64; static int H, W, N, nb[25][5]; static u64 hist[4096]; static u64 nodes, cap;
static u64 key(const char *b) { u64 k = 0; for (int i = 0; i < N; i++) k = k * 3 + b[i]; return k; }
static int area(const char *b) { int s = 0; char v[25] = {0}; for (int i = 0; i < N; i++) { if (b[i]) { s += b[i] == 1 ? 1 : -1; continue; } if (v[i]) continue; int st[25], n = 0, c = 0, t = 0; st[n++] = i; v[i] = 1; while (n) { int p = st[--n]; c++; for (int k = 0; nb[p][k] >= 0; k++) { int q = nb[p][k]; if (b[q]) t |= b[q]; else if (!v[q]) { v[q] = 1; st[n++] = q; } } } if (t == 1) s += c; else if (t == 2) s -= c; } return s; }
static int group(const char *b, int p, int *g, int *lib) { char v[25] = {0}; int n = 0, i = 0; g[n++] = p; v[p] = 1; *lib = 0; for (; i < n; i++) for (int k = 0; nb[g[i]][k] >= 0; k++) { int q = nb[g[i]][k]; if (v[q]) continue; v[q] = 1; if (!b[q]) ++*lib; else if (b[q] == b[p]) g[n++] = q; } return n; }
static int play(const char *b, int p, int c, char *o) { if (b[p]) return 0; memcpy(o, b, N); o[p] = c; int g[25], l; for (int k = 0; nb[p][k] >= 0; k++) { int q = nb[p][k]; if (o[q] == 3 - c) { int n = group(o, q, g, &l); if (!l) for (int i = 0; i < n; i++) o[g[i]] = 0; } } group(o, p, g, &l); return l > 0; }
// 手番 c から見た値が al より大きいか、を深さを増やしながら調べる。h = 履歴の長さ。深さ切れは「分からない」(unk) にして、証明と区別する
static int unk;
static int eye(const char *b, int p, int c) { for (int k = 0; nb[p][k] >= 0; k++) if (b[nb[p][k]] != c) return 0; return 1; }
// ge(b,c,t): 手番 c が t 目以上を取れるか。1=取れる 0=取れない -1=深さが足りない
static int ge(const char *b, int c, int t, int pass, int h, int d) {
  nodes++; int s = area(b) * (c == 1 ? 1 : -1); if (pass && s >= t) return 1;                 // パスして終われば t 以上
  if (d == 0) return -1; int best = 0; char o[25]; int ord[26], sc[26], n = 0;
  for (int p = 0; p < N; p++) { if (!play(b, p, c, o)) continue; u64 k = key(o); int rep = 0; for (int i = h - 1; i >= 0; i--) if (hist[i] == k) { rep = 1; break; } if (rep) continue; int a = area(o) * (c == 1 ? 1 : -1) * 4 - (eye(b, p, c) ? 60 : 0); int g[25], l; group(o, p, g, &l); a += l; int j = n++; while (j && sc[j - 1] < a) { sc[j] = sc[j - 1]; ord[j] = ord[j - 1]; j--; } sc[j] = a; ord[j] = p; }
  for (int i = 0; i < n; i++) { play(b, ord[i], c, o); hist[h] = key(o); int r = ge(o, 3 - c, -t + 1, 0, h + 1, d - 1); if (r == 0) return 1; if (r < 0) best = -1; if (nodes > cap) return -1; }
  if (pass) return best;                                                                    // パスすると s < t で終わる
  int r = ge(b, 3 - c, -t + 1, 1, h, d - 1); if (r == 0) return 1; return r < 0 ? -1 : best; }
int main(int c, char **v) { H = atoi(v[1]); W = atoi(v[2]); N = H * W; cap = c > 3 ? strtoull(v[3], 0, 10) : 400000000ull; for (int p = 0; p < N; p++) { int n = 0; if (p >= W) nb[p][n++] = p - W; if (p < N - W) nb[p][n++] = p + W; if (p % W) nb[p][n++] = p - 1; if (p % W < W - 1) nb[p][n++] = p + 1; nb[p][n] = -1; }
  char z[25] = {0}, o[25]; for (int p = 0; p < N; p++) { int r = p / W, q = p % W; if (r > (H - 1) / 2 || q > (W - 1) / 2 || (H == W && r > q)) continue; play(z, p, 1, o); hist[0] = key(z); hist[1] = key(o); int lo = -N, hi = N;   // 黒の得 = -(白から見た値)
    while (lo < hi) { int m = lo + hi + 1 >= 0 ? (lo + hi + 1) / 2 : (lo + hi) / 2; int a = -1; nodes = 0; for (int d = 4; d <= 60 && a < 0 && nodes < cap; d += 2) a = ge(o, 2, -m + 1, 0, 2, d); if (a < 0) { printf("%d-%d 分からない（%d と %d の間）\n", q + 1, r + 1, lo, hi); break; } if (a == 0) lo = m; else hi = m - 1; }
    if (lo == hi) printf("%dx%d 1手目 %d-%d 黒の得 %d\n", H, W, q + 1, r + 1, lo); fflush(stdout); } }
