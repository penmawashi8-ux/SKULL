/* ボドゲ広場のフリーセルの解析。
 *
 * ルールは実装 (hub/public/play/freecell/index.html) に合わせてある。
 *   * 52枚を混ぜ、0,1,2,… と順ぐりに8列へ配る（0〜3列が7枚、4〜7列が6枚）
 *   * 場札は、色が交互で1つずつ小さい並びに重ねられる
 *   * 一度に動かせる枚数は （空きセル+1）×2^(空いている列の数)。
 *     空の列へ動かすときは、その列を数に入れない
 *   * 組札は同じマークで A から順に
 *   * 空きセルの数は 3／4／5 から選べる（初期設定は4）
 *   * 「お助けセル」（1回だけ使える臨時の置き場）は、この解析では使わない
 *
 * 崩せるかどうかを調べる探索を書いた。見つかれば「崩せる」と確実に言えるが、
 * 見つからなかった場合は「この探索では見つからなかった」までしか言えない。
 * 結果はその区別をつけて出す。
 *
 * 使い方:
 *   ./fc solve N seed [cells] [cap]   N回配って、崩せた割合を出す
 *   ./fc check                        検算
 */

#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>

#define NCOL 8
#define MAXCELL 5

static inline int suit_of(int c) { return c / 13; }      /* 0♠ 1♥ 2♦ 3♣ */
static inline int rank_of(int c) { return c % 13; }      /* 0=A … 12=K */
static inline int is_red(int c) { int s = suit_of(c); return s == 1 || s == 2; }

/* ── 乱数 ── */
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
static void shuffle_deck(int *d) {
    for (int i = 0; i < 52; i++) d[i] = i;
    for (int i = 51; i > 0; i--) {
        int j = (int)(rnd64() % (uint64_t)(i + 1));
        int t = d[i]; d[i] = d[j]; d[j] = t;
    }
}

/* ── 盤 ── */
typedef struct {
    signed char col[NCOL][24];
    unsigned char ncol[NCOL];
    signed char cell[MAXCELL];     /* -1 なら空き */
    unsigned char found[4];        /* そのマークを何枚まで積んだか（0=まだ無い） */
} Board;

static int g_cells;
static long g_nodes, g_cap;

static inline int stackable(int lower, int upper) {
    /* upper の上に lower を置けるか（lower が1つ小さく、色が違う） */
    return rank_of(lower) + 1 == rank_of(upper) && is_red(lower) != is_red(upper);
}

static int free_cells(const Board *b) {
    int n = 0;
    for (int i = 0; i < g_cells; i++) if (b->cell[i] < 0) n++;
    return n;
}
static int empty_cols(const Board *b) {
    int n = 0;
    for (int i = 0; i < NCOL; i++) if (b->ncol[i] == 0) n++;
    return n;
}
static int max_move(const Board *b, int to_empty) {
    int e = empty_cols(b);
    if (to_empty && e > 0) e--;
    long m = (long)(free_cells(b) + 1);
    for (int i = 0; i < e && m < 64; i++) m *= 2;
    return (int)m;
}

/* 列の末尾から、色が交互で1つずつ小さい並びが何枚続いているか */
static int run_len(const Board *b, int c) {
    int n = b->ncol[c];
    if (n == 0) return 0;
    int k = 1;
    while (k < n && stackable(b->col[c][n - k], b->col[c][n - k - 1])) k++;
    return k;
}

/* ── 安全に組札へ送れるか（よく知られた判定） ──
 * A と 2 はいつでも安全。
 * それ以外は、違う色の2つの組札がどちらもその札の1つ下まで来ていて、
 * 同じ色のもう一方の組札が2つ下まで来ているなら、送っても損をしない。 */
static int safe_to_found(const Board *b, int c) {
    int r = rank_of(c);            /* 0=A */
    if (r <= 1) return 1;
    int s = suit_of(c);
    int red = is_red(c);
    int minopp = 99, samother = 99;
    for (int t = 0; t < 4; t++) {
        if (t == s) continue;
        int tr = is_red(t * 13);
        if (tr != red) { if (b->found[t] < minopp) minopp = b->found[t]; }
        else samother = b->found[t];
    }
    /* found[t] は積んだ枚数。ランク r の札を置くには found[s] == r が必要 */
    return minopp >= r && samother >= r - 1;
}

