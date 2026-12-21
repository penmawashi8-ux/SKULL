/* ボドゲ広場のスパイダーの解析。
 *
 * ルールは実装 (hub/public/play/spider/index.html) に合わせてある。
 *   * 104枚（マーク1種なら8組、2種なら各4組、4種なら各2組）
 *   * 10列に 6,6,6,6,5,5,5,5,5,5 枚＝54枚。各列のいちばん上の1枚だけ表
 *   * 残り50枚は、10枚ずつ5回まとめて配る。空いている列があると配れない
 *   * 動かせるのは「同じマークで1つずつ下がる、ひとつながり」だけ
 *   * 置けるのは「1つ上の札の上」。置くときだけはマークを問わない
 *   * 空いた列には何でも置ける
 *   * 同じマークで K から A まで13枚そろうと、その13枚は盤から消える。8組で勝ち
 *   * のぞき見（当サイト独自）は、その列のいちばん上の伏せ札を1枚、表にする。3回まで
 *
 * のぞき見は「見えるだけ」ではない。表になった札は、その上の札とひとつながりに
 * なっていれば一緒に動かせるようになる（isRun が伏せ札で止まるため）。
 * だから解析でもちゃんと手の一つとして扱う。
 *
 * 崩す手順が見つかれば「崩せる」と確実に言える。見つからなかった場合は
 * 「この探索では見つからなかった」までしか言えない。結果はその区別をつけて出す。
 *
 * 使い方:
 *   ./sp solve N seed [suits] [peek] [cap]   N回配って、手順が見つかった割合
 *   ./sp stats N seed [suits]                配りそのものの性質
 *   ./sp check                               検算
 */

#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>

#define NCOL 10
#define NTAB 54
#define NSTK 50
#define NROW 5
#define MAXUP 104

static inline int suit_of(int c) { return c / 13; }
static inline int rank_of(int c) { return c % 13; }

static uint64_t rs[2];
static void seed_rng(uint64_t s) {
    rs[0] = s ? s : 88172645463325252ULL;
    rs[1] = s * 6364136223846793005ULL + 1442695040888963407ULL;
    if (!rs[1]) rs[1] = 1;
    for (int i = 0; i < 20; i++) {
        uint64_t x = rs[0], y = rs[1];
        rs[0] = y; x ^= x << 23; rs[1] = x ^ y ^ (x >> 17) ^ (y >> 26);
    }
}
static uint64_t rnd64(void) {
    uint64_t x = rs[0], y = rs[1];
    rs[0] = y; x ^= x << 23; rs[1] = x ^ y ^ (x >> 17) ^ (y >> 26);
    return rs[1] + y;
}
static void build_deck(int *d, int kinds) {
    int p = 0, copies = 8 / kinds;
    for (int s = 0; s < kinds; s++)
        for (int k = 0; k < copies; k++)
            for (int r = 0; r < 13; r++) d[p++] = s * 13 + r;
    for (int i = 103; i > 0; i--) {
        int j = (int)(rnd64() % (uint64_t)(i + 1));
        int t = d[i]; d[i] = d[j]; d[j] = t;
    }
}

static signed char g_down[NCOL][6];
static signed char g_row[NROW][NCOL];
static long g_filled;

typedef struct {
    signed char up[NCOL][MAXUP];
    unsigned char nup[NCOL];
    unsigned char ndown[NCOL];
    unsigned char nrow;    /* もう配った回数 0..5 */
    unsigned char done;    /* そろった組 0..8 */
    unsigned char peek;    /* のぞき見ののこり */
} Board;

#define HBITS 25
#define HSIZE (1u << HBITS)
#define HFILL ((long)HSIZE * 7 / 10)
static uint64_t *g_seen;
static uint32_t *g_touch;

