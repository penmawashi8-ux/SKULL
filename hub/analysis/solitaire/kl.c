/* ボドゲ広場のソリティア（クロンダイク）の解析。
 *
 * ルールは実装 (hub/public/play/solitaire/index.html) に合わせてある。
 *   * 7列に 1,2,…,7 枚を配り、各列のいちばん下（手前）の1枚だけ表
 *   * 残り24枚が山札。1枚ずつ／3枚ずつ めくる（初期設定は1枚ずつ）
 *   * 山札が尽きたら、めくった札をそのままの順で伏せて戻す（回数の制限なし）
 *   * 場札は色が交互で1つずつ小さい並び。空いた列には K だけ置ける
 *   * ひとつながりになっていれば何枚でもまとめて動かせる
 *   * 組札は同じマークで A から順に。組札から場札へ戻すこともできる
 *
 * 「1枚ずつめくる」では、山札を何度でも戻せるので、
 * 山札とめくり札に残っている札はどれでも好きなときに使える。
 * つまり山札は「使える札の集まり」として扱える（めくる順番は関係ない）。
 * 「3枚ずつ」はそうはいかないので、めくった位置まで状態に入れる。
 *
 * 崩す手順が見つかれば「崩せる」と確実に言えるが、見つからなかった場合は
 * 「この探索では見つからなかった」までしか言えない。結果はその区別をつけて出す。
 *
 * 使い方:
 *   ./kl solve N seed [draw] [cap]   N回配って、崩せた割合を出す
 *   ./kl stats N seed                配りそのものの性質を数える
 *   ./kl check                       検算
 */

#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>

#define NCOL 7
#define NSTOCK 24
#define MAXUP 24

static inline int suit_of(int c) { return c / 13; }
static inline int rank_of(int c) { return c % 13; }
static inline int is_red(int c) { int s = suit_of(c); return s == 1 || s == 2; }
static inline int stackable(int lower, int upper) {
    return rank_of(lower) + 1 == rank_of(upper) && is_red(lower) != is_red(upper);
}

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

/* 伏せ札は配った時点で決まっていて、手前から順に表になるだけ。
 * だから盤の状態としては「まだ伏せている枚数」で足りる。 */
static signed char g_down[NCOL][NCOL];   /* g_down[i][k]: 列 i の k 枚目の伏せ札 */
static signed char g_stock[NSTOCK];      /* 山札。めくる順 */
static int g_draw;
static long g_nodes, g_cap, g_filled;

typedef struct {
    unsigned char ndown[NCOL];
    signed char up[NCOL][MAXUP];
    unsigned char nup[NCOL];
    unsigned char found[4];
    uint32_t alive;            /* 山札とめくり札に残っている札 */
    unsigned char p;           /* 3枚ずつのときだけ使う。ここまでめくった */
} Board;

#define HBITS 25
#define HSIZE (1u << HBITS)
#define HFILL ((long)HSIZE * 7 / 10)
static uint64_t *g_seen;
static uint32_t *g_touch;   /* 使った場所だけ覚えておいて、次の配りではそこだけ消す */