/* ── 状態の記録（見た盤を覚える） ── */
#define HBITS 26
#define HSIZE (1u << HBITS)
static uint64_t *g_seen;
static long g_filled;

static uint64_t hash_board(const Board *b) {
    /* 列の順番とセルの順番は意味がないので、並べ替えてから混ぜる */
    uint64_t colh[NCOL];
    for (int i = 0; i < NCOL; i++) {
        uint64_t h = 1469598103934665603ULL;
        for (int k = 0; k < b->ncol[i]; k++) {
            h ^= (uint64_t)(b->col[i][k] + 1);
            h *= 1099511628211ULL;
        }
        colh[i] = h;
    }
    for (int i = 1; i < NCOL; i++) {
        uint64_t v = colh[i]; int j = i - 1;
        while (j >= 0 && colh[j] > v) { colh[j + 1] = colh[j]; j--; }
        colh[j + 1] = v;
    }
    uint64_t h = 14695981039346656037ULL;
    for (int i = 0; i < NCOL; i++) { h ^= colh[i]; h *= 1099511628211ULL; }
    int cl[MAXCELL];
    for (int i = 0; i < g_cells; i++) cl[i] = b->cell[i];
    for (int i = 1; i < g_cells; i++) {
        int v = cl[i], j = i - 1;
        while (j >= 0 && cl[j] > v) { cl[j + 1] = cl[j]; j--; }
        cl[j + 1] = v;
    }
    for (int i = 0; i < g_cells; i++) { h ^= (uint64_t)(cl[i] + 2); h *= 1099511628211ULL; }
    for (int i = 0; i < 4; i++) { h ^= (uint64_t)(b->found[i] + 1) << (i * 8); h *= 1099511628211ULL; }
    return h ? h : 1;
}

/* 記録の表が埋まりすぎたら、そこで探索を打ち切る（2 を返す） */
static int seen_add(uint64_t key) {
    if (g_filled > (long)HSIZE * 7 / 10) return 2;
    uint32_t i = (uint32_t)(key >> (64 - HBITS));
    for (;;) {
        uint64_t v = g_seen[i];
        if (v == 0) { g_seen[i] = key; g_filled++; return 0; }
        if (v == key) return 1;
        i = (i + 1) & (HSIZE - 1);
    }
}

/* 安全な自動送りを、できなくなるまで繰り返す */
static void auto_found(Board *b) {
    for (;;) {
        int did = 0;
        for (int i = 0; i < g_cells; i++) {
            int c = b->cell[i];
            if (c < 0) continue;
            if (b->found[suit_of(c)] == rank_of(c) && safe_to_found(b, c)) {
                b->found[suit_of(c)]++; b->cell[i] = -1; did = 1;
            }
        }
        for (int i = 0; i < NCOL; i++) {
            if (!b->ncol[i]) continue;
            int c = b->col[i][b->ncol[i] - 1];
            if (b->found[suit_of(c)] == rank_of(c) && safe_to_found(b, c)) {
                b->found[suit_of(c)]++; b->ncol[i]--; did = 1;
            }
        }
        if (!did) return;
    }
}

static int done(const Board *b) {
    return b->found[0] == 13 && b->found[1] == 13 && b->found[2] == 13 && b->found[3] == 13;
}

/* 手の候補 */
typedef struct { int kind; int from; int to; int n; int score; } Move;
/* kind: 0 列→組札, 1 セル→組札, 2 列→列, 3 セル→列, 4 列→セル */

#define MAXD 3000
#define MAXM 200
static Move g_mv[MAXD][MAXM];
static Board g_nb[MAXD];