static uint64_t hash_board(const Board *b) {
    uint64_t h = 14695981039346656037ULL;
    for (int i = 0; i < NCOL; i++) {
        h ^= (uint64_t)(b->ndown[i] + 1); h *= 1099511628211ULL;
        for (int k = 0; k < b->nup[i]; k++) { h ^= (uint64_t)(b->up[i][k] + 1); h *= 1099511628211ULL; }
        h ^= 0x5bf03635ULL; h *= 1099511628211ULL;
    }
    h ^= (uint64_t)b->nrow * 131 + b->done * 7919 + b->peek * 104729; h *= 1099511628211ULL;
    return h ? h : 1;
}
static int seen_add(uint64_t key) {
    if (g_filled >= HFILL) return 2;
    uint32_t i = (uint32_t)(key >> (64 - HBITS));
    for (;;) {
        uint64_t v = g_seen[i];
        if (v == 0) { g_seen[i] = key; g_touch[g_filled++] = i; return 0; }
        if (v == key) return 1;
        i = (i + 1) & (HSIZE - 1);
    }
}
static void seen_clear(void) {
    for (long i = 0; i < g_filled; i++) g_seen[g_touch[i]] = 0;
    g_filled = 0;
}

/* いちばん上の伏せ札を表にする。表の札の束の、いちばん下に入る。 */
static void reveal(Board *b, int i) {
    int n = b->nup[i];
    for (int k = n; k > 0; k--) b->up[i][k] = b->up[i][k - 1];
    b->up[i][0] = g_down[i][b->ndown[i] - 1];
    b->ndown[i]--;
    b->nup[i] = (unsigned char)(n + 1);
}
static void auto_reveal(Board *b) {
    for (int i = 0; i < NCOL; i++)
        if (b->nup[i] == 0 && b->ndown[i] > 0) reveal(b, i);
}

/* idx から末尾までが「同じマークで1つずつ下がる」ひとつながりか */
static int is_run(const Board *b, int i, int s) {
    int n = b->nup[i];
    for (int k = s; k + 1 < n; k++) {
        int a = b->up[i][k], c = b->up[i][k + 1];
        if (suit_of(a) != suit_of(c) || rank_of(c) != rank_of(a) - 1) return 0;
    }
    return 1;
}

static void collect(Board *b) {
    for (;;) {
        int did = 0;
        for (int i = 0; i < NCOL; i++) {
            int n = b->nup[i];
            if (n < 13) continue;
            int s = n - 13;
            if (rank_of(b->up[i][s]) != 12) continue;
            if (!is_run(b, i, s)) continue;
            b->nup[i] = (unsigned char)s;
            b->done++;
            did = 1;
        }
        if (!did) break;
        auto_reveal(b);
    }
}

typedef struct { int kind, from, to, s, score; } Move;
/* kind: 0 列→列（from の s 番目から to へ）, 1 山札を1列ぶん配る, 2 のぞき見（from 列） */

#define MAXD 1200   /* 手順をしまう上限。見つかる手順はこれよりずっと短い */
#define MAXM 220
static Move g_path[MAXD];
static int g_plen;

static int col_empty(const Board *b, int i) { return b->nup[i] == 0 && b->ndown[i] == 0; }

