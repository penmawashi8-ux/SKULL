/* 2048（/play/2048/）を解析する。
 *
 * ゲーム側のルールに合わせてある（public/play/2048/index.html）:
 *   ・盤は 3x3 / 4x4（初期設定）/ 5x5
 *   ・新しい札は 90% で 2、10% で 4（「4は出てこない」を入れると必ず2）
 *   ・開始時に2枚置く。動かせる向きが無くなったら終わり
 *   ・1手で同じ札が2回以上合体することはない（合体した札はその手ではもう合体しない）
 *
 * できること:
 *   play  N 盤サイズ 回数 乱数の種 [only2]   … 先読みAIで遊ばせて結果を出す
 *   max2  辺の長さ                           … 小さい盤で到達できる最大の札を全探索
 *
 * ビルド: gcc -O2 -o a2048 a2048.c -lm
 */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <stdint.h>

#define MAXN 5
static int N;          /* 辺の長さ */
static int NC;         /* マス数 */
static int ONLY2 = 0;  /* 1 なら 4 は出てこない */

typedef struct { unsigned char c[MAXN * MAXN]; } Board;   /* 指数。0 は空 */

static uint64_t rng_s;
static double rnd(void) {            /* xorshift64* */
    rng_s ^= rng_s >> 12; rng_s ^= rng_s << 25; rng_s ^= rng_s >> 27;
    return (double)((rng_s * 2685821657736338717ULL) >> 11) / 9007199254740992.0;
}

/* 1列を左に寄せて合体させる。合体で得た点を返す */
static long slide_line(unsigned char *v) {
    unsigned char t[MAXN]; int n = 0; long gained = 0;
    for (int i = 0; i < N; i++) if (v[i]) t[n++] = v[i];
    unsigned char o[MAXN]; int m = 0;
    for (int i = 0; i < n; ) {
        if (i + 1 < n && t[i] == t[i + 1]) {
            o[m++] = t[i] + 1; gained += 1L << (t[i] + 1); i += 2;
        } else o[m++] = t[i++];
    }
    for (int i = 0; i < N; i++) v[i] = i < m ? o[i] : 0;
    return gained;
}

/* dir: 0=左 1=右 2=上 3=下。動いたら1を返し、gained に得点を足す */
static int move_board(Board *b, int dir, long *gained) {
    Board before = *b; long g = 0; unsigned char line[MAXN];
    for (int k = 0; k < N; k++) {
        for (int i = 0; i < N; i++) {
            int idx;
            switch (dir) {
                case 0: idx = k * N + i; break;
                case 1: idx = k * N + (N - 1 - i); break;
                case 2: idx = i * N + k; break;
                default: idx = (N - 1 - i) * N + k;
            }
            line[i] = b->c[idx];
        }
        g += slide_line(line);
        for (int i = 0; i < N; i++) {
            int idx;
            switch (dir) {
                case 0: idx = k * N + i; break;
                case 1: idx = k * N + (N - 1 - i); break;
                case 2: idx = i * N + k; break;
                default: idx = (N - 1 - i) * N + k;
            }
            b->c[idx] = line[i];
        }
    }
    if (memcmp(&before, b, sizeof(Board)) == 0) return 0;
    *gained += g;
    return 1;
}

static int empties(const Board *b, int *out) {
    int n = 0;
    for (int i = 0; i < NC; i++) if (!b->c[i]) out[n++] = i;
    return n;
}

/* ---------------------------------------------------------------- 評価 */
/* 「大きい札を一方の隅に寄せ、そこから蛇行して小さくなる」形を良しとする。
 * 空きマスの多さと、隣り合う札の近さも見る。重みは4x4で何度か試して決めた。 */
static double PROB_CUT = 1e-3;
static int DEPTH = 3;
static double WSNAKE[MAXN * MAXN];

static void init_weights(void) {
    double w = 1.0;
    for (int r = 0; r < N; r++) {
        for (int i = 0; i < N; i++) {
            int c = (r % 2 == 0) ? i : (N - 1 - i);
            WSNAKE[r * N + c] = w;
            w /= 3.6;
        }
    }
}

static double eval_board(const Board *b) {
    double s = 0, smooth = 0; int empty = 0, mx = 0;
    for (int i = 0; i < NC; i++) {
        int e = b->c[i];
        if (!e) { empty++; continue; }
        if (e > mx) mx = e;
        s += WSNAKE[i] * (double)(1L << e);
    }
    for (int r = 0; r < N; r++)
        for (int c = 0; c < N; c++) {
            int e = b->c[r * N + c]; if (!e) continue;
            if (c + 1 < N && b->c[r * N + c + 1])
                smooth -= fabs((double)e - b->c[r * N + c + 1]);
            if (r + 1 < N && b->c[(r + 1) * N + c])
                smooth -= fabs((double)e - b->c[(r + 1) * N + c]);
        }
    return s + 270.0 * empty * (1L << mx) / 2048.0 + 60.0 * smooth;
}