static int gen_moves(const Board *b, Move *mv) {
    int nm = 0;
    /* 組札へ（安全でないものも手として出す） */
    for (int i = 0; i < NCOL; i++) {
        if (!b->ncol[i]) continue;
        int c = b->col[i][b->ncol[i] - 1];
        if (b->found[suit_of(c)] == rank_of(c))
            if (nm < MAXM) mv[nm++] = (Move){0, i, suit_of(c), 1, 1000 + rank_of(c)};
    }
    for (int i = 0; i < g_cells; i++) {
        int c = b->cell[i];
        if (c < 0) continue;
        if (b->found[suit_of(c)] == rank_of(c))
            if (nm < MAXM) mv[nm++] = (Move){1, i, suit_of(c), 1, 1000 + rank_of(c)};
    }
    int first_empty = -1;
    for (int j = 0; j < NCOL; j++) if (b->ncol[j] == 0) { first_empty = j; break; }
    /* 列→列 */
    for (int i = 0; i < NCOL; i++) {
        int n = b->ncol[i];
        if (!n) continue;
        int rl = run_len(b, i);
        for (int k = 1; k <= rl; k++) {
            int card = b->col[i][n - k];
            for (int j = 0; j < NCOL; j++) {
                if (j == i) continue;
                int tn = b->ncol[j];
                if (tn == 0) {
                    /* 空の列へ。列ごと動かすだけの手は意味がないので省く。
                       空の列はどれも同じなので、いちばん手前の1つだけ調べる */
                    if (k == n) continue;
                    if (j != first_empty) continue;
                    if (k > max_move(b, 1)) continue;
                    if (nm < MAXM) mv[nm++] = (Move){2, i, j, k, 300 + k};
                } else {
                    if (!stackable(card, b->col[j][tn - 1])) continue;
                    if (k > max_move(b, 0)) continue;
                    /* 隠れている札が出る手ほど良い */
                    int sc = 500 + k * 2 + (k == n ? 20 : 0);
                    if (nm < MAXM) mv[nm++] = (Move){2, i, j, k, sc};
                }
            }
        }
    }
    /* セル→列 */
    for (int i = 0; i < g_cells; i++) {
        int c = b->cell[i];
        if (c < 0) continue;
        for (int j = 0; j < NCOL; j++) {
            int tn = b->ncol[j];
            if (tn == 0) { if (j == first_empty && nm < MAXM) mv[nm++] = (Move){3, i, j, 1, 200}; }
            else if (stackable(c, b->col[j][tn - 1]) && nm < MAXM) mv[nm++] = (Move){3, i, j, 1, 600};
        }
    }
    /* 列→セル */
    for (int i = 0; i < NCOL; i++) {
        if (!b->ncol[i]) continue;
        int slot = -1;
        for (int k = 0; k < g_cells; k++) if (b->cell[k] < 0) { slot = k; break; }
        if (slot < 0) break;
        if (nm < MAXM) mv[nm++] = (Move){4, i, slot, 1, 100 + (int)b->ncol[i]};
    }
    return nm;
}

static void apply_move(Board *b, const Move *m) {
    if (m->kind == 0) { b->found[m->to]++; b->ncol[m->from]--; }
    else if (m->kind == 1) { b->found[m->to]++; b->cell[m->from] = -1; }
    else if (m->kind == 2) {
        int n = b->ncol[m->from];
        for (int k = 0; k < m->n; k++)
            b->col[m->to][b->ncol[m->to] + k] = b->col[m->from][n - m->n + k];
        b->ncol[m->to] += m->n;
        b->ncol[m->from] -= m->n;
    } else if (m->kind == 3) {
        b->col[m->to][b->ncol[m->to]++] = b->cell[m->from];
        b->cell[m->from] = -1;
    } else {
        b->cell[m->to] = b->col[m->from][b->ncol[m->from] - 1];
        b->ncol[m->from]--;
    }
}

static int dfs(Board *b, int depth) {
    auto_found(b);
    if (done(b)) return 1;
    if (depth <= 0) return 0;      /* 念のための底。実際には見た状態の記録で止まる */
    if (++g_nodes > g_cap) return -1;
    uint64_t h = hash_board(b);
    int sa = seen_add(h);
    if (sa == 2) return -1;
    if (sa == 1) return 0;
    int d = MAXD - depth;
    if (d < 0 || d >= MAXD) return 0;
    Move *mv = g_mv[d];
    int nm = gen_moves(b, mv);
    /* 良さそうな手から */
    for (int i = 1; i < nm; i++) {
        Move t = mv[i]; int j = i - 1;
        while (j >= 0 && mv[j].score < t.score) { mv[j + 1] = mv[j]; j--; }
        mv[j + 1] = t;
    }
    int unknown = 0;
    for (int i = 0; i < nm; i++) {
        Board *nb = &g_nb[d];
        *nb = *b;
        apply_move(nb, &mv[i]);
        int r = dfs(nb, depth - 1);
        if (r == 1) return 1;
        if (r < 0) unknown = 1;
        if (g_nodes > g_cap) return -1;
    }
    return unknown ? -1 : 0;
}