static uint64_t hash_board(const Board *b) {
    uint64_t h = 14695981039346656037ULL;
    for (int i = 0; i < NCOL; i++) {
        h ^= (uint64_t)(b->ndown[i] + 1); h *= 1099511628211ULL;
        for (int k = 0; k < b->nup[i]; k++) { h ^= (uint64_t)(b->up[i][k] + 1); h *= 1099511628211ULL; }
        h ^= 0x5bf03635ULL; h *= 1099511628211ULL;
    }
    for (int i = 0; i < 4; i++) { h ^= (uint64_t)(b->found[i] + 1); h *= 1099511628211ULL; }
    h ^= (uint64_t)b->alive; h *= 1099511628211ULL;
    if (g_draw != 1) { h ^= (uint64_t)b->p; h *= 1099511628211ULL; }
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

/* 組札へ送っても損をしないか（よく知られた判定） */
static int safe_to_found(const Board *b, int c) {
    int r = rank_of(c);
    if (r <= 1) return 1;
    int s = suit_of(c), red = is_red(c);
    int minopp = 99, samother = 99;
    for (int t = 0; t < 4; t++) {
        if (t == s) continue;
        if (is_red(t * 13) != red) { if (b->found[t] < minopp) minopp = b->found[t]; }
        else samother = b->found[t];
    }
    return minopp >= r && samother >= r - 1;
}

/* 列の末尾を表にする */
static void flip(Board *b, int i) {
    if (b->nup[i] == 0 && b->ndown[i] > 0) {
        b->ndown[i]--;
        b->up[i][b->nup[i]++] = g_down[i][b->ndown[i]];
    }
}

static void auto_found(Board *b) {
    for (;;) {
        int did = 0;
        for (int i = 0; i < NCOL; i++) {
            if (!b->nup[i]) continue;
            int c = b->up[i][b->nup[i] - 1];
            if (b->found[suit_of(c)] == rank_of(c) && safe_to_found(b, c)) {
                b->found[suit_of(c)]++; b->nup[i]--; flip(b, i); did = 1;
            }
        }
        for (int k = 0; k < NSTOCK; k++) {
            if (!((b->alive >> k) & 1u)) continue;
            int c = g_stock[k];
            if (b->found[suit_of(c)] != rank_of(c) || !safe_to_found(b, c)) continue;
            /* 3枚ずつのときは、めくり札の一番上でないと使えない */
            if (g_draw != 1) {
                int top = -1;
                for (int j = b->p - 1; j >= 0; j--) if ((b->alive >> j) & 1u) { top = j; break; }
                if (top != k) continue;
            }
            b->found[suit_of(c)]++;
            b->alive &= ~(1u << k);
            did = 1;
        }
        if (!did) return;
    }
}

static int done(const Board *b) {
    return b->found[0] == 13 && b->found[1] == 13 && b->found[2] == 13 && b->found[3] == 13;
}

typedef struct { int kind, from, to, n, score; } Move;
/* kind: 0 山札→組札, 1 山札→列, 2 列→組札, 3 列→列, 4 組札→列, 5 めくる, 6 戻す */

#define MAXD 2000
#define MAXM 160
static Move g_mv[MAXD][MAXM];
static Board g_nb[MAXD];
static Move g_path[MAXD];   /* 崩せたときの手順。あとで別のやり方で再現して確かめる */
static int g_plen;

static int waste_top(const Board *b) {
    for (int j = b->p - 1; j >= 0; j--) if ((b->alive >> j) & 1u) return j;
    return -1;
}

static int gen_moves(const Board *b, Move *mv) {
    int nm = 0;
    int first_empty = -1;
    for (int i = 0; i < NCOL; i++) if (b->nup[i] == 0 && b->ndown[i] == 0) { first_empty = i; break; }

    /* 山札から使える札 */
    int usable[NSTOCK], nu = 0;
    if (g_draw == 1) {
        for (int k = 0; k < NSTOCK; k++) if ((b->alive >> k) & 1u) usable[nu++] = k;
    } else {
        int t = waste_top(b);
        if (t >= 0) usable[nu++] = t;
    }
    for (int x = 0; x < nu && nm < MAXM; x++) {
        int k = usable[x], c = g_stock[k];
        if (b->found[suit_of(c)] == rank_of(c))
            mv[nm++] = (Move){0, k, suit_of(c), 1, 900 + rank_of(c)};
        for (int i = 0; i < NCOL && nm < MAXM; i++) {
            if (b->nup[i] == 0 && b->ndown[i] == 0) {
                if (i == first_empty && rank_of(c) == 12) mv[nm++] = (Move){1, k, i, 1, 400};
            } else if (b->nup[i] && stackable(c, b->up[i][b->nup[i] - 1])) {
                mv[nm++] = (Move){1, k, i, 1, 600};
            }
        }
    }
    /* 列→組札 */
    for (int i = 0; i < NCOL && nm < MAXM; i++) {
        if (!b->nup[i]) continue;
        int c = b->up[i][b->nup[i] - 1];
        if (b->found[suit_of(c)] == rank_of(c))
            mv[nm++] = (Move){2, i, suit_of(c), 1, 900 + rank_of(c)};
    }
    /* 列→列。表になっている並びの、どこからでも切れる */
    for (int i = 0; i < NCOL && nm < MAXM; i++) {
        int n = b->nup[i];
        for (int s = 0; s < n && nm < MAXM; s++) {
            /* s から末尾までがひとつながりか */
            int ok = 1;
            for (int k = s; k + 1 < n; k++)
                if (!stackable(b->up[i][k + 1], b->up[i][k])) { ok = 0; break; }
            if (!ok) continue;
            int card = b->up[i][s];
            for (int j = 0; j < NCOL && nm < MAXM; j++) {
                if (j == i) continue;
                if (b->nup[j] == 0 && b->ndown[j] == 0) {
                    if (j != first_empty) continue;
                    if (rank_of(card) != 12) continue;
                    if (s == 0 && b->ndown[i] == 0) continue;  /* 空列から空列は無意味 */
                    mv[nm++] = (Move){3, i, j, n - s, 350 + (s == 0 ? 30 : 0)};
                } else if (b->nup[j] && stackable(card, b->up[j][b->nup[j] - 1])) {
                    int sc = 500 + (s == 0 && b->ndown[i] > 0 ? 150 : 0);
                    mv[nm++] = (Move){3, i, j, n - s, sc};
                }
            }
        }
    }
    /* 組札→列 */
    for (int f = 0; f < 4 && nm < MAXM; f++) {
        if (!b->found[f]) continue;
        int c = f * 13 + b->found[f] - 1;
        for (int j = 0; j < NCOL && nm < MAXM; j++) {
            if (b->nup[j] == 0 && b->ndown[j] == 0) continue;   /* 空列へ K を戻すのは省く */
            if (b->nup[j] && stackable(c, b->up[j][b->nup[j] - 1]))
                mv[nm++] = (Move){4, f, j, 1, 50};
        }
    }
    /* 3枚ずつのときだけ、めくる手と戻す手 */
    if (g_draw != 1) {
        int rest = 0;
        for (int j = b->p; j < NSTOCK; j++) if ((b->alive >> j) & 1u) { rest = 1; break; }
        if (rest && nm < MAXM) {
            int np = b->p, cnt = 0;
            while (np < NSTOCK && cnt < g_draw) {
                if ((b->alive >> np) & 1u) cnt++;
                np++;
            }
            mv[nm++] = (Move){5, np, 0, 0, 250};
        }
        if (!rest && nm < MAXM) {
            int inw = 0;
            for (int j = 0; j < b->p; j++) if ((b->alive >> j) & 1u) { inw = 1; break; }
            if (inw) mv[nm++] = (Move){6, 0, 0, 0, 240};
        }
    }
    return nm;
}

static void apply_move(Board *b, const Move *m) {
    if (m->kind == 0) { b->found[m->to]++; b->alive &= ~(1u << m->from); }
    else if (m->kind == 1) { b->up[m->to][b->nup[m->to]++] = g_stock[m->from]; b->alive &= ~(1u << m->from); }
    else if (m->kind == 2) { b->found[m->to]++; b->nup[m->from]--; flip(b, m->from); }
    else if (m->kind == 3) {
        int n = b->nup[m->from];
        for (int k = 0; k < m->n; k++)
            b->up[m->to][b->nup[m->to] + k] = b->up[m->from][n - m->n + k];
        b->nup[m->to] += m->n;
        b->nup[m->from] -= m->n;
        flip(b, m->from);
    } else if (m->kind == 4) {
        int c = m->from * 13 + b->found[m->from] - 1;
        b->found[m->from]--;
        b->up[m->to][b->nup[m->to]++] = (signed char)c;
    } else if (m->kind == 5) {
        b->p = (unsigned char)m->from;
    } else {
        b->p = 0;
    }
}

static int dfs(Board *b, int depth) {
    auto_found(b);
    if (done(b)) return 1;
    if (depth <= 0) return 0;
    if (++g_nodes > g_cap) return -1;
    int sa = seen_add(hash_board(b));
    if (sa == 2) return -1;
    if (sa == 1) return 0;
    int d = MAXD - 1 - depth;
    if (d < 0 || d >= MAXD) return 0;
    Move *mv = g_mv[d];
    int nm = gen_moves(b, mv);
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
        if (r == 1) {
            g_path[d] = mv[i];
            if (d >= g_plen) g_plen = d + 1;
            return 1;
        }
        if (r < 0) unknown = 1;
        if (g_nodes > g_cap) return -1;
    }
    return unknown ? -1 : 0;
}

