// おばけ合戦（ガイスターと同じ決まり）の「最後の4個」を、正体が隠れたまま解く。
//
// 両者とも青1・赤1の2個だけ。ここから先は次に取られた1個で必ず終わる。
//   青を取る → 取った側の勝ち（青を取りつくした）
//   赤を取る → 取った側の負け（赤を取りつくした）
//   青が相手側のすみにいて手番 → 外へ出て勝ち
//
// 局面はいつも「手番の人から見た向き」で持つ。手番が移るたびに盤を180度まわす。
//   a0<a1 … 手番の2個   b0<b1 … 相手の2個
//   p … a0 が青である確率（相手から見た見込み）
//   q … b0 が青である確率（手番の人から見た見込み）
// V(局面,p,q) = 手番の人の損得（勝ち+1・引き分け0・負け-1）の、双方最善での値。
//
// 手番の人は自分の正体を知っているので、正体ごとに手の割合を変えられる。
// 相手はその手を見て見込みを更新する。どんな更新のしかたも
// 「平均すると元の p」になるので、最善の値は
//   V(p,q) = 「どれかの手を必ず選んだときの値の最大」を p について凹にしたもの
// になる（Cav_p max_手 [-V(次の局面)]）。相手番のときの凸化は符号の反転で済む。
//
// p,q は 0/(G-1) … (G-1)/(G-1) の格子で持つ。
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <pthread.h>

static int W, H, N, G, GG, PN;
static int pa[1300], pb[1300], pid[64][64];
static float *cur, *nxt;
static int NT = 4;