static int gen_moves(const Board *b, Move *mv) {
    int nm = 0;
    int first_empty = -1, nempty = 0;
    for (int i = 0; i < NCOL; i++) if (col_empty(b, i)) { if (first_empty < 0) first_empty = i; nempty++; }

    for (int i = 0; i < NCOL && nm < MAXM; i++) {
        int n = b->nup[i];
        if (n == 0) continue;            /* 表の札がない列からは動かせない */
        /* 末尾からたどって、ひとつながりがどこまで下に伸びているかを1回で出す */
        int s0 = n - 1;
        while (s0 > 0) {
            int a = b->up[i][s0 - 1], c = b->up[i][s0];
            if (suit_of(a) != suit_of(c) || rank_of(c) != rank_of(a) - 1) break;
            s0--;
        }
        for (int s = n - 1; s >= s0 && nm < MAXM; s--) {
            int card = b->up[i][s];
            /* いま同じマークの並びを切ってしまう手か */
            int splits = (s > 0 && suit_of(b->up[i][s - 1]) == suit_of(card)
                          && rank_of(b->up[i][s - 1]) == rank_of(card) + 1);
            int frees = (s == 0 && b->ndown[i] > 0);      /* 伏せ札が1枚めくれる */
            int empties = (s == 0 && b->ndown[i] == 0);   /* 列がひとつ空く */
            for (int j = 0; j < NCOL && nm < MAXM; j++) {
                if (j == i) continue;
                int sc;
                if (col_empty(b, j)) {
                    if (j != first_empty) continue;
                    if (empties) continue;                 /* 空列から空列は無意味 */
                    sc = 300;
                } else {
                    if (rank_of(b->up[j][b->nup[j] - 1]) != rank_of(card) + 1) continue;
                    sc = 500;
                    if (suit_of(b->up[j][b->nup[j] - 1]) == suit_of(card)) sc += 250;  /* マークがつながる */
                }
                if (frees) sc += 600;
                if (empties) sc += 150;
                if (splits) sc -= 450;
                mv[nm++] = (Move){0, i, j, s, sc};
            }
        }
    }
    if (b->nrow < NROW && nempty == 0 && nm < MAXM)
        mv[nm++] = (Move){1, 0, 0, 0, 120};
    if (b->peek > 0 && nm < MAXM) {
        for (int i = 0; i < NCOL && nm < MAXM; i++) {
            if (b->ndown[i] == 0 || b->nup[i] == 0) continue;
            /* めくって得があるのは、上の札とつながって一緒に動かせるようになるときだけ。
               そうでないなら、どのみち上を片づけたときに自動でめくれる。 */
            int d = g_down[i][b->ndown[i] - 1], u = b->up[i][0];
            if (suit_of(d) != suit_of(u) || rank_of(u) != rank_of(d) - 1) continue;
            mv[nm++] = (Move){2, i, 0, 0, 420};
        }
    }
    return nm;
}

static void apply_move(Board *b, const Move *m) {
    if (m->kind == 0) {
        int i = m->from, j = m->to, s = m->s, n = b->nup[i];
        for (int k = s; k < n; k++) b->up[j][b->nup[j] + (k - s)] = b->up[i][k];
        b->nup[j] = (unsigned char)(b->nup[j] + (n - s));
        b->nup[i] = (unsigned char)s;
    } else if (m->kind == 1) {
        for (int i = 0; i < NCOL; i++) b->up[i][b->nup[i]++] = g_row[b->nrow][i];
        b->nrow++;
    } else {
        reveal(b, m->from);
        b->peek--;
    }
    auto_reveal(b);
    collect(b);
}

/* ── ビームサーチ ──
 * スパイダーは手の選び方が多すぎて、深さ優先でしらみつぶしにすると
 * ほとんど進まない。そこで「見こみの良い盤を決まった数だけ残して、
 * 1手ずつ全部進める」やり方にする。
 * 見つけた手順は本物（あとで別のやり方でなぞり直して確かめる）。
 * 見つからなかったからといって崩せないとは言えない。 */

static void setup(Board *b, const int *deck, int peek);

static int g_w_done = 3000, g_w_row = 400, g_w_down = 60, g_w_break = 25;

static int score_board(const Board *b) {
    int facedown = 0, brk = 0;
    for (int i = 0; i < NCOL; i++) {
        facedown += b->ndown[i];
        for (int k = 0; k + 1 < b->nup[i]; k++) {
            int a = b->up[i][k], c = b->up[i][k + 1];
            if (suit_of(a) != suit_of(c) || rank_of(c) != rank_of(a) - 1) brk++;
        }
        if (b->ndown[i] > 0 && b->nup[i] > 0) brk++;   /* 伏せ札との境目も切れ目 */
    }
    return b->done * g_w_done + b->nrow * g_w_row - facedown * g_w_down - brk * g_w_break;
}

#define BEAMMAX 8000
#define ROUNDMAX 400
static Board *g_cur, *g_nxt;
typedef struct { Move m; int parent; } Step;
static Step *g_hist[ROUNDMAX];
static int g_hn[ROUNDMAX];
typedef struct { int score, parent, hash_hi; Move m; uint64_t key; } Cand;
static Cand *g_cand;
static int g_beam = 1000;
static int g_ncur, g_nnxt;

static int cand_cmp(const void *a, const void *b) {
    int x = ((const Cand *)a)->score, y = ((const Cand *)b)->score;
    return x < y ? 1 : (x > y ? -1 : 0);
}