static void setup(Board *b, const int *deck) {
    memset(b, 0, sizeof(*b));
    int p = 52;
    for (int i = 0; i < NCOL; i++) {
        for (int j = 0; j <= i; j++) {
            int c = deck[--p];
            if (j == i) b->up[i][b->nup[i]++] = (signed char)c;
            else g_down[i][b->ndown[i]++] = (signed char)c;
        }
    }
    for (int k = 0; k < NSTOCK; k++) g_stock[k] = (signed char)deck[NSTOCK - 1 - k];
    b->alive = (1u << NSTOCK) - 1;
    b->p = 0;
}

static int solve(const int *deck, int draw, long cap) {
    Board b;
    g_draw = draw;
    setup(&b, deck);
    seen_clear();
    g_nodes = 0; g_cap = cap; g_plen = 0;
    return dfs(&b, MAXD - 1);
}

/* ── 手順の再現 ──
 * 探索で見つけた手順を、盤の持ち方をまるごと変えて（ビットではなく素直な札の並びで）
 * もう一度なぞる。1手ずつ「本当に出せる手か」を別のやり方で確かめて、
 * 最後に52枚ぜんぶ組札に乗ったかを見る。1枚ずつめくる場合だけに使う。 */
typedef struct {
    int c[NCOL][64], n[NCOL], nd[NCOL];   /* nd[i] 枚目までが伏せ札 */
    int f[4];
    int alive[NSTOCK];
} RB;

