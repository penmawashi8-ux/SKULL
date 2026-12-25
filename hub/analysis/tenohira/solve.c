// てのひら将棋（3×4）の完全解析。はじめの並びから届く局面をすべて数え、勝ち負けを終わりからさかのぼって決める。
//   gcc -O3 -march=native -fopenmp solve.c -o solve && ./solve <トライ 0|1> [表のlog2] [くわしく見る並べ方]     並べ方36通りをいっぺんに解く
//   ./solve perft <トライ> <並べ方> <深さ>                                         手の数（ゲーム本体との照合用）
// 局面は「いま指す側が下」にそろえ、左右の鏡像は同じものとして数える。
// 詰みまでの手数 d：0=負け（詰まされている・トライされた） 奇数=勝ち 偶数=負け。最後まで決まらないものは引き分け（千日手）
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
typedef uint64_t u64; typedef unsigned char u8;
enum { P = 1, S, G, K, T };              // 歩 銀 金 王 と。相手は +8
static u64 *key, mask; static uint16_t *val; static int TRY;
static const int DR[8] = {-1,-1,-1,0,0,1,1,1}, DC[8] = {-1,0,1,-1,1,-1,0,1};
static const int MV[6] = {0, 0x02, 0xA7, 0x5F, 0xFF, 0x5F};
static int to8[12][8];
typedef struct { u8 b[12], h[2][4]; } Pos;
static u64 enc1(const Pos *p, int mir) { u64 k = 0; for (int i = 0; i < 12; i++) k = k << 4 | p->b[mir ? i / 3 * 3 + 2 - i % 3 : i]; for (int t = 1; t < 4; t++) k = k << 2 | p->h[0][t]; return k + 1; }
static u64 enc(const Pos *p) { u64 a = enc1(p, 0), b = enc1(p, 1); return a < b ? a : b; }
static void dec(u64 k, Pos *p) { k--; for (int t = 3; t > 0; t--) { p->h[0][t] = k & 3; k >>= 2; } int n[4] = {0}; for (int i = 11; i >= 0; i--) { p->b[i] = k & 15; k >>= 4; int t = p->b[i] & 7; if (t && t != K) n[t == T ? P : t]++; } for (int t = 1; t < 4; t++) p->h[1][t] = 2 - n[t] - p->h[0][t]; p->h[0][0] = p->h[1][0] = 0; }
static int hit(const u8 *b, int s, int by) {         // by=8 なら相手の利き、0 なら自分の利き
  for (int d = 0; d < 8; d++) { int x = to8[s][d]; if (x < 0) continue; int q = b[x]; if (!q || (q & 8) != by) continue; int dir = by ? d : 7 - d; /* 駒から見た向き */ if (MV[q & 7] >> dir & 1) return 1; } return 0; }