/* 戻り値 1=崩す手順が見つかった / 0=この探索では見つからなかった */
static int beam(const int *deck, int peek) {
    Board b;
    setup(&b, deck, peek);
    auto_reveal(&b);
    collect(&b);
    seen_clear();
    g_plen = 0;
    if (b.done == 8) return 1;
    g_cur[0] = b; g_ncur = 1;
    seen_add(hash_board(&b));
    for (int round = 0; round < ROUNDMAX; round++) {
        int ncand = 0;
        for (int p = 0; p < g_ncur; p++) {
            Move mv[MAXM];
            int nm = gen_moves(&g_cur[p], mv);
            for (int k = 0; k < nm; k++) {
                Board t = g_cur[p];
                apply_move(&t, &mv[k]);
                if (t.done == 8) {               /* ここで勝ち。手順を書き出す */
                    g_plen = round + 1;
                    g_path[round] = mv[k];
                    int par = p;
                    for (int r = round - 1; r >= 0; r--) {
                        g_path[r] = g_hist[r][par].m;
                        par = g_hist[r][par].parent;
                    }
                    return 1;
                }
                if (ncand >= g_beam * MAXM) continue;
                g_cand[ncand].score = score_board(&t);
                g_cand[ncand].parent = p;
                g_cand[ncand].m = mv[k];
                g_cand[ncand].key = hash_board(&t);
                ncand++;
            }
        }
        if (!ncand) return 0;
        qsort(g_cand, (size_t)ncand, sizeof(Cand), cand_cmp);   /* 良いほうから並べる */
        g_nnxt = 0;
        g_hn[round] = 0;
        for (int i = 0; i < ncand && g_nnxt < g_beam; i++) {
            int sa = seen_add(g_cand[i].key);
            if (sa == 2) return 0;               /* 表が埋まった。ここで打ち切り */
            if (sa == 1) continue;
            Board t = g_cur[g_cand[i].parent];
            apply_move(&t, &g_cand[i].m);
            g_nxt[g_nnxt] = t;
            g_hist[round][g_nnxt].m = g_cand[i].m;
            g_hist[round][g_nnxt].parent = g_cand[i].parent;
            g_nnxt++; g_hn[round]++;
        }
        if (!g_nnxt) return 0;
        Board *sw = g_cur; g_cur = g_nxt; g_nxt = sw;
        g_ncur = g_nnxt;
    }
    return 0;
}

static void setup(Board *b, const int *deck, int peek) {
    memset(b, 0, sizeof(*b));
    int p = 104;
    for (int i = 0; i < NCOL; i++) {
        int n = i < 4 ? 6 : 5;
        for (int j = 0; j < n; j++) {
            int c = deck[--p];
            if (j == n - 1) b->up[i][b->nup[i]++] = (signed char)c;
            else g_down[i][b->ndown[i]++] = (signed char)c;
        }
    }
    for (int r = 0; r < NROW; r++)
        for (int i = 0; i < NCOL; i++) g_row[r][i] = (signed char)deck[NSTK - 1 - r * NCOL - i];
    b->peek = (unsigned char)peek;
}

/* ── 手順の再現 ──
 * 探索が出した手順を、盤の持ち方を変えてもう一度なぞる。
 * 1手ずつ「本当に出せる手か」を別の書き方で確かめ、最後に8組そろったかを見る。 */
typedef struct {
    int c[NCOL][MAXUP], n[NCOL], nd[NCOL];
    int nrow, done, peek;
} RB;