static int rb_bad;
static void rb_flip(RB *r, int i) {
    if (r->n[i] == r->nd[i] && r->nd[i] > 0) r->nd[i]--;
}
static void rb_auto(RB *r) {
    for (;;) {
        int did = 0;
        for (int i = 0; i < NCOL; i++) {
            if (r->n[i] <= r->nd[i]) continue;
            int c = r->c[i][r->n[i] - 1];
            if (r->f[suit_of(c)] == rank_of(c)) {
                /* safe_to_found と同じ判定を、Board ではなく RB の組札から作り直す */
                Board t; memset(&t, 0, sizeof(t));
                for (int k = 0; k < 4; k++) t.found[k] = (unsigned char)r->f[k];
                if (!safe_to_found(&t, c)) continue;
                r->f[suit_of(c)]++; r->n[i]--; rb_flip(r, i); did = 1;
            }
        }
        for (int k = 0; k < NSTOCK; k++) {
            if (!r->alive[k]) continue;
            int c = g_stock[k];
            if (r->f[suit_of(c)] != rank_of(c)) continue;
            Board t; memset(&t, 0, sizeof(t));
            for (int j = 0; j < 4; j++) t.found[j] = (unsigned char)r->f[j];
            if (!safe_to_found(&t, c)) continue;
            r->f[suit_of(c)]++; r->alive[k] = 0; did = 1;
        }
        if (!did) return;
    }
}
static int replay(const int *deck) {
    RB r; memset(&r, 0, sizeof(r));
    {   /* 配り直す。探索とは別に、ここでもう一度配る */
        int p = 52;
        for (int i = 0; i < NCOL; i++)
            for (int j = 0; j <= i; j++) {
                r.c[i][r.n[i]++] = deck[--p];
                if (j < i) r.nd[i]++;
            }
        for (int k = 0; k < NSTOCK; k++) r.alive[k] = 1;
    }
    rb_bad = 0;
    rb_auto(&r);
    for (int s = 0; s < g_plen; s++) {
        Move *m = &g_path[s];
        if (m->kind == 0) {
            if (!r.alive[m->from]) return -1;
            int c = g_stock[m->from];
            if (suit_of(c) != m->to || r.f[m->to] != rank_of(c)) return -1;
            r.f[m->to]++; r.alive[m->from] = 0;
        } else if (m->kind == 1) {
            if (!r.alive[m->from]) return -1;
            int c = g_stock[m->from], j = m->to;
            if (r.n[j] == 0) { if (rank_of(c) != 12) return -1; }
            else if (!stackable(c, r.c[j][r.n[j] - 1]) || r.n[j] <= r.nd[j]) return -1;
            r.c[j][r.n[j]++] = c; r.alive[m->from] = 0;
        } else if (m->kind == 2) {
            int i = m->from;
            if (r.n[i] <= r.nd[i]) return -1;
            int c = r.c[i][r.n[i] - 1];
            if (suit_of(c) != m->to || r.f[m->to] != rank_of(c)) return -1;
            r.f[m->to]++; r.n[i]--; rb_flip(&r, i);
        } else if (m->kind == 3) {
            int i = m->from, j = m->to, k = m->n;
            if (k <= 0 || r.n[i] - k < r.nd[i]) return -1;
            int st = r.n[i] - k;
            for (int q = st; q + 1 < r.n[i]; q++)
                if (!stackable(r.c[i][q + 1], r.c[i][q])) return -1;
            int card = r.c[i][st];
            if (r.n[j] == 0) { if (rank_of(card) != 12) return -1; }
            else if (!stackable(card, r.c[j][r.n[j] - 1]) || r.n[j] <= r.nd[j]) return -1;
            for (int q = 0; q < k; q++) r.c[j][r.n[j] + q] = r.c[i][st + q];
            r.n[j] += k; r.n[i] -= k; rb_flip(&r, i);
        } else if (m->kind == 4) {
            int f = m->from, j = m->to;
            if (r.f[f] <= 0 || r.n[j] == 0 || r.n[j] <= r.nd[j]) return -1;
            int c = f * 13 + r.f[f] - 1;
            if (!stackable(c, r.c[j][r.n[j] - 1])) return -1;
            r.f[f]--; r.c[j][r.n[j]++] = c;
        } else return -1;   /* 1枚ずつのときは めくる／戻す は出てこない */
        rb_auto(&r);
    }
    if (r.f[0] != 13 || r.f[1] != 13 || r.f[2] != 13 || r.f[3] != 13) return 0;
    for (int i = 0; i < NCOL; i++) if (r.n[i] != 0) return 0;
    for (int k = 0; k < NSTOCK; k++) if (r.alive[k]) return 0;
    return 1;
}

