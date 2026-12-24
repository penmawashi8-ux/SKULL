/* まちなみタイル。N×N の地図に、辺の絵をそろえてタイルを置く。
 * タイルは4つの辺（上右下左）の種類で決まる。0家 1森 2道。同じタイルの同じ種類は、全部つながっている。
 * 家と森が向かい合わせに2本ずつ交わる1種類は、絵にできないので使わない → 23種類×2枚。最初に1枚を真ん中に置く。
 * 閉じた（どの端もとなりか地図の外で止まった）つながりは、2枚以上なら 枚数×単価 を、閉じた人がもらう。 */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#include <math.h>
#include <time.h>
typedef uint64_t u64;
static u64 rs = 88172645463325252ULL;
static inline u64 rnd(void) { rs ^= rs << 13; rs ^= rs >> 7; rs ^= rs << 17; return rs; }
static inline int rn(int n) { return (int)(((rnd() >> 32) * (u64)n) >> 32); }
static int KIND[24], NK, VALUE[3] = { 3, 2, 1 }, N = 6;           /* タイル = 上+右*3+下*9+左*27 */
static int E4[81][4], ROT[81], CANON[81];
static void init(void) {
  for (int t = 0; t < 81; t++) { int x = t; for (int d = 0; d < 4; d++) E4[t][d] = x % 3, x /= 3; }
  for (int t = 0; t < 81; t++) { int *e = E4[t]; ROT[t] = e[3] + e[0] * 3 + e[1] * 9 + e[2] * 27; }     /* 右へ90度 */
  for (int t = 0; t < 81; t++) { int m = t, x = t; for (int i = 0; i < 3; i++) { x = ROT[x]; if (x < m) m = x; } CANON[t] = m; }
  int bad = CANON[0 + 1 * 3 + 0 * 9 + 1 * 27];
  for (int t = 0; t < 81; t++) if (CANON[t] == t && t != bad) KIND[NK++] = t;
}
typedef struct { int8_t b[64]; int8_t deck[48]; int nd; int8_t mk[3]; int score[4]; int turn, np, left; } St;   /* left: 空きマス */
static const int DR[4] = { -1, 0, 1, 0 }, DC[4] = { 0, 1, 0, -1 };
static inline int nb(int s, int d) { int r = s / N + DR[d], c = s % N + DC[d]; return r < 0 || r >= N || c < 0 || c >= N ? -1 : r * N + c; }
static int fits(const St *S, int s, int t) { int any = 0; for (int d = 0; d < 4; d++) { int q = nb(s, d); if (q >= 0 && S->b[q] >= 0) { any = 1; if (E4[S->b[q]][(d + 2) & 3] != E4[t][d]) return 0; } } return any; }
/* マス s の種類 k のつながりをたどる。枚数を返し、開いている端の数を *open に入れる */
static int trace(const St *S, int s, int k, int *open) {
  int st[64], n = 0, i = 0; u64 seen = 1ULL << s; st[n++] = s; *open = 0;
  while (i < n) { int c = st[i++]; for (int d = 0; d < 4; d++) if (E4[S->b[c]][d] == k) { int q = nb(c, d); if (q < 0) continue; if (S->b[q] < 0) { ++*open; continue; } if (!(seen >> q & 1)) seen |= 1ULL << q, st[n++] = q; } }
  return n;
}
/* 置いたときにもらえる点 */
static int gain(St *S, int s, int t) { S->b[s] = t; int g = 0; for (int k = 0; k < 3; k++) { int has = 0; for (int d = 0; d < 4; d++) has |= E4[t][d] == k; if (!has) continue; int o, n = trace(S, s, k, &o); if (!o && n > 1) g += n * VALUE[k]; } S->b[s] = -1; return g; }
typedef struct { int8_t m, s, t; } Mv;
static int moves(const St *S, Mv *o) {
  int n = 0; for (int i = 0; i < 3; i++) { int t = S->mk[i]; if (t < 0) continue; int dup = 0; for (int j = 0; j < i; j++) if (S->mk[j] == t) dup = 1; if (dup) continue;
    int x = t; for (int r = 0; r < 4; r++, x = ROT[x]) { if (r && x == t) break; for (int s = 0; s < N * N; s++) if (S->b[s] < 0 && fits(S, s, x)) o[n++] = (Mv){ i, s, x }; } }
  return n;
}
static void refill(St *S) { for (int i = 0; i < 3; i++) if (S->mk[i] < 0 && S->nd) S->mk[i] = S->deck[--S->nd]; }
/* 3枚とも置けないときは、3枚を捨てて引き直す。置けるものが無くなれば 0 */
static int ready(St *S) { Mv m[600]; for (;;) { if (!S->left) return 0; if (moves(S, m)) return 1; if (!S->nd) return 0; S->mk[0] = S->mk[1] = S->mk[2] = -1; refill(S); } }
static void deal(St *S, int np) {
  memset(S, 0, sizeof *S); memset(S->b, -1, sizeof S->b); S->np = np; int n = 0; for (int i = 0; i < NK; i++) S->deck[n++] = KIND[i], S->deck[n++] = KIND[i];
  for (int i = n - 1; i > 0; i--) { int j = rn(i + 1); int8_t x = S->deck[i]; S->deck[i] = S->deck[j]; S->deck[j] = x; }
  S->nd = n; S->b[(N / 2) * N + N / 2] = S->deck[--S->nd]; S->left = N * N - 1; S->mk[0] = S->mk[1] = S->mk[2] = -1; refill(S);
}
static int put(St *S, Mv m) { int g = gain(S, m.s, m.t); S->b[m.s] = m.t; S->mk[m.m] = -1; S->left--; S->score[S->turn] += g; S->turn = (S->turn + 1) % S->np; refill(S); return g; }
/* 次の人が、見えている札でいちばん取れる点。引いてくる1枚は、残りの種類の平均で見る */
static int bestgain(St *S) { Mv m[600]; int n = moves(S, m), b = 0; for (int i = 0; i < n; i++) { int g = gain(S, m[i].s, m[i].t); if (g > b) b = g; } return b; }
/* 打ちかた 0:でたらめ 1:いま取れる点だけ 2:次の人に渡す点を引く（見えている2枚だけ） 3:引いてくる札も平均して引く */
static Mv pick(St *S, int lv, double w) {
  Mv m[600]; int n = moves(S, m); if (!lv) return m[rn(n)]; double bv = -1e9; Mv b = m[0]; int tie = 0;
  for (int i = 0; i < n; i++) {
    double v = gain(S, m[i].s, m[i].t);
    if (lv >= 2) { St T = *S; T.b[m[i].s] = m[i].t; T.mk[m[i].m] = -1; if (lv == 2) v -= w * bestgain(&T); else { double a = 0; int c = 0; for (int k = 0; k < 6 && S->nd; k++) { T.mk[m[i].m] = S->deck[rn(S->nd)]; a += bestgain(&T); c++; } v -= w * (c ? a / c : bestgain(&T)); } }
    if (v > bv + 1e-9) bv = v, b = m[i], tie = 1; else if (v > bv - 1e-9 && rn(++tie) == 0) b = m[i];
  }
  return b;
}