static int rb_run(const RB *r, int i, int s) {
    for (int k = s; k + 1 < r->n[i]; k++) {
        int a = r->c[i][k], c = r->c[i][k + 1];
        if (suit_of(a) != suit_of(c) || rank_of(c) != rank_of(a) - 1) return 0;
    }
    return 1;
}
static void rb_fix(RB *r) {
    for (;;) {
        int did = 0;
        for (int i = 0; i < NCOL; i++)
            if (r->n[i] == r->nd[i] && r->nd[i] > 0) { r->nd[i]--; did = 1; }
        for (int i = 0; i < NCOL; i++) {
            if (r->n[i] - r->nd[i] < 13) continue;
            int s = r->n[i] - 13;
            if (rank_of(r->c[i][s]) != 12) continue;
            if (!rb_run(r, i, s)) continue;
            r->n[i] = s; r->done++; did = 1;
        }
        if (!did) return;
    }
}
static int g_failstep = -1;
static int replay(const int *deck, int peek) {
    g_failstep = -1;
    RB r; memset(&r, 0, sizeof(r));
    int p = 104;
    for (int i = 0; i < NCOL; i++) {
        int n = i < 4 ? 6 : 5;
        for (int j = 0; j < n; j++) {
            r.c[i][r.n[i]++] = deck[--p];
            if (j < n - 1) r.nd[i]++;
        }
    }
    r.peek = peek;
    rb_fix(&r);
    for (int t = 0; t < g_plen; t++) {
        Move *m = &g_path[t];
        if (m->kind == 0) {
            /* 探索の s は「表の札だけを並べた中での位置」。
               こちらは伏せ札も同じ並びに入れているので、その分ずらす。 */
            int i = m->from, j = m->to, s = r.nd[m->from] + m->s;
            if (i == j || s < r.nd[i] || s >= r.n[i]) { g_failstep = t * 10 + 1; return -1; }
            if (!rb_run(&r, i, s)) { g_failstep = t * 10 + 2; return -1; }
            int card = r.c[i][s];
            if (r.n[j] == 0) { /* 空列には何でも置ける */ }
            else {
                if (r.n[j] <= r.nd[j]) { g_failstep = t * 10 + 3; return -1; }
                if (rank_of(r.c[j][r.n[j] - 1]) != rank_of(card) + 1) { g_failstep = t * 10 + 4; return -1; }
            }
            int k = r.n[i] - s;
            for (int q = 0; q < k; q++) r.c[j][r.n[j] + q] = r.c[i][s + q];
            r.n[j] += k; r.n[i] = s;
        } else if (m->kind == 1) {
            if (r.nrow >= NROW) { g_failstep = t * 10 + 5; return -1; }
            for (int i = 0; i < NCOL; i++) if (r.n[i] == 0) { g_failstep = t * 10 + 6; return -1; }
            for (int i = 0; i < NCOL; i++) r.c[i][r.n[i]++] = deck[NSTK - 1 - r.nrow * NCOL - i];
            r.nrow++;
        } else if (m->kind == 2) {
            int i = m->from;
            if (r.peek <= 0 || r.nd[i] <= 0 || r.n[i] == r.nd[i]) { g_failstep = t * 10 + 7; return -1; }
            r.nd[i]--; r.peek--;
        } else return -1;
        rb_fix(&r);
    }
    if (r.done != 8) return 0;
    for (int i = 0; i < NCOL; i++) if (r.n[i] != 0) return 0;
    if (r.nrow != NROW) return 0;
    return 1;
}

/* ── コマンド ── */

static void cmd_solve(int n, uint64_t seed, int kinds, int peek, int bw) {
    seed_rng(seed);
    g_beam = bw;
    int win = 0;
    long steps = 0;
    for (int t = 0; t < n; t++) {
        int deck[104];
        build_deck(deck, kinds);
        if (beam(deck, peek) == 1) {
            if (replay(deck, peek) != 1) {
                printf("  ★手順をなぞり直せなかった（%d本目、%d手目で止まった）★\n", t + 1, g_failstep / 10);
                exit(1);
            }
            win++; steps += g_plen;
        }
        if ((t + 1) % 25 == 0) { printf("  %d/%d  見つかった %d\n", t + 1, n, win); fflush(stdout); }
    }
    printf("\n■ スパイダー マーク%d種・のぞき見%d回・ビーム幅%d　%d回\n", kinds, peek, bw, n);
    printf("  崩す手順が見つかった配り: %d / %d = %.2f%%（これは下限）\n", win, n, 100.0 * win / n);
    if (win) printf("  見つかった手順の長さ: 平均 %.1f手\n", (double)steps / win);
    printf("  （見つかった手順はすべて、別のやり方でなぞり直して確かめてある）\n");
}