/* ── コマンド ── */

static void cmd_solve(int n, uint64_t seed, int draw, long cap) {
    seed_rng(seed);
    int win = 0, no = 0, unk = 0;
    for (int t = 0; t < n; t++) {
        int deck[52];
        shuffle_deck(deck);
        int r = solve(deck, draw, cap);
        if (r == 1) win++; else if (r == 0) no++; else unk++;
        if ((t + 1) % 50 == 0) {
            printf("  %d/%d  崩せた %d / 崩せないと確かめた %d / 打ち切り %d\n", t + 1, n, win, no, unk);
            fflush(stdout);
        }
    }
    printf("\n■ クロンダイク（%d枚ずつめくる）%d回\n", draw, n);
    printf("  崩す手順が見つかった配り: %d / %d = %.2f%%\n", win, n, 100.0 * win / n);
    printf("  崩せないと確かめた配り: %d（%.2f%%）\n", no, 100.0 * no / n);
    printf("  打ち切り: %d（%.2f%%）\n", unk, 100.0 * unk / n);
}

/* 同じ配りを1枚ずつと3枚ずつの両方で解いて、結果を突き合わせる。
 * 1枚ずつなら山札はいつでも全部使えるので、3枚ずつで打てる手は1枚ずつでも打てる。
 * だから「1枚ずつでは崩せないと確かめたのに3枚ずつでは崩せた」は出てはいけない。 */
static void cmd_pair(int n, uint64_t seed, long cap) {
    seed_rng(seed);
    int tab[3][3];
    memset(tab, 0, sizeof(tab));
    int only1 = 0, bad = 0;
    for (int t = 0; t < n; t++) {
        int deck[52];
        shuffle_deck(deck);
        int a = solve(deck, 1, cap);
        int c = solve(deck, 3, cap);
        int ia = a == 1 ? 0 : (a == 0 ? 1 : 2);
        int ic = c == 1 ? 0 : (c == 0 ? 1 : 2);
        tab[ia][ic]++;
        if (a == 1 && c == 0) only1++;        /* 1枚ずつなら崩せるのに、3枚ずつだと崩せない */
        if (a == 0 && c == 1) bad++;
        if ((t + 1) % 25 == 0) { printf("  %d/%d\n", t + 1, n); fflush(stdout); }
    }
    const char *nm[3] = { "崩せた", "崩せないと確かめた", "打ち切り" };
    printf("\n■ 同じ配りを1枚ずつと3枚ずつで比べる（%d配り・1配りあたり%ld手まで）\n", n, cap);
    printf("    %-20s | %-10s %-20s %-10s\n", "1枚ずつ \\ 3枚ずつ", nm[0], nm[1], nm[2]);
    for (int i = 0; i < 3; i++) {
        printf("    %-20s | %-10d %-20d %-10d\n", nm[i], tab[i][0], tab[i][1], tab[i][2]);
    }
    printf("  1枚ずつなら崩せるのに3枚ずつでは崩せないと確かめた配り: %d / %d = %.2f%%\n",
           only1, n, 100.0 * only1 / n);
    printf("  1枚ずつで崩せないと確かめたのに3枚ずつで崩せた配り: %d（0であるべき）\n", bad);
}