static void flip(const Pos *a, Pos *r) { for (int i = 0; i < 12; i++) { int q = a->b[11 - i]; r->b[i] = q ? q ^ 8 : 0; } memcpy(r->h[0], a->h[1], 4); memcpy(r->h[1], a->h[0], 4); }
static int king(const u8 *b, int c) { for (int i = 0; i < 12; i++) if (b[i] == K + c) return i; return -1; }
static int lost(const Pos *p) { return TRY && king(p->b, 8) >= 9; }   // 相手の王が、こちらの一番下の段に着いている
static int gen(const Pos *p, Pos *out, int chk);
static int add(const Pos *q, Pos *out, int n, int me) { if (hit(q->b, me, 8)) return n; flip(q, &out[n]); return n + 1; }
static int gen(const Pos *p, Pos *out, int chk) {
  int n = 0, me = king(p->b, 0); if (lost(p)) return 0;
  for (int s = 0; s < 12; s++) { int t = p->b[s]; if (!t || t & 8) continue; for (int d = 0; d < 8; d++) if (MV[t] >> d & 1) { int x = to8[s][d]; if (x < 0 || (p->b[x] && !(p->b[x] & 8))) continue; Pos q = *p; int c = q.b[x] & 7; if (c) q.h[0][c == T ? P : c]++; q.b[x] = t == P && x < 3 ? T : t; q.b[s] = 0; n = add(&q, out, n, t == K ? x : me); } }
  for (int t = 1; t < 4; t++) if (p->h[0][t]) for (int x = 0; x < 12; x++) { if (p->b[x]) continue; if (t == P && (x < 3 || p->b[x % 3] == P || p->b[x % 3 + 3] == P || p->b[x % 3 + 6] == P || p->b[x % 3 + 9] == P)) continue;
    Pos q = *p; q.b[x] = t; q.h[0][t]--; int m = add(&q, out, n, me);
    if (m > n && t == P && x >= 3 && p->b[x - 3] == K + 8 && chk) { Pos tmp[80]; if (!gen(&out[n], tmp, 0)) m = n; }        // 打ち歩詰め
    n = m; }
  return n;
}
static inline u64 hs(u64 k) { k *= 0x9E3779B97F4A7C15ull; return k ^ k >> 29; }
static int64_t find(u64 k) { u64 i = hs(k) & mask; while (key[i] != k) { if (!key[i]) return -1; i = (i + 1) & mask; } return i; }
static int insert(u64 k) { u64 i = hs(k) & mask; for (;;) { u64 c = __atomic_load_n(&key[i], __ATOMIC_RELAXED); if (c == k) return 0; if (!c) { u64 z = 0; if (__atomic_compare_exchange_n(&key[i], &z, k, 0, __ATOMIC_RELAXED, __ATOMIC_RELAXED)) return 1; if (z == k) return 0; } i = (i + 1) & mask; } }
// 並べ方：1段目の順（6通り）× 歩の列（3通り）× 相手の並びが点対称か線対称か
static const char *NM[] = {"", "歩", "銀", "金", "王", "と"};
static void setup(Pos *p, int v) {
  static const int O[6][3] = {{S,K,G},{S,G,K},{G,S,K},{G,K,S},{K,S,G},{K,G,S}}; const int *o = O[v / 6 % 6], w = v / 2 % 3, line = v & 1; memset(p, 0, sizeof *p);
  for (int i = 0; i < 3; i++) { p->b[9 + i] = o[i]; p->b[line ? i : 2 - i] = o[i] + 8; } p->b[6 + w] = P; p->b[line ? 3 + w : 5 - w] = P + 8; }