static void cmd_stats(int n, uint64_t seed, int kinds) {
    seed_rng(seed);
    long up_pair = 0, mv0 = 0, run2 = 0, run3 = 0, kings = 0;
    long peek_use = 0, peek_any = 0;
    int hist[40]; memset(hist, 0, sizeof(hist));
    for (int t = 0; t < n; t++) {
        int deck[104];
        build_deck(deck, kinds);
        Board b; setup(&b, deck, 0);
        /* 表に出ている10枚どうしで、置けるようになっている組（置くときはマーク不問） */
        for (int i = 0; i < NCOL; i++)
            for (int j = 0; j < NCOL; j++)
                if (i != j && rank_of(b.up[i][0]) == rank_of(b.up[j][0]) - 1) up_pair++;
        for (int i = 0; i < NCOL; i++) if (rank_of(b.up[i][0]) == 12) kings++;
        Move mv[MAXM];
        int nm = gen_moves(&b, mv);
        mv0 += nm;
        /* のぞき見で出せる手が増えるのは、めくった札がすぐ上の札と
           ひとつながりになるときだけ（isRun が伏せ札で止まるため） */
        int pu = 0;
        for (int i = 0; i < NCOL; i++) {
            if (b.ndown[i] == 0 || b.nup[i] == 0) continue;
            int d = g_down[i][b.ndown[i] - 1], u = b.up[i][0];
            if (suit_of(d) == suit_of(u) && rank_of(u) == rank_of(d) - 1) pu++;
        }
        peek_use += pu;
        if (pu) peek_any++;
        if (nm < 40) hist[nm]++;
        /* 配り終えたあと（50枚ぜんぶ配ったあと）に、同じマークの2枚組・3枚組がいくつできているか
           ……ではなく、最初の54枚のうち、表の10枚に限らず全部を見て数えるのは意味がないので、
           ここでは表の10枚の中で「同じマークで1つ違い」の組を数える */
        for (int i = 0; i < NCOL; i++)
            for (int j = 0; j < NCOL; j++)
                if (i != j && suit_of(b.up[i][0]) == suit_of(b.up[j][0])
                    && rank_of(b.up[i][0]) == rank_of(b.up[j][0]) - 1) run2++;
        (void)run3;
    }
    printf("\n■ 配りそのものの性質（マーク%d種・%d回）\n", kinds, n);
    printf("  表の10枚どうしで置ける組（マーク不問）: 平均 %.3f組（理屈のうえでは 90×(12/13)×(8/103) = %.3f組）\n", (double)up_pair / n, 90.0 * (12.0 / 13.0) * (8.0 / 103.0));
    printf("  うちマークもつながる組: 平均 %.3f組\n", (double)run2 / n);
    printf("  表に出ている K の枚数: 平均 %.3f枚（理屈のうえでは %.3f枚）\n",
           (double)kings / n, 10.0 * (8.0 / 104.0));
    printf("  最初に出せる手の数: 平均 %.2f手\n", (double)mv0 / n);
    printf("  のぞき見で「出せる手が増える」列の数: 平均 %.4f列（10列のうち。理屈のうえでは 10×(12/13)×(%d/103) = %.4f列）\n",
           (double)peek_use / n, 8 / kinds, 10.0 * (12.0 / 13.0) * ((8.0 / kinds) / 103.0));
    printf("    そういう列が1つ以上ある配り: %.2f%%\n", 100.0 * peek_any / n);
    printf("    めくった札がすぐ上の札とつながっていなければ、どのみち上を片づけたときに\n");
    printf("    自動でめくれるので、のぞき見は見えるだけで、出せる手は増えない。\n");
    printf("    内訳（手の数ごとの割合）:\n");
    for (int k = 0; k < 40; k++) if (hist[k]) printf("      %2d手 %.2f%%\n", k, 100.0 * hist[k] / n);
}