static void cmd_stats(int n, uint64_t seed) {
    seed_rng(seed);
    int acefree_hist[5];
    memset(acefree_hist, 0, sizeof(acefree_hist));
    long ace_sum = 0, kingtop = 0, upruns = 0;
    long aces_in_stock = 0, mv1 = 0, mv3 = 0;
    int h1[32], h3[32];
    memset(h1, 0, sizeof(h1)); memset(h3, 0, sizeof(h3));
    for (int t = 0; t < n; t++) {
        int deck[52];
        shuffle_deck(deck);
        Board b;
        g_draw = 1;
        setup(&b, deck);
        int fa = 0;
        for (int i = 0; i < NCOL; i++) if (rank_of(b.up[i][0]) == 0) fa++;
        acefree_hist[fa > 4 ? 4 : fa]++;
        ace_sum += fa;
        for (int i = 0; i < NCOL; i++) if (rank_of(b.up[i][0]) == 12) kingtop++;
        int st = 0;
        for (int k = 0; k < NSTOCK; k++) if (rank_of(g_stock[k]) == 0) st++;
        aces_in_stock += st;
        /* 最初から場札どうしで重ねられる組 */
        for (int i = 0; i < NCOL; i++)
            for (int j = 0; j < NCOL; j++)
                if (i != j && stackable(b.up[i][0], b.up[j][0])) upruns++;
        /* 配った直後に指せる手の数（1枚ずつ／3枚ずつ） */
        Move mv[MAXM];
        g_draw = 1;
        { int k = gen_moves(&b, mv); mv1 += k; if (k < 32) h1[k]++; }
        g_draw = 3;
        { int k = gen_moves(&b, mv); mv3 += k; if (k < 32) h3[k]++; }
        g_draw = 1;
    }
    printf("\n■ 配りそのものの性質（%d回）\n", n);
    printf("  最初から表に出ている A の枚数: 平均 %.3f枚（理屈のうえでは 4×7/52 = %.3f枚）\n",
           (double)ace_sum / n, 4.0 * 7 / 52);
    for (int k = 0; k <= 4; k++)
        printf("    %d枚 %.2f%%\n", k, 100.0 * acefree_hist[k] / n);
    printf("  山札24枚に入っている A の枚数: 平均 %.3f枚（理屈のうえでは 4×24/52 = %.3f枚）\n",
           (double)aces_in_stock / n, 4.0 * 24 / 52);
    printf("  最初から表に出ている K の枚数: 平均 %.3f枚（理屈のうえでは 4×7/52 = %.3f枚）\n",
           (double)kingtop / n, 4.0 * 7 / 52);
    printf("  最初から場札どうしで重ねられる組: 平均 %.4f組（理屈のうえでは 42×(12/13)×(2/51) = %.4f組）\n",
           (double)upruns / n, 42.0 * (12.0 / 13.0) * (2.0 / 51.0));
    printf("  配った直後に指せる手の数（組札へ送る手・めくる手を含む）\n");
    printf("    1枚ずつめくる: 平均 %.2f手\n", (double)mv1 / n);
    for (int k = 0; k < 32; k++) if (h1[k]) printf("      %2d手 %.2f%%\n", k, 100.0 * h1[k] / n);
    printf("    3枚ずつめくる: 平均 %.2f手\n", (double)mv3 / n);
    for (int k = 0; k < 32; k++) if (h3[k]) printf("      %2d手 %.2f%%\n", k, 100.0 * h3[k] / n);
}