/* ------------------------------------------------------- expectimax */
static double expect_node(Board *b, int depth, double prob);

static double move_node(Board *b, int depth, double prob) {
    if (depth <= 0 || prob < PROB_CUT) return eval_board(b);
    double best = -1e18; int any = 0;
    for (int d = 0; d < 4; d++) {
        Board nb = *b; long g = 0;
        if (!move_board(&nb, d, &g)) continue;
        any = 1;
        double v = g * 0.0 + expect_node(&nb, depth - 1, prob);
        if (v > best) best = v;
    }
    return any ? best : -1e17;
}

static double expect_node(Board *b, int depth, double prob) {
    int e[MAXN * MAXN]; int n = empties(b, e);
    if (!n) return eval_board(b);
    double sum = 0;
    double p2 = ONLY2 ? 1.0 : 0.9, p4 = ONLY2 ? 0.0 : 0.1;
    for (int i = 0; i < n; i++) {
        Board nb = *b;
        nb.c[e[i]] = 1;
        sum += p2 / n * move_node(&nb, depth, prob * p2 / n);
        if (p4 > 0) {
            Board nb4 = *b; nb4.c[e[i]] = 2;
            sum += p4 / n * move_node(&nb4, depth, prob * p4 / n);
        }
    }
    return sum;
}

static int pick_move(Board *b, int depth) {
    double best = -1e18; int bd = -1;
    for (int d = 0; d < 4; d++) {
        Board nb = *b; long g = 0;
        if (!move_board(&nb, d, &g)) continue;
        double v = expect_node(&nb, depth - 1, 1.0);
        if (v > best) { best = v; bd = d; }
    }
    return bd;
}

static long g_n4;   /* 出てきた 4 の枚数（点数の式の検算に使う） */
static void spawn(Board *b) {
    int e[MAXN * MAXN]; int n = empties(b, e);
    if (!n) return;
    int i = e[(int)(rnd() * n)];
    if (!ONLY2 && rnd() < 0.1) { b->c[i] = 2; g_n4++; } else b->c[i] = 1;
}

/* ------------------------------------------------- 小さい盤の全探索 */
/* 到達できる最大の札を幅優先で調べる。3x3 以下でしか終わらない */
#define HASHBITS 26
static uint64_t *seen;
static uint64_t key_of(const Board *b) {
    uint64_t h = 1469598103934665603ULL;
    for (int i = 0; i < NC; i++) { h ^= b->c[i]; h *= 1099511628211ULL; }
    return h;
}
static int seen_add(uint64_t k) {
    uint64_t m = (1ULL << HASHBITS) - 1, i = k & m;
    while (seen[i]) { if (seen[i] == k) return 0; i = (i + 1) & m; }
    seen[i] = k; return 1;
}

static int g_best_exp;
static long long g_states;
static Board *queue_a, *queue_b;

static void explore(void) {
    size_t cap = 1 << 22;
    queue_a = malloc(cap * sizeof(Board));
    queue_b = malloc(cap * sizeof(Board));
    seen = calloc(1ULL << HASHBITS, sizeof(uint64_t));
    size_t na = 0;
    Board b; memset(&b, 0, sizeof b);
    /* 開始局面: 2枚置いた全通り */
    for (int i = 0; i < NC; i++)
        for (int j = 0; j < NC; j++) {
            if (i == j) continue;
            for (int vi = 1; vi <= (ONLY2 ? 1 : 2); vi++)
                for (int vj = 1; vj <= (ONLY2 ? 1 : 2); vj++) {
                    Board s; memset(&s, 0, sizeof s);
                    s.c[i] = vi; s.c[j] = vj;
                    if (seen_add(key_of(&s)) && na < cap) queue_a[na++] = s;
                }
        }
    int round = 0;
    while (na) {
        size_t nb = 0;
        for (size_t qi = 0; qi < na; qi++) {
            Board cur = queue_a[qi];
            for (int i = 0; i < NC; i++) if (cur.c[i] > g_best_exp) g_best_exp = cur.c[i];
            for (int d = 0; d < 4; d++) {
                Board mv = cur; long g = 0;
                if (!move_board(&mv, d, &g)) continue;
                int e[MAXN * MAXN]; int ne = empties(&mv, e);
                for (int k = 0; k < ne; k++)
                    for (int v = 1; v <= (ONLY2 ? 1 : 2); v++) {
                        Board s = mv; s.c[e[k]] = v;
                        if (seen_add(key_of(&s))) {
                            if (nb < cap) queue_b[nb++] = s;
                            g_states++;
                        }
                    }
            }
        }
        Board *t = queue_a; queue_a = queue_b; queue_b = t;
        na = nb; round++;
        fprintf(stderr, "  %d手目まで: 局面 %lld、最大 %d\n", round, g_states, 1 << g_best_exp);
        if (round > 200) break;
    }
}