static void cmd_check(void) {
    printf("[1] 配り方\n");
    {
        int deck[104];
        for (int i = 0; i < 104; i++) deck[i] = i % 52;
        Board b; setup(&b, deck, 3);
        int sum = 0;
        printf("    列ごとの枚数:");
        for (int i = 0; i < NCOL; i++) { int m = b.ndown[i] + b.nup[i]; printf(" %d", m); sum += m; }
        printf("（6,6,6,6,5,5,5,5,5,5 であるべき。合計 %d）\n", sum);
        if (sum != NTAB) exit(1);
        for (int i = 0; i < NCOL; i++) {
            if (b.ndown[i] + b.nup[i] != (i < 4 ? 6 : 5)) exit(1);
            if (b.nup[i] != 1) exit(1);
        }
        int cnt = 0;
        for (int r = 0; r < NROW; r++) for (int i = 0; i < NCOL; i++) cnt++;
        printf("    配る山札: %d枚（50であるべき）\n", cnt);
        if (cnt != NSTK) exit(1);
        /* 54 + 50 = 104、札がだぶっていないこと */
        int seen[104]; memset(seen, 0, sizeof(seen));
        int tot = 0;
        for (int i = 0; i < NCOL; i++) {
            for (int k = 0; k < b.ndown[i]; k++) { seen[(int)g_down[i][k]]++; tot++; }
            for (int k = 0; k < b.nup[i]; k++) { seen[(int)b.up[i][k]]++; tot++; }
        }
        for (int r = 0; r < NROW; r++) for (int i = 0; i < NCOL; i++) { seen[(int)g_row[r][i]]++; tot++; }
        printf("    配った合計: %d枚（104であるべき）\n", tot);
        if (tot != 104) exit(1);
        for (int c = 0; c < 52; c++) if (seen[c] != 2) { printf("    ★枚数が合わない★\n"); exit(1); }
        printf("    同じ札がちょうど2枚ずつ（deck を 0..51 の2周で作ったので）: OK\n");
    }

    printf("[2] 組の枚数\n");
    {
        for (int kinds = 1; kinds <= 4; kinds *= 2) {
            seed_rng(1);
            int deck[104];
            build_deck(deck, kinds);
            int cnt[52]; memset(cnt, 0, sizeof(cnt));
            for (int i = 0; i < 104; i++) cnt[deck[i]]++;
            int used = 0, each = 8 / kinds;
            int ok = 1;
            for (int c = 0; c < 52; c++) {
                if (suit_of(c) < kinds) { used++; if (cnt[c] != each) ok = 0; }
                else if (cnt[c] != 0) ok = 0;
            }
            printf("    マーク%d種: %d通りの札が %d枚ずつ = %d枚 %s\n",
                   kinds, used, each, used * each, ok ? "OK" : "★ちがう★");
            if (!ok || used * each != 104) exit(1);
        }
    }

    printf("[3] そろった13枚がちゃんと消えるか\n");
    {
        /* 1列に K から A まで同じマークで積んだ盤を作って、collect が1組数えるか見る */
        Board b; memset(&b, 0, sizeof(b));
        for (int i = 0; i < NCOL; i++) { b.nup[i] = 1; b.up[i][0] = 60; }  /* 置いてあるだけの札 */
        b.nup[0] = 0;
        for (int r = 12; r >= 0; r--) b.up[0][b.nup[0]++] = (signed char)r;   /* ♠K..♠A */
        collect(&b);
        printf("    K〜Aを積んだ列: そろった組 %d（1であるべき）、のこり枚数 %d（0であるべき）\n",
               b.done, b.nup[0]);
        if (b.done != 1 || b.nup[0] != 0) exit(1);
        /* マークが混ざっていたら消えないこと */
        Board c2; memset(&c2, 0, sizeof(c2));
        for (int r = 12; r >= 0; r--) c2.up[0][c2.nup[0]++] = (signed char)(r == 5 ? 13 + 5 : r);
        collect(&c2);
        printf("    1枚だけマークを変えた列: そろった組 %d（0であるべき）\n", c2.done);
        if (c2.done != 0) exit(1);
    }

    printf("[4] 「崩せた」と言った手順を、別のやり方でなぞり直せるか\n");
    {
        /* マーク1種・2種・4種それぞれで、見つかった手順を全部なぞり直す。
           盤の持ち方を変えて1手ずつ出せる手かを確かめ、最後に8組そろうかを見る。 */
        g_beam = 1000;
        int tried = 0, ok = 0, illegal = 0, notdone = 0;
        for (int kinds = 1; kinds <= 4; kinds *= 2) {
            seed_rng(31415 + kinds);
            for (int t = 0; t < 30; t++) {
                int deck[104];
                build_deck(deck, kinds);
                if (beam(deck, 3) != 1) continue;
                tried++;
                int v = replay(deck, 3);
                if (v == 1) ok++; else if (v < 0) illegal++; else notdone++;
            }
        }
        printf("    %d本の手順をなぞり直し: 最後まで通った %d / 出せない手が混ざっていた %d / 8組そろわなかった %d\n",
               tried, ok, illegal, notdone);
        printf("    （出せない手・そろわなかった はどちらも 0 であるべき）\n");
        if (tried == 0 || illegal != 0 || notdone != 0) exit(1);
    }

    printf("[5] のぞき見は損にならないか\n");
    {
        /* のぞき見は「使ってもいい手が1種類増える」だけなので、
           のぞき見なしで崩せる手順は、のぞき見ありでもそのまま通るはず。
           実際に、のぞき見0回で見つけた手順を、のぞき見3回ありの盤でなぞり直して確かめる。
           （探索そのものは手が増えると迷うことがあるので、
             「3回のほうが必ず見つかる」とは言えない。そこは数で見る） */
        g_beam = 1000;
        seed_rng(2718);
        int w0 = 0, w3 = 0, carry = 0, bad = 0;
        for (int t = 0; t < 40; t++) {
            int deck[104];
            build_deck(deck, 2);
            int a = beam(deck, 0);
            if (a == 1) {
                w0++;
                if (replay(deck, 3) == 1) carry++; else bad++;
            }
            if (beam(deck, 3) == 1) w3++;
        }
        printf("    40配り: のぞき見0回で見つかった %d / 3回で見つかった %d\n", w0, w3);
        printf("    0回ぶんの手順が3回ありでもそのまま通った: %d / %d（全部通るべき）\n", carry, w0);
        if (bad != 0) exit(1);
    }
    printf("検算すべて通過\n");
}