/* 1 崩せた / 0 この探索では見つからなかった（深さ切れ） / -1 打ち切り */
static int solve(const int *deck, int cells, long cap) {
    Board b;
    memset(&b, 0, sizeof(b));
    g_cells = cells;
    for (int i = 0; i < MAXCELL; i++) b.cell[i] = -1;
    for (int i = 0; i < 52; i++) b.col[i % NCOL][b.ncol[i % NCOL]++] = (signed char)deck[i];
    memset(g_seen, 0, (size_t)HSIZE * sizeof(uint64_t));
    g_filled = 0;
    g_nodes = 0;
    g_cap = cap;
    return dfs(&b, MAXD - 1);
}

/* ── コマンド ── */

static void cmd_solve(int n, uint64_t seed, int cells, long cap) {
    seed_rng(seed);
    int win = 0, no = 0, unk = 0;
    for (int t = 0; t < n; t++) {
        int deck[52];
        shuffle_deck(deck);
        int r = solve(deck, cells, cap);
        if (r == 1) win++; else if (r == 0) no++; else unk++;
        if ((t + 1) % 100 == 0) {
            printf("  %d/%d  崩せた %d / 見つからず %d / 打ち切り %d\n", t + 1, n, win, no, unk);
            fflush(stdout);
        }
    }
    printf("\n■ フリーセル（空きセル %dつ）%d回\n", cells, n);
    printf("  崩す手順が見つかった配り: %d / %d = %.2f%%\n", win, n, 100.0 * win / n);
    printf("  見つからなかった配り: %d（%.2f%%）\n", no + unk, 100.0 * (no + unk) / n);
    printf("    （うち探索を打ち切ったもの %d）\n", unk);
    printf("  ※「見つからなかった」は「崩せない」とは限らない。\n");
}

/* ── 配りそのものの性質を数える ── */
static void cmd_stats(int n, uint64_t seed) {
    seed_rng(seed);
    long ace_free = 0;            /* すぐ組札へ送れる A の枚数の合計 */
    long all4 = 0;                /* A が4枚ともすぐ送れた回数 */
    long none = 0;                /* A が1枚も送れなかった回数 */
    int deep_hist[8];             /* いちばん深い A の上に乗っている枚数 */
    memset(deep_hist, 0, sizeof(deep_hist));
    long over_sum = 0;            /* A の上に乗っている札の合計 */
    int acefree_hist[5];
    memset(acefree_hist, 0, sizeof(acefree_hist));
    long run2 = 0, run3 = 0;      /* 配った時点でできている階段の数 */
    long moves_sum = 0;
    int moves_min = 999, moves_max = 0;
    for (int t = 0; t < n; t++) {
        int deck[52];
        shuffle_deck(deck);
        Board b; memset(&b, 0, sizeof(b));
        g_cells = 4;
        for (int i = 0; i < MAXCELL; i++) b.cell[i] = -1;
        for (int i = 0; i < 52; i++) b.col[i % NCOL][b.ncol[i % NCOL]++] = (signed char)deck[i];
        int fa = 0, deepest = 0;
        for (int i = 0; i < NCOL; i++)
            for (int k = 0; k < b.ncol[i]; k++) {
                if (rank_of(b.col[i][k]) != 0) continue;
                int over = b.ncol[i] - 1 - k;
                over_sum += over;
                if (over == 0) fa++;
                if (over > deepest) deepest = over;
            }
        ace_free += fa;
        acefree_hist[fa]++;
        if (fa == 4) all4++;
        if (fa == 0) none++;
        if (deepest > 7) deepest = 7;
        deep_hist[deepest]++;
        for (int i = 0; i < NCOL; i++) {
            int rl = run_len(&b, i);
            if (rl >= 2) run2++;
            if (rl >= 3) run3++;
        }
        Move mv[MAXM];
        int nm = gen_moves(&b, mv);
        moves_sum += nm;
        if (nm < moves_min) moves_min = nm;
        if (nm > moves_max) moves_max = nm;
    }
    printf("\n■ 配りそのものの性質（%d回）\n", n);
    printf("  列ごとの枚数: 7,7,7,7,6,6,6,6\n");
    printf("  すぐ組札へ送れる A の枚数: 平均 %.3f枚\n", (double)ace_free / n);
    printf("    0枚 %.2f%% / 1枚 %.2f%% / 2枚 %.2f%% / 3枚 %.2f%% / 4枚 %.4f%%\n",
           100.0 * acefree_hist[0] / n, 100.0 * acefree_hist[1] / n,
           100.0 * acefree_hist[2] / n, 100.0 * acefree_hist[3] / n,
           100.0 * acefree_hist[4] / n);
    printf("    （理屈のうえでの平均は 4×8/52 = %.3f枚、4枚とも = %.4f%%）\n",
           4.0 * 8 / 52, 100.0 * (8.0 * 7 * 6 * 5) / (52.0 * 51 * 50 * 49));
    printf("  A の上に乗っている札: 平均 %.2f枚\n", (double)over_sum / (4.0 * n));
    printf("  いちばん深い A の上に乗っている枚数:\n");
    for (int k = 0; k <= 6; k++)
        printf("    %d枚 %.2f%%\n", k, 100.0 * deep_hist[k] / n);
    printf("  配った時点でできている色違いの階段: 2枚以上 平均 %.2f列 / 3枚以上 平均 %.3f列\n",
           (double)run2 / n, (double)run3 / n);
    printf("  最初に指せる手の数: 平均 %.1f（最小 %d / 最大 %d）\n",
           (double)moves_sum / n, moves_min, moves_max);
}

