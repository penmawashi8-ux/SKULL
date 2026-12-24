#include "machi.h"
/* ./machinami 種 測る中身 秒 引数…   sum.py が足し合わせる。出力は「名前 数 数 …」 */
static double WT[4]; static int LV[4];
static int play(St *S, int np, int first) { deal(S, np); S->turn = first; int n = 0; while (ready(S)) { int a = S->turn; put(S, pick(S, LV[a], WT[a])); n++; } return n; }
int main(int ac, char **av) {
  rs += (u64)atoi(av[1]) * 0x9E3779B97F4A7C15ULL; for (int i = 0; i < 20; i++) rnd(); init(); const char *c = av[2]; double lim = atof(av[3]); clock_t t0 = clock(); St S;
#define GO ((double)(clock() - t0) / CLOCKS_PER_SEC < lim)
#define A(i, d) (ac > i ? atof(av[i]) : d)
  if (!strcmp(c, "duel")) {        /* 強さa 重みa 強さb 重みb 大きさ */
    LV[0] = A(4, 2); WT[0] = A(5, 1); LV[1] = A(6, 1); WT[1] = A(7, 1); N = A(8, 6); long n = 0, w = 0, l = 0; double a = 0, b = 0; while (GO) { play(&S, 2, n & 1); n++; w += S.score[0] > S.score[1]; l += S.score[0] < S.score[1]; a += S.score[0]; b += S.score[1]; }
    printf("duel:%s:%s:%s:%s:%s %ld %ld %ld %.0f %.0f\n", av[4], av[5], av[6], av[7], av[8], n, w, l, a, b);
  } else if (!strcmp(c, "seat")) { /* 人数 大きさ: 置く順番ごとの1位の数（同点は分ける）と点 */
    int np = A(4, 2); N = A(5, 6); for (int i = 0; i < 4; i++) LV[i] = 2, WT[i] = 1; long n = 0; double w[4] = { 0 }, s[4] = { 0 }, hole = 0; while (GO) { play(&S, np, 0); n++; int m = 0, k = 0; for (int i = 0; i < np; i++) if (S.score[i] > m) m = S.score[i]; for (int i = 0; i < np; i++) k += S.score[i] == m; for (int i = 0; i < np; i++) w[i] += (S.score[i] == m) / (double)k, s[i] += S.score[i]; hole += S.left; }
    printf("seat:%d:%d %ld", np, N, n); for (int i = 0; i < np; i++) printf(" %.1f %.0f", w[i], s[i]); printf(" %.0f\n", hole);
  } else if (!strcmp(c, "what")) { /* 閉じたものの内訳と、あと1枚の形が次の人に閉じられる割合 */
    N = 6; double cnt[3] = { 0 }, tl[3] = { 0 }, big[3] = { 0 }; long own = 0, all = 0, n = 0, one = 0, oneg = 0, none = 0, noneg = 0; double lost = 0;
    while (GO) { deal(&S, 2); S.turn = n & 1; int8_t who[64]; memset(who, -1, sizeof who); n++;
      while (ready(&S)) { int a = S.turn; int left = 0;   /* いま、あと1枚で閉じる形があるか */
        for (int s = 0; s < N * N && !left; s++) if (S.b[s] >= 0) for (int k = 0; k < 3; k++) { int has = 0; for (int d = 0; d < 4; d++) has |= E4[S.b[s]][d] == k; if (!has) continue;
          int st[64], m = 0, i = 0, f = -1, ok = 1; u64 seen = 1ULL << s; st[m++] = s; while (i < m) { int q0 = st[i++]; for (int d = 0; d < 4; d++) if (E4[S.b[q0]][d] == k) { int q = nb(q0, d); if (q < 0) continue; if (S.b[q] < 0) { if (f < 0) f = q; else if (f != q) ok = 0; } else if (!(seen >> q & 1)) seen |= 1ULL << q, st[m++] = q; } }
          if (f >= 0 && ok) left = 1; }
        int bg = bestgain(&S); if (left) one++, oneg += bg > 0, lost += bg; else none++, noneg += bg > 0;
        Mv x = pick(&S, 2, 1); St T = S; T.b[x.s] = x.t; for (int k = 0; k < 3; k++) { int has = 0; for (int d = 0; d < 4; d++) has |= E4[x.t][d] == k; if (!has) continue; int o, m = trace(&T, x.s, k, &o); if (!o && m > 1) { cnt[k]++; tl[k] += m; if (m > big[k]) big[k] = m; int st[64], c2 = 0, i = 0; u64 seen = 1ULL << x.s; st[c2++] = x.s; while (i < c2) { int q0 = st[i++]; for (int d = 0; d < 4; d++) if (E4[T.b[q0]][d] == k) { int q = nb(q0, d); if (q >= 0 && T.b[q] >= 0 && !(seen >> q & 1)) seen |= 1ULL << q, st[c2++] = q; } if (q0 != x.s) { all++; own += who[q0] == a; } } } }
        who[x.s] = a; put(&S, x); } }
    printf("what %ld %.0f %.0f %.0f %.0f %.0f %.0f %ld %ld %ld %ld %ld %ld %.0f\n", n, cnt[0], tl[0], cnt[1], tl[1], cnt[2], tl[2], own, all, one, oneg, none, noneg, lost); printf("big %.0f %.0f %.0f\n", big[0], big[1], big[2]);
  }
}