static void cmd_check(void) {
    printf("[1] 配り方\n");
    {
        int deck[52];
        for (int i = 0; i < 52; i++) deck[i] = i;
        Board b; g_draw = 1; setup(&b, deck);
        printf("    列ごとの枚数（伏せ+表）:");
        int sum = 0;
        for (int i = 0; i < NCOL; i++) { printf(" %d", b.ndown[i] + b.nup[i]); sum += b.ndown[i] + b.nup[i]; }
        printf("（1,2,3,4,5,6,7 であるべき。合計 %d）\n", sum);
        if (sum != 28) exit(1);
        for (int i = 0; i < NCOL; i++) if (b.ndown[i] + b.nup[i] != i + 1) exit(1);
        for (int i = 0; i < NCOL; i++) if (b.nup[i] != 1) exit(1);
        printf("    山札: %d枚（24であるべき）\n", NSTOCK);
        /* 28 + 24 = 52、札がだぶっていないこと */
        int seen[52]; memset(seen, 0, sizeof(seen));
        for (int i = 0; i < NCOL; i++) {
            for (int k = 0; k < b.ndown[i]; k++) seen[(int)g_down[i][k]]++;
            for (int k = 0; k < b.nup[i]; k++) seen[(int)b.up[i][k]]++;
        }
        for (int k = 0; k < NSTOCK; k++) seen[(int)g_stock[k]]++;
        for (int c = 0; c < 52; c++) if (seen[c] != 1) { printf("    ★札がだぶっている★\n"); exit(1); }
        printf("    52枚がちょうど1枚ずつ: OK\n");
    }

    printf("[2] 「崩せた」と言った手順を、別のやり方でなぞり直せるか\n");
    {
        seed_rng(20251221);
        int tried = 0, ok = 0, illegal = 0, notdone = 0;
        for (int t = 0; t < 120 && tried < 60; t++) {
            int deck[52];
            shuffle_deck(deck);
            if (solve(deck, 1, 3000000L) != 1) continue;
            tried++;
            int v = replay(deck);
            if (v == 1) ok++; else if (v < 0) illegal++; else notdone++;
        }
        printf("    %d本の手順をなぞり直し: 最後まで通った %d / 出せない手が混ざっていた %d / 52枚そろわなかった %d\n",
               tried, ok, illegal, notdone);
        printf("    （出せない手・そろわなかった はどちらも 0 であるべき）\n");
        if (illegal != 0 || notdone != 0 || ok != tried) exit(1);
    }

    printf("[2b] 組札へ送るだけで終わる配り\n");
    {
        /* 場札28枚を A〜7 の4マークぶん、山札24枚を 8〜K の4マークぶんにして、
           各列が「表の札から順に数が1つずつ上がる」ように並べた配り。
           場札はめくれた順にそのまま組札へ送れて、そのあと山札も順に送れる。
           場札を1枚も動かさずに崩せるので、崩せることが紙の上で分かる。
           各列の表になる順:
             7列目 ♠A ♠2 ♠3 ♠4 ♠5 ♠6 ♠7   6列目 ♥A〜♥6   5列目 ♦A〜♦5
             4列目 ♣A〜♣4   3列目 ♥7 ♦6 ♦7   2列目 ♣5 ♣6   1列目 ♣7 */
        static const int EASY[52] = {
            7, 8, 9, 10, 11, 12, 20, 21, 22, 23, 24, 25, 33, 34, 35, 36, 37, 38,
            46, 47, 48, 49, 50, 51, 0, 1, 2, 3, 4, 5, 6, 13, 14, 15, 16, 17, 18,
            26, 27, 28, 29, 30, 39, 40, 41, 42, 19, 31, 32, 43, 44, 45 };
        int seen[52]; memset(seen, 0, sizeof(seen));
        for (int i = 0; i < 52; i++) seen[EASY[i]]++;
        for (int c = 0; c < 52; c++) if (seen[c] != 1) { printf("    ★札がだぶっている★\n"); exit(1); }
        for (int dr = 1; dr <= 3; dr += 2) {
            int r2 = solve(EASY, dr, 20000000L);
            printf("    %d枚ずつめくる: %s（「崩せる」であるべき）、%d手\n", dr,
                   r2 == 1 ? "崩せる" : (r2 == 0 ? "崩せない" : "打ち切り"), g_plen);
            if (r2 != 1) exit(1);
        }
    }

    printf("[3] 1枚ずつめくるときは、山札の順番を変えても結果が変わらないか\n");
    {
        /* 山札を何度でも戻せるので、めくる順番は結果に関係ないはず。
           同じ配りの山札だけを並べ替えて、判定が一致するか確かめる。 */
        seed_rng(4242);
        int same = 0, diff = 0;
        for (int t = 0; t < 40; t++) {
            int deck[52];
            shuffle_deck(deck);
            int a = solve(deck, 1, 3000000L);
            int deck2[52];
            memcpy(deck2, deck, sizeof(deck));
            /* 先頭24枚（山札になる部分）だけ逆順にする */
            for (int i = 0; i < 12; i++) {
                int t2 = deck2[i]; deck2[i] = deck2[23 - i]; deck2[23 - i] = t2;
            }
            int c = solve(deck2, 1, 3000000L);
            if (a == c) same++; else diff++;
        }
        printf("    40配り: 一致 %d / 食い違い %d（打ち切りで変わることはある）\n", same, diff);
    }

    printf("[4] 3枚ずつより1枚ずつのほうが崩しやすいか（同じ配りで比べる）\n");
    {
        /* 1枚ずつなら山札の札はいつでも全部使えるので、3枚ずつで打てる手は
           1枚ずつでも必ず打てる。だから「3枚ずつで崩せるのに1枚ずつでは
           どう打っても崩せない」はありえない。
           打ち切りは別扱いにする（崩せないと確かめたわけではないため）。 */
        seed_rng(777);
        int one = 0, three = 0, bad = 0, cut1 = 0;
        for (int t = 0; t < 60; t++) {
            int deck[52];
            shuffle_deck(deck);
            int a = solve(deck, 1, 5000000L);
            int c = solve(deck, 3, 5000000L);
            if (a == 1) one++;
            if (c == 1) three++;
            if (a < 0) cut1++;
            if (c == 1 && a == 0) bad++;   /* 1枚ずつで「崩せない」と確かめたのに 3枚ずつで崩せた */
        }
        printf("    60配り: 1枚ずつで崩せた %d / 3枚ずつで崩せた %d / 1枚ずつが打ち切り %d\n",
               one, three, cut1);
        printf("    1枚ずつで崩せないと確かめたのに3枚ずつで崩せた回数: %d（0であるべき）\n", bad);
        if (bad != 0) exit(1);
    }

    printf("[5] 手がひとつも出せない配り（紙の上で崩せないと分かるもの）\n");
    {
        /* 表に出ている7枚を 2 が4枚と K が3枚にして、
           A4枚と Q4枚をぜんぶ伏せ札に押し込む。
             * K は空いた列にしか動かせない。空いた列はない
             * 2 の上に乗るのは A（逆色）だけ。A は全部伏せ札
             * K の上に乗るのは Q（逆色）だけ。Q は全部伏せ札
             * 2 が乗れるのは 3（逆色）の上だけ。表に 3 はない
             * 組札は空なので、組札から場札へ戻すこともできない
             * 山札に A はないので、組札を始めることもできない
           つまり最初から出せる手がひとつもない。1枚ずつなら
           山札はいつでも全部見られるので、めくっても何も変わらない。 */
        int up_pos[NCOL] = {51, 49, 46, 42, 37, 31, 24};  /* 表になる札が入る位置 */
        int face[NCOL] = {1, 14, 27, 40, 12, 25, 38};     /* 2♠2♥2♦2♣ と K♠K♥K♦ */
        int deck[52];
        for (int i = 0; i < 52; i++) deck[i] = -1;
        for (int i = 0; i < NCOL; i++) deck[up_pos[i]] = face[i];
        int used[52]; memset(used, 0, sizeof(used));
        for (int i = 0; i < NCOL; i++) used[face[i]] = 1;
        /* 山札 deck[0..23] には A（rank 0）も Q（rank 11）も入れない */
        int w = 0;
        for (int c = 0; c < 52 && w < NSTOCK; c++) {
            if (used[c] || rank_of(c) == 0 || rank_of(c) == 11) continue;
            deck[w++] = c; used[c] = 1;
        }
        if (w != NSTOCK) { printf("    ★山札を作れなかった★\n"); exit(1); }
        /* 残りを伏せ札の位置へ */
        for (int c = 0; c < 52; c++) {
            if (used[c]) continue;
            for (int i = 24; i < 52; i++) if (deck[i] < 0) { deck[i] = c; used[c] = 1; break; }
        }
        for (int i = 0; i < 52; i++) if (deck[i] < 0) { printf("    ★並べきれなかった★\n"); exit(1); }
        int chk[52]; memset(chk, 0, sizeof(chk));
        for (int i = 0; i < 52; i++) chk[deck[i]]++;
        for (int c = 0; c < 52; c++) if (chk[c] != 1) { printf("    ★札がだぶっている★\n"); exit(1); }
        /* 本当に表が 2 と K だけ、山札に A も Q もないことを確かめてから解かせる */
        for (int i = 0; i < NCOL; i++) {
            int rr = rank_of(deck[up_pos[i]]);
            if (rr != 1 && rr != 12) { printf("    ★表が 2 でも K でもない★\n"); exit(1); }
        }
        for (int k = 0; k < NSTOCK; k++)
            if (rank_of(deck[k]) == 0 || rank_of(deck[k]) == 11) { printf("    ★山札に A か Q がある★\n"); exit(1); }
        g_draw = 1;
        Board b; setup(&b, deck);
        Move mv[MAXM];
        int nm = gen_moves(&b, mv);
        printf("    最初に出せる手の数: %d（0であるべき）\n", nm);
        if (nm != 0) exit(1);
        int rr = solve(deck, 1, 1000000L);
        printf("    探索の答え: %s（「崩せない」であるべき）\n",
               rr == 1 ? "崩せる" : (rr == 0 ? "崩せない" : "打ち切り"));
        if (rr != 0) exit(1);
    }
    printf("検算すべて通過\n");
}

int main(int argc, char **argv) {
    setvbuf(stdout, NULL, _IOLBF, 0);
    g_seen = calloc((size_t)HSIZE, sizeof(uint64_t));
    g_touch = malloc((size_t)(HFILL + 16) * sizeof(uint32_t));
    if (!g_seen || !g_touch) { fprintf(stderr, "memory\n"); return 1; }
    const char *cmd = argc > 1 ? argv[1] : "check";
    if (!strcmp(cmd, "solve"))
        cmd_solve(atoi(argv[2]), (uint64_t)atoll(argv[3]),
                  argc > 4 ? atoi(argv[4]) : 1, argc > 5 ? atol(argv[5]) : 5000000L);
    else if (!strcmp(cmd, "pair"))
        cmd_pair(atoi(argv[2]), (uint64_t)atoll(argv[3]), argc > 4 ? atol(argv[4]) : 20000000L);
    else if (!strcmp(cmd, "stats"))
        cmd_stats(atoi(argv[2]), (uint64_t)atoll(argv[3]));
    else
        cmd_check();
    free(g_seen); free(g_touch);
    return 0;
}