static void cmd_check(void) {
    printf("[1] 配り方\n");
    {
        int deck[52];
        for (int i = 0; i < 52; i++) deck[i] = i;
        Board b; memset(&b, 0, sizeof(b));
        g_cells = 4;
        for (int i = 0; i < MAXCELL; i++) b.cell[i] = -1;
        for (int i = 0; i < 52; i++) b.col[i % NCOL][b.ncol[i % NCOL]++] = (signed char)deck[i];
        printf("    列ごとの枚数:");
        for (int i = 0; i < NCOL; i++) printf(" %d", b.ncol[i]);
        printf("（7,7,7,7,6,6,6,6 であるべき）\n");
        int sum = 0;
        for (int i = 0; i < NCOL; i++) sum += b.ncol[i];
        if (sum != 52) exit(1);
        for (int i = 0; i < 4; i++) if (b.ncol[i] != 7) exit(1);
        for (int i = 4; i < 8; i++) if (b.ncol[i] != 6) exit(1);
    }

    printf("[2] 一度に動かせる枚数の式（空きセル+1）×2^(空き列)\n");
    {
        Board b; memset(&b, 0, sizeof(b));
        g_cells = 4;
        for (int i = 0; i < MAXCELL; i++) b.cell[i] = -1;
        /* 8列すべて空 → 空き列8 */
        int expect[6][4] = {
            /* 空きセル, 空き列, 普通の列へ, 空の列へ */
            {4, 0, 5, 5}, {4, 1, 10, 5}, {4, 2, 20, 10},
            {0, 0, 1, 1}, {0, 2, 4, 2}, {2, 3, 24, 12}
        };
        for (int t = 0; t < 6; t++) {
            int fc = expect[t][0], ec = expect[t][1];
            memset(&b, 0, sizeof(b));
            for (int i = 0; i < MAXCELL; i++) b.cell[i] = -1;
            /* セルを 4-fc 個埋める */
            for (int i = 0; i < 4 - fc; i++) b.cell[i] = (signed char)i;
            /* 列を 8-ec 個「1枚入り」にする */
            for (int i = 0; i < NCOL - ec; i++) { b.col[i][0] = 51; b.ncol[i] = 1; }
            int a = max_move(&b, 0), c = max_move(&b, 1);
            printf("    空きセル%d・空き列%d → 普通の列へ%d枚 / 空の列へ%d枚（%d / %d であるべき）%s\n",
                   fc, ec, a, c, expect[t][2], expect[t][3],
                   (a == expect[t][2] && c == expect[t][3]) ? "" : " ★ちがう★");
            if (a != expect[t][2] || c != expect[t][3]) exit(1);
        }
    }

    printf("[3] すでに並んでいる配りを崩せるか\n");
    {
        /* 各列を同じマークの K〜A に並べた配りは、組札へ順に送るだけで崩せる */
        int deck[52], p = 0;
        for (int s = 0; s < 4; s++)
            for (int r = 12; r >= 0; r--) deck[p++] = s * 13 + r;
        /* 順ぐりに配ると混ざってしまうので、列ごとに置き直す */
        Board b; memset(&b, 0, sizeof(b));
        g_cells = 4;
        for (int i = 0; i < MAXCELL; i++) b.cell[i] = -1;
        for (int s = 0; s < 4; s++)
            for (int r = 12; r >= 0; r--) b.col[s][b.ncol[s]++] = (signed char)(s * 13 + r);
        memset(g_seen, 0, (size_t)HSIZE * sizeof(uint64_t));
        g_filled = 0; g_nodes = 0; g_cap = 10000000L;
        int r = dfs(&b, MAXD - 1);
        printf("    判定: %s（崩せる であるべき）\n", r == 1 ? "崩せる" : "見つからず");
        if (r != 1) exit(1);
    }

    printf("[4] 絶対に崩せない配り\n");
    {
        /* 空きセル0・8列すべて埋まっていて、どの列の一番下も動かせない形を作る。
           ここでは「空きセル0で、どの列の末尾も他の列の末尾に重ねられず、
           組札にも送れない」盤を直接組む。 */
        Board b; memset(&b, 0, sizeof(b));
        g_cells = 0;
        /* 8列に、末尾がすべて同じ色・同じランクになるよう並べる…のは無理なので、
           末尾を K, K, K, K と 10, 10, 10, 10 にする。
           K はどの札にも重ねられず、10 を重ねられるのは J（赤黒ちがい）だけ。
           末尾に J が無ければ、どの手も指せない。 */
        int used[52]; memset(used, 0, sizeof(used));
        int tail[8];
        int p = 0;
        for (int s = 0; s < 4; s++) { tail[p++] = s * 13 + 12; }   /* K 4枚 */
        for (int s = 0; s < 4; s++) { tail[p++] = s * 13 + 9; }    /* 10 4枚 */
        /* 残りの札を、末尾以外の位置に詰める */
        for (int i = 0; i < 8; i++) used[tail[i]] = 1;
        int rest[52], nr = 0;
        for (int c = 0; c < 52; c++) if (!used[c]) rest[nr++] = c;
        /* A が末尾に来ないようにしたいので、末尾は上で決めた8枚で固定 */
        int k = 0;
        for (int i = 0; i < NCOL; i++) {
            int len = (i < 4) ? 7 : 6;
            for (int j = 0; j < len - 1; j++) b.col[i][b.ncol[i]++] = (signed char)rest[k++];
            b.col[i][b.ncol[i]++] = (signed char)tail[i];
        }
        if (k != nr) { printf("    作れなかった: %d != %d\n", k, nr); exit(1); }
        memset(g_seen, 0, (size_t)HSIZE * sizeof(uint64_t));
        g_filled = 0; g_nodes = 0; g_cap = 10000000L;
        int r = dfs(&b, MAXD - 1);
        printf("    判定: %s（崩せない であるべき）\n", r == 1 ? "崩せる" : "崩せない");
        if (r == 1) exit(1);
    }
    printf("検算すべて通過\n");
}

int main(int argc, char **argv) {
    g_seen = malloc((size_t)HSIZE * sizeof(uint64_t));
    if (!g_seen) { fprintf(stderr, "memory\n"); return 1; }
    const char *cmd = argc > 1 ? argv[1] : "check";
    if (!strcmp(cmd, "solve"))
        cmd_solve(atoi(argv[2]), (uint64_t)atoll(argv[3]),
                  argc > 4 ? atoi(argv[4]) : 4,
                  argc > 5 ? atol(argv[5]) : 2000000L);
    else if (!strcmp(cmd, "stats"))
        cmd_stats(atoi(argv[2]), (uint64_t)atoll(argv[3]));
    else
        cmd_check();
    free(g_seen);
    return 0;
}