static void name(int v, char *t) { Pos p; setup(&p, v); sprintf(t, "%s%s%s 歩%d %s", NM[p.b[9]], NM[p.b[10]], NM[p.b[11]], v / 2 % 3 + 1, v & 1 ? "線" : "点"); }
static u64 perft(const Pos *p, int d) { Pos o[80]; int n = gen(p, o, 1); if (d == 1) return n; u64 t = 0; for (int i = 0; i < n; i++) t += perft(&o[i], d - 1); return t; }
int main(int c, char **v) {
  for (int s = 0; s < 12; s++) for (int d = 0; d < 8; d++) { int r = s / 3 + DR[d], q = s % 3 + DC[d]; to8[s][d] = r < 0 || r > 3 || q < 0 || q > 2 ? -1 : r * 3 + q; }
  Pos s; char nm[64]; if (!strcmp(v[1], "perft")) { TRY = atoi(v[2]); setup(&s, atoi(v[3])); printf("%llu\n", (unsigned long long)perft(&s, atoi(v[4]))); return 0; }
  int L = c > 2 ? atoi(v[2]) : 29; TRY = atoi(v[1]); u64 N = 1ull << L, tot = 0; mask = N - 1; key = calloc(N, 8); val = calloc(N, 2);
  for (int k = 0; k < 36; k++) { setup(&s, k); if (hit(s.b, king(s.b, 8), 0)) continue; tot += insert(enc(&s)); }
  for (;;) { u64 a = 0;                                    // 届く局面を全部入れる（val: 0=まだ広げていない 1=広げた）
#pragma omp parallel for schedule(dynamic, 65536) reduction(+:a)
    for (u64 i = 0; i < N; i++) if (key[i] && !val[i]) { val[i] = 1; Pos p, o[80]; dec(key[i], &p); int n = gen(&p, o, 1); for (int j = 0; j < n; j++) a += insert(enc(&o[j])); }
    tot += a; if (tot > N * 0.9) { puts("表が足りない"); return 1; } if (!a) break; }
  printf("トライ%d 局面 %llu\n", TRY, (unsigned long long)tot); fflush(stdout); memset(val, 0, N * 2); u64 win = 0, los = 0; int empty = 0, mx = 0;
  for (int d = 0; d < 2000; d++) { u64 f = 0;               // val = 手数+1
#pragma omp parallel for schedule(dynamic, 65536) reduction(+:f)
    for (u64 i = 0; i < N; i++) if (key[i] && !val[i]) { Pos p, o[80]; dec(key[i], &p); int n = gen(&p, o, 1), ok;
      if (d & 1) { ok = 0; for (int j = 0; j < n; j++) { int x = val[find(enc(&o[j]))]; if (x && x <= d && (x & 1)) { ok = 1; break; } } }
      else { ok = 1; for (int j = 0; j < n; j++) { int x = val[find(enc(&o[j]))]; if (!x || x > d || (x & 1)) { ok = 0; break; } } }
      if (ok) { val[i] = d + 1; f++; } }
    if (f) mx = d; if (d & 1) win += f; else los += f; if (d == 0 || d == 1 || d == 21) { printf("  %d手まで 勝ち %llu 負け %llu\n", d, (unsigned long long)win, (unsigned long long)los); fflush(stdout); } if (!f) { if (++empty == 2) break; } else empty = 0; }
  printf("  勝ち %llu 負け %llu 引き分け %llu 最長 %d手\n", (unsigned long long)win, (unsigned long long)los, (unsigned long long)(tot - win - los), mx);
  for (int k = 0; k < 36; k++) { setup(&s, k); name(k, nm); if (hit(s.b, king(s.b, 8), 0)) { printf("  並べ方%d [%s] はじめから王手\n", k, nm); continue; }
    int r = val[find(enc(&s))]; Pos o[80], q = s; int n = gen(&s, o, 1), w = 0, dr = 0, x; for (int j = 0; j < n; j++) { x = val[find(enc(&o[j]))]; if (!x) dr++; else if (x & 1) w++; }
    printf("  並べ方%d [%s] %s %d手 初手%d 勝%d 分%d 手順", k, nm, !r ? "引き分け" : r & 1 ? "後手の勝ち" : "先手の勝ち", r - 1, n, w, dr);
    for (int t = 0; r && t < 60; t++) { n = gen(&q, o, 1); int b = -1, bv = 0; for (int j = 0; j < n; j++) { x = val[find(enc(&o[j]))]; int z = !x ? 0 : x & 1 ? 100000 - x : -100000 + x; if (b < 0 || z > bv) { b = j; bv = z; } } if (b < 0) break; q = o[b]; putchar(' '); for (int i = 0; i < 12; i++) { int e = q.b[t & 1 ? i : 11 - i]; if (e && !(t & 1)) e ^= 8; putchar(".PSGKT??.psgkt"[e]); } }
    puts(""); }
  if (c > 3) { int k = atoi(v[3]); setup(&s, k); Pos o[80]; int n = gen(&s, o, 1); for (int j = 0; j < n; j++) { int x = val[find(enc(&o[j]))]; printf("  1手目 %s %d ", !x ? "分" : x & 1 ? "勝" : "負", x - 1); for (int i = 0; i < 12; i++) { int e = o[j].b[11 - i]; putchar(".PSGKT??.psgkt"[e ? e ^ 8 : 0]); } puts(""); }   // 1手目ごとの結果（指した側から見て）
    u64 kind[3] = {0}; for (u64 i = 0; i < N; i++) if (key[i] && val[i] == 2) kind[0]++; printf("  1手で勝てる局面 %llu\n", (unsigned long long)kind[0]); }
}