static void setup(int w, int h, int g)
{
    W = w; H = h; N = w * h; G = g; GG = g * g; PN = 0;
    for (int i = 0; i < N; i++) for (int j = i + 1; j < N; j++) {
        pid[i][j] = pid[j][i] = PN; pa[PN] = i; pb[PN] = j; PN++;
    }
}
static size_t sid(int A, int B) { return (size_t)A * PN + B; }
static int valid(int A, int B)
{
    return pa[A] != pa[B] && pa[A] != pb[B] && pb[A] != pa[B] && pb[A] != pb[B];
}
// 手番の人は行0側から行H-1側へ攻める。相手側のすみ＝行H-1の両はし。
static int is_exit(int c) { return c == (H - 1) * W || c == H * W - 1; }
static int nbr(int c, int d)
{
    int r = c / W, k = c % W;
    if (d == 0) return r + 1 < H ? c + W : -1;
    if (d == 1) return r > 0 ? c - W : -1;
    if (d == 2) return k > 0 ? c - 1 : -1;
    return k + 1 < W ? c + 1 : -1;
}
// 1手ぶん進めた値を f[p*G+q] に入れる。cap: 取った相手（0/1）、なければ-1
static int apply(int A, int B, int who, int d, int *A2, int *B2, int *rev, int *cap)
{
    int m = who ? pb[A] : pa[A], o = who ? pa[A] : pb[A];
    int t = nbr(m, d);
    if (t < 0 || t == o) return 0;
    *cap = t == pa[B] ? 0 : t == pb[B] ? 1 : -1;
    if (*cap >= 0) return 1;
    // まわしたあとは相手が手番。並び順は逆になる
    *A2 = pid[N - 1 - pa[B]][N - 1 - pb[B]];
    *B2 = pid[N - 1 - t][N - 1 - o];
    // 動かしたあとも元の a0 が小さいほうのままなら *rev=1（回転で逆順になる）
    int a0 = who ? o : t, a1 = who ? t : o;
    *rev = a0 < a1;
    return 1;
}
static void move_val(const float *V, int A, int B, int who, int d, float *f, int *ok)
{
    int A2, B2, rev, cap;
    *ok = apply(A, B, who, d, &A2, &B2, &rev, &cap);
    if (!*ok) return;
    int g1 = G - 1;
    if (cap >= 0) {
        for (int p = 0; p < G; p++) for (int q = 0; q < G; q++) {
            float qq = (float)(cap ? g1 - q : q) / g1;
            f[p * G + q] = 2 * qq - 1;
        }
        return;
    }
    const float *v = V + sid(A2, B2) * GG;
    // 次の手番の「小さいほう」は元の b1。青の確率は 1-q
    for (int p = 0; p < G; p++) {
        int p2 = rev ? g1 - p : p;
        for (int q = 0; q < G; q++) f[p * G + q] = -v[(g1 - q) * G + p2];
    }
}
static void envelope(const float *V, int A, int B, float *best)
{
    float f[128 * 128];
    int ok, g1 = G - 1;
    for (int i = 0; i < GG; i++) best[i] = -9;
    for (int w = 0; w < 2; w++) for (int d = 0; d < 4; d++) {
        move_val(V, A, B, w, d, f, &ok);
        if (ok) for (int i = 0; i < GG; i++) if (f[i] > best[i]) best[i] = f[i];
    }
    if (is_exit(pa[A])) for (int q = 0; q < G; q++) best[g1 * G + q] = 1;
    if (is_exit(pb[A])) for (int q = 0; q < G; q++) best[q] = 1;
}
static void cav(const float *best, float *out)
{
    int st[128];
    for (int q = 0; q < G; q++) {
        int n = 0;
        for (int p = 0; p < G; p++) {
            while (n >= 2) {
                int i = st[n - 2], j = st[n - 1];
                double yi = best[i * G + q], yj = best[j * G + q], yp = best[p * G + q];
                if ((yj - yi) * (p - i) <= (yp - yi) * (j - i)) n--; else break;
            }
            st[n++] = p;
        }
        for (int k = 0; k + 1 < n; k++) {
            int i = st[k], j = st[k + 1];
            double yi = best[i * G + q], yj = best[j * G + q];
            for (int p = i; p <= j; p++) out[p * G + q] = yi + (yj - yi) * (p - i) / (j - i);
        }
    }
}
typedef struct { int id; double diff; } Job;
static void *work(void *x)
{
    Job *J = x; J->diff = 0;
    float best[128 * 128];
    for (int A = J->id; A < PN; A += NT) for (int B = 0; B < PN; B++) {
        if (!valid(A, B)) continue;
        float *o = nxt + sid(A, B) * GG, *c = cur + sid(A, B) * GG;
        envelope(cur, A, B, best);
        cav(best, o);
        for (int i = 0; i < GG; i++) { double e = fabs(o[i] - c[i]); if (e > J->diff) J->diff = e; }
    }
    return 0;
}
static double sweep(void)
{
    pthread_t t[16]; Job j[16]; double d = 0;
    for (int i = 0; i < NT; i++) { j[i].id = i; pthread_create(t + i, 0, work, j + i); }
    for (int i = 0; i < NT; i++) { pthread_join(t[i], 0); if (j[i].diff > d) d = j[i].diff; }
    float *x = cur; cur = nxt; nxt = x;
    return d;
}
static void fill(float v)
{
    size_t n = (size_t)PN * PN * GG;
    for (size_t i = 0; i < n; i++) cur[i] = v;
}
static void alloc(void)
{
    size_t n = (size_t)PN * PN * GG * sizeof(float);
    cur = malloc(n); nxt = malloc(n);
    if (!cur || !nxt) { puts("メモリ不足"); exit(1); }
    memset(nxt, 0, n);
}
// 正体の決め方も本人が選ぶ。p の最大と q の最小のつりあい
static void saddle(const float *v, double *lo, double *hi, int *bp, int *bq)
{
    *lo = -9; *hi = 9;
    for (int p = 0; p < G; p++) { double m = 9; for (int q = 0; q < G; q++) if (v[p*G+q] < m) m = v[p*G+q]; if (m > *lo + 1e-6) { *lo = m; *bp = p; } }
    for (int q = 0; q < G; q++) { double m = -9; for (int p = 0; p < G; p++) if (v[p*G+q] > m) m = v[p*G+q]; if (m < *hi - 1e-6) { *hi = m; *bq = q; } }
}
// 打ち切りの仮定に頼らない挟み撃ち。
// 偶数手先で「手番の人の負け」とみなして解いた値は、続けた場合の値より必ず低く、
// 「勝ち」とみなした値は必ず高い。両方が一致した局面は、手数の上限なしでの答え。
static void bound(int T)
{
    size_t n = (size_t)PN * PN * GG;
    alloc();
    float *lo;
    fill(-1); int t; double d = 9, d0;
    for (t = 0; t < T; t += 2) { d0 = sweep(); d = sweep(); if (d0 < 1e-6 && d < 1e-6) break; }
    lo = cur; cur = malloc(n * sizeof(float));
    if (!cur) { puts("メモリ不足"); exit(1); }
    fill(1);
    for (int u = 0; u < T; u += 2) { d0 = sweep(); d = sweep(); if (d0 < 1e-6 && d < 1e-6) break; }
    long pos = 0, tight = 0, all = 0, alltight = 0, sg[3] = {0}, mixed = 0, h[6] = {0};
    long open[4] = {0}, luck = 0, cmp[3] = {0}; double gapmax = 0;
    int m = (G - 1) / 2, g1 = G - 1;
    for (int A = 0; A < PN; A++) for (int B = 0; B < PN; B++) if (valid(A, B)) {
        float *l = lo + sid(A, B) * GG, *u = cur + sid(A, B) * GG;
        pos++;
        for (int i = 0; i < GG; i++) { all++; double g = u[i] - l[i]; if (g < 1e-3) alltight++; if (g > gapmax) gapmax = g; }
        double x = l[m * G + m], y = u[m * G + m];
        int ci[4] = {0, g1, g1 * G, g1 * G + g1}; double avg = 0;
        for (int k = 0; k < 4; k++) {
            double a = l[ci[k]], b = u[ci[k]];
            if (b - a > 1e-3) a = b = 0;
            open[a > .5 ? 0 : a < -.5 ? 2 : 1]++; avg += a / 4;
        }
        if (y - x < 1e-3) {
            tight++; double z = (x + y) / 2;
            sg[z > 1e-3 ? 0 : z < -1e-3 ? 2 : 1]++;
            double fr = fabs(z - rint(z)); if (fr > 1e-3) mixed++;
            cmp[z > avg + 1e-3 ? 0 : z < avg - 1e-3 ? 2 : 1]++;
        } else { luck++; if (x > -1e-3 && y > 1e-3) h[0]++; else if (y < 1e-3 && x < -1e-3) h[1]++; else h[2]++; }
    }
    printf("局面 %ld  上下一致(見込み半々) %ld  全見込みで一致 %ld/%ld  最大のすき間 %.4f\n", pos, tight, alltight, all, gapmax);
    printf("半々: 手番有利 %ld 五分 %ld 手番不利 %ld  端数の値 %ld\n", sg[0], sg[1], sg[2], mixed);
    printf("未一致 %ld: 下限0以上 %ld 上限0以下 %ld 0をまたぐ %ld\n", luck, h[0], h[1], h[2]);
    printf("正体が見えているとき: 手番勝ち %ld 決着なし %ld 手番負け %ld\n", open[0], open[1], open[2]);
    printf("隠すと手番の人は: 得 %ld 同じ %ld 損 %ld\n", cmp[0], cmp[1], cmp[2]);
    int s0 = (W - 1) / 2, A = pid[s0][s0 + 1], B = pid[N - 1 - s0][N - 2 - s0], bp = 0, bq = 0; double a, b;
    saddle(lo + sid(A, B) * GG, &a, &b, &bp, &bq); printf("開始局面 下から %.4f〜%.4f ", a, b);
    saddle(cur + sid(A, B) * GG, &a, &b, &bp, &bq); printf("上から %.4f〜%.4f\n", a, b);
}
// 「すみの1歩手前にいるおばけ」が赤である割合を変えると、値がどう動くか。
// 対象: 手番の1個がすみのとなりにいて、すみは空き。相手の1個だけがそのすみに手が届く。
// もう1個の自分は、すみから離れている（青でも走りきれない）。
static void bluff(int T)
{
    alloc(); fill(0);
    for (int t = 0; t < T; t++) sweep();
    double s[128] = {0}; long n = 0, flat = 0, top[128] = {0}; int g1 = G - 1, m = g1 / 2;
    for (int A = 0; A < PN; A++) for (int B = 0; B < PN; B++) if (valid(A, B)) for (int w = 0; w < 2; w++) {
        int run = w ? pb[A] : pa[A], oth = w ? pa[A] : pb[A], ex = -1, hit = 0;
        for (int d = 0; d < 4; d++) { int t = nbr(run, d); if (t >= 0 && is_exit(t)) ex = t; }
        if (ex < 0 || oth / W > 1 || is_exit(run) || oth == ex || pa[B] == ex || pb[B] == ex) continue;
        for (int d = 0; d < 4; d++) { int t = nbr(ex, d); if (t == pa[B] || t == pb[B]) hit++; }
        if (hit != 1) continue;
        int now = 0;                             // いますぐ取れる・取られる形は別の話なので外す
        for (int d = 0; d < 4; d++) { int t = nbr(run, d), u = nbr(oth, d); if (t == pa[B] || t == pb[B] || u == pa[B] || u == pb[B]) now = 1; }
        if (now) continue;
        float *x = cur + sid(A, B) * GG; n++; double mx = -9, mn = 9; int k = 0;
        for (int r = 0; r < G; r++) {              // r/(G-1) = 走るほうが赤の割合
            double z = x[(w ? r : g1 - r) * G + m]; s[r] += z;
            if (z > mx + 1e-4) { mx = z; k = r; }
            if (z < mn) mn = z;
        }
        if (mx - mn < 1e-3) flat++; else top[k]++;
    }
    printf("%d手 対象 %ld局面\n赤の割合", T, n);
    for (int r = 0; r < G; r++) printf(" %d/%d", r, g1);
    printf("\n平均の値"); for (int r = 0; r < G; r++) printf(" %.4f", s[r] / n);
    printf("\n最大になった局面数"); for (int r = 0; r < G; r++) printf(" %ld", top[r]);
    printf("\n割合を変えても値が同じ %ld局面\n", flat);
}
// T手で引き分け、という決まりでの全局面のまとめ。
// 4つの「見えかた」で手番の人の平均の値をくらべる（見込みはどれも半々から）。
static void stats(int T)
{
    alloc(); fill(0);
    for (int t = 0; t < T; t++) sweep();
    int m = (G - 1) / 2, g1 = G - 1; long n = 0;
    double s[4] = {0}; long win[4] = {0}, draw[4] = {0};
    for (int A = 0; A < PN; A++) for (int B = 0; B < PN; B++) if (valid(A, B)) {
        float *x = cur + sid(A, B) * GG; n++;
        double k[4] = { x[m*G+m], (x[m*G] + x[m*G+g1]) / 2, (x[m] + x[g1*G+m]) / 2,
                        (x[0] + x[g1] + x[g1*G] + x[g1*G+g1]) / 4 };
        for (int i = 0; i < 4; i++) { s[i] += k[i]; if (k[i] > 1e-3) win[i]++; else if (k[i] > -1e-3) draw[i]++; }
    }
    const char *nm[4] = {"両方かくれている", "手番だけ相手が見える", "相手だけ手番が見える", "両方見えている"};
    for (int i = 0; i < 4; i++)
        printf("%s 平均 %+.4f  手番有利 %ld 五分 %ld 手番不利 %ld\n", nm[i], s[i] / n, win[i], draw[i], n - win[i] - draw[i]);
    int s0 = (W - 1) / 2; float *x = cur + sid(pid[s0][s0 + 1], pid[N - 1 - s0][N - 2 - s0]) * GG;
    printf("開始局面 両方かくれ %.4f  手番だけ見える %.4f %.4f  相手だけ見える %.4f %.4f  両方見える %.0f %.0f %.0f %.0f\n",
        x[m*G+m], x[m*G], x[m*G+g1], x[m], x[g1*G+m], x[0], x[g1], x[g1*G], x[g1*G+g1]);
}
int main(int c, char **v)
{
    if (c >= 6 && !strcmp(v[1], "bluff")) { setup(atoi(v[2]), atoi(v[3]), atoi(v[4])); bluff(atoi(v[5])); return 0; }
    if (c >= 6 && !strcmp(v[1], "stats")) { setup(atoi(v[2]), atoi(v[3]), atoi(v[4])); stats(atoi(v[5])); return 0; }
    if (c >= 6 && !strcmp(v[1], "bound")) { setup(atoi(v[2]), atoi(v[3]), atoi(v[4])); bound(atoi(v[5])); return 0; }
    if (c < 6) { puts("obake solve W H G T [初期値]\nobake vals W H G T < 'a0 a1 b0 b1 p q'"); return 1; }
    setup(atoi(v[2]), atoi(v[3]), atoi(v[4]));
    int T = atoi(v[5]); double init = c > 6 ? atof(v[6]) : 0;
    alloc(); fill(init);
    int quiet = !strcmp(v[1], "vals");
    double d = 0; int t;
    int sA = pid[(W - 1) / 2][(W - 1) / 2 + 1];
    int sB = pid[N - 1 - (W - 1) / 2][N - 1 - (W - 1) / 2 - 1];
    for (t = 1; t <= T; t++) {
        d = sweep();
        if (!quiet && (t % 10 == 0 || t <= 4 || t == T)) {
            double lo, hi; int bp = 0, bq = 0; saddle(cur + sid(sA, sB) * GG, &lo, &hi, &bp, &bq);
            printf("%3d手  最大変化 %.5f  開始局面 %.4f〜%.4f (p=%d/%d q=%d/%d)\n", t, d, lo, hi, bp, G-1, bq, G-1);
            fflush(stdout);
        }
        if (d < 1e-6) break;
    }
    if (quiet) {
        int a, b, e, f; double p, q;
        while (scanf("%d %d %d %d %lf %lf", &a, &b, &e, &f, &p, &q) == 6)
            printf("%.6f\n", cur[sid(pid[a][b], pid[e][f]) * GG + (int)(p*(G-1)+.5) * G + (int)(q*(G-1)+.5)]);
    }
    return 0;
}