/* ------------------------------------------------- 到達できる最大の札（下限） */
/* 札の出る場所と値も自分で選べる「いちばん運が良い場合」を beam 幅で探す。
 * 見つかった札は必ず作れる（下限）。数え上げの上限と一致すれば、それが最大。 */
typedef struct { Board b; double v; } Cand;
static int cmp_cand(const void *x, const void *y) {
    double a = ((const Cand *)x)->v, c = ((const Cand *)y)->v;
    return a < c ? 1 : (a > c ? -1 : 0);
}
static void beam_search(int width, int steps) {
    seen = calloc(1ULL << HASHBITS, sizeof(uint64_t));
    Cand *cur = malloc(sizeof(Cand) * (size_t)width);
    Cand *nxt = malloc(sizeof(Cand) * (size_t)width * 64);
    size_t nc = 0;
    Board s0; memset(&s0, 0, sizeof s0);
    s0.c[0] = 1; s0.c[1] = 1;
    cur[nc].b = s0; cur[nc].v = eval_board(&s0); nc++;
    int best = 0;
    for (int step = 0; step < steps && nc; step++) {
        size_t nn = 0;
        for (size_t i = 0; i < nc; i++) {
            for (int d = 0; d < 4; d++) {
                Board mv = cur[i].b; long g = 0;
                if (!move_board(&mv, d, &g)) continue;
                for (int k = 0; k < NC; k++) if (mv.c[k] > best) best = mv.c[k];
                int e[MAXN * MAXN]; int ne = empties(&mv, e);
                if (!ne) continue;
                for (int k = 0; k < ne; k++)
                    for (int v = 1; v <= (ONLY2 ? 1 : 2); v++) {
                        Board t = mv; t.c[e[k]] = v;
                        if (nn < (size_t)width * 64) { nxt[nn].b = t; nxt[nn].v = eval_board(&t); nn++; }
                    }
            }
        }
        if (!nn) break;
        qsort(nxt, nn, sizeof(Cand), cmp_cand);
        /* 同じ盤面を beam に何個も入れない（これをしないと beam が潰れる） */
        memset(seen, 0, (1ULL << HASHBITS) * sizeof(uint64_t));
        nc = 0;
        for (size_t i = 0; i < nn && nc < (size_t)width; i++)
            if (seen_add(key_of(&nxt[i].b))) cur[nc++] = nxt[i];
        if (step % 500 == 0) fprintf(stderr, "  %d手: 最大 %d\n", step, 1 << best);
    }
    printf("%dx%d only2=%d  いちばん運が良い場合に作れた最大の札: %d\n", N, N, ONLY2, 1 << best);
}

int main(int argc, char **argv) {
    if (argc < 2) { fprintf(stderr, "usage: a2048 play N games seed [only2] | a2048 max2 N [only2]\n"); return 1; }
    if (!strcmp(argv[1], "beam")) {
        N = atoi(argv[2]); NC = N * N; ONLY2 = argc > 3 ? atoi(argv[3]) : 0;
        init_weights();
        beam_search(argc > 4 ? atoi(argv[4]) : 400, argc > 5 ? atoi(argv[5]) : 100000);
        return 0;
    }
    if (!strcmp(argv[1], "max2")) {
        N = atoi(argv[2]); NC = N * N; ONLY2 = argc > 3 ? atoi(argv[3]) : 0;
        explore();
        printf("%dx%d only2=%d  到達できた最大の札 %d  数えた局面 %lld\n",
               N, N, ONLY2, 1 << g_best_exp, g_states);
        return 0;
    }
    N = atoi(argv[2]); NC = N * N;
    int games = atoi(argv[3]);
    rng_s = strtoull(argv[4], NULL, 10) | 1;
    ONLY2 = argc > 5 ? atoi(argv[5]) : 0;
    init_weights();
    if (argc > 6) DEPTH = atoi(argv[6]);
    else DEPTH = (N == 3) ? 4 : (N == 4 ? 3 : 2);
    if (argc > 7) PROB_CUT = atof(argv[7]);
    int depth = DEPTH;
    for (int gi = 0; gi < games; gi++) {
        Board b; memset(&b, 0, sizeof b);
        g_n4 = 0;                    /* 最初の2枚も数える（点数の式の検算に効く） */
        spawn(&b); spawn(&b);
        long score = 0; int moves = 0;
        while (1) {
            int d = pick_move(&b, depth);
            if (d < 0) break;
            long g = 0; move_board(&b, d, &g);
            score += g; moves++;
            spawn(&b);
        }
        int mx = 0; long sumv = 0, formula = 0;
        for (int i = 0; i < NC; i++) {
            int e = b.c[i]; if (!e) continue;
            if (e > mx) mx = e;
            sumv += 1L << e;
            formula += (1L << e) * (long)(e - 1);
        }
        printf("%d %ld %d %ld %ld %ld\n", 1 << mx, score, moves, sumv, formula, g_n4);
        fflush(stdout);
    }
    return 0;
}