int main(int argc, char **argv) {
    setvbuf(stdout, NULL, _IOLBF, 0);
    g_seen = calloc((size_t)HSIZE, sizeof(uint64_t));
    g_touch = malloc((size_t)(HFILL + 16) * sizeof(uint32_t));
    g_cur = malloc((size_t)BEAMMAX * sizeof(Board));
    g_nxt = malloc((size_t)BEAMMAX * sizeof(Board));
    g_cand = malloc((size_t)BEAMMAX * MAXM * sizeof(Cand));
    for (int r = 0; r < ROUNDMAX; r++) g_hist[r] = malloc((size_t)BEAMMAX * sizeof(Step));
    if (!g_seen || !g_touch || !g_cur || !g_nxt || !g_cand) { fprintf(stderr, "memory\n"); return 1; }
    for (int r = 0; r < ROUNDMAX; r++) if (!g_hist[r]) { fprintf(stderr, "memory\n"); return 1; }
    const char *cmd = argc > 1 ? argv[1] : "check";
    if (!strcmp(cmd, "solve"))
    {
        if (argc > 7) g_w_done = atoi(argv[7]);
        if (argc > 8) g_w_row = atoi(argv[8]);
        if (argc > 9) g_w_down = atoi(argv[9]);
        if (argc > 10) g_w_break = atoi(argv[10]);
        cmd_solve(atoi(argv[2]), (uint64_t)atoll(argv[3]),
                  argc > 4 ? atoi(argv[4]) : 1, argc > 5 ? atoi(argv[5]) : 3,
                  argc > 6 ? atoi(argv[6]) : 1000);
    }
    else if (!strcmp(cmd, "stats"))
        cmd_stats(atoi(argv[2]), (uint64_t)atoll(argv[3]), argc > 4 ? atoi(argv[4]) : 1);
    else
        cmd_check();
    free(g_seen); free(g_touch);
    return 0;
}
