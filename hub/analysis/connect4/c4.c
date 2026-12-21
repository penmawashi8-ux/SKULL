/*
 * 四目並べ（Connect Four）の完全解析
 *
 * サイトのゲーム: hub/public/play/connect4/index.html
 * そちらと同じルールを実装してある。
 *   ・列の下から詰まる
 *   ・タテ・ヨコ・ナナメのどれかに自分の石が4つ並んだら勝ち
 *   ・盤が全部埋まったら引き分け
 *   ・オリジナルルール「いわ」: 一番下の段のどこか1マスに岩があり、
 *     そのマスは誰も使えない。石は岩の上に積み上がる。
 *
 * ビルド:
 *   gcc -O2 -o c4 c4.c
 *
 * 使い方:
 *   ./c4 check                 検算（全部で12項目）
 *   ./c4 board W H [岩列]      盤の形を表示
 *   ./c4 solve W H [岩列]      空の盤を読み切る
 *   ./c4 first W H [岩列]      最初の一手それぞれを読み切る
 *   ./c4 rocks W H             岩を置く列を総当たりで変えて読み切る
 *   ./c4 count W H             到達できる局面を全部数える
 *   ./c4 line W H 岩列 "手,手" 手順を再生して盤と評価を出す
 *   ./c4 replay W H 岩列 "手,手" 手順を再生して盤だけ出す（照合用）
 *   ./c4 best W H 岩列 "手,手"   その局面の最善手をぜんぶ出す
 *   ./c4 pv W H [岩列]         最善手をたどって何手目で決まるか数える
 *   ./c4 cmp W H               枝刈りあり／なしで同じ答えになるか
 *
 * 岩列は 0 起点の列番号。-1 または省略で岩なし。
 */

#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#include <stdarg.h>
#include <time.h>

/* ────────────────────────────────────────────────────────────
 * 盤
 *
 * 1列を H+1 ビット使う。下から row=0,1,...,H-1 が実際のマスで、
 * row=H は番人（いつも0）。列をまたいだ誤検出を防ぐために要る。
 * ビット番号 = col*(H+1) + row
 * ──────────────────────────────────────────────────────────── */

static int W = 7;            /* 列数 */
static int H = 6;            /* 段数 */
static int SLOTS = 42;       /* 実際に石が置けるマスの数（岩を除く） */
static uint64_t BOARD = 0;   /* 実際のマス全部 */
static uint64_t BOTTOM = 0;  /* 各列の一番下 */
static uint64_t ROCK = 0;    /* 岩のマス */
static int ROCKCOL = -1;

#define MAXBITS 64

static uint64_t bottom_col(int c) { return 1ULL << (c * (H + 1)); }
static uint64_t top_col(int c)    { return 1ULL << (H - 1 + c * (H + 1)); }
static uint64_t col_mask(int c)   { return ((1ULL << H) - 1) << (c * (H + 1)); }

static int setup(int w, int h, int rockcol)
{
    if (w < 1 || h < 1) return 0;
    if (w * (h + 1) > MAXBITS) return 0;
    W = w; H = h; ROCKCOL = rockcol;
    BOARD = 0; BOTTOM = 0;
    for (int c = 0; c < W; c++) { BOARD |= col_mask(c); BOTTOM |= bottom_col(c); }
    ROCK = 0;
    if (rockcol >= 0) {
        if (rockcol >= W) return 0;
        ROCK = bottom_col(rockcol);
    }
    SLOTS = W * H - (ROCK ? 1 : 0);
    return 1;
}

/* 局面。position は手番側の石だけ。mask は石と岩の両方。 */
typedef struct { uint64_t position, mask; int moves; } Pos;

static Pos pos_init(void)
{
    Pos p;
    p.position = 0;
    p.mask = ROCK;
    p.moves = 0;
    return p;
}

static int can_play(const Pos *p, int c) { return !(p->mask & top_col(c)); }

static void play_col(Pos *p, int c)
{
    p->position ^= (p->mask ^ ROCK);
    p->mask |= p->mask + bottom_col(c);
    p->moves++;
}

static void play_mask(Pos *p, uint64_t m)
{
    p->position ^= (p->mask ^ ROCK);
    p->mask |= m;
    p->moves++;
}

/* 置ける手のビット集合（各列でいま石が乗るマス） */
static uint64_t moves_of(const Pos *p) { return (p->mask + BOTTOM) & BOARD; }

/* 4つ並んでいるか（position は片方の石だけ） */
static int aligned(uint64_t pos)
{
    int h1 = H + 1;
    uint64_t m;
    /* タテ */
    m = pos & (pos >> 1);
    if (m & (m >> 2)) return 1;
    /* ヨコ */
    m = pos & (pos >> h1);
    if (m & (m >> (2 * h1))) return 1;
    /* ナナメ ／ */
    m = pos & (pos >> H);
    if (m & (m >> (2 * H))) return 1;
    /* ナナメ ＼ */
    m = pos & (pos >> (H + 2));
    if (m & (m >> (2 * (H + 2)))) return 1;
    return 0;
}

/* その石の置き方で4つ並ぶ空きマスの集合 */
static uint64_t winning_spots(uint64_t position, uint64_t mask)
{
    int h1 = H + 1, h2 = H + 2;
    uint64_t r, p;

    /* タテ */
    r = (position << 1) & (position << 2) & (position << 3);

    /* ヨコ */
    p = (position << h1) & (position << (2 * h1));
    r |= p & (position << (3 * h1));
    r |= p & (position >> h1);
    p = (position >> h1) & (position >> (2 * h1));
    r |= p & (position << h1);
    r |= p & (position >> (3 * h1));

    /* ナナメ ／ */
    p = (position << H) & (position << (2 * H));
    r |= p & (position << (3 * H));
    r |= p & (position >> H);
    p = (position >> H) & (position >> (2 * H));
    r |= p & (position << H);
    r |= p & (position >> (3 * H));

    /* ナナメ ＼ */
    p = (position << h2) & (position << (2 * h2));
    r |= p & (position << (3 * h2));
    r |= p & (position >> h2);
    p = (position >> h2) & (position >> (2 * h2));
    r |= p & (position << h2);
    r |= p & (position >> (3 * h2));

    return r & (BOARD ^ mask);
}

static uint64_t opp_stones(const Pos *p) { return (p->mask ^ ROCK) ^ p->position; }

static uint64_t my_winning(const Pos *p)  { return winning_spots(p->position, p->mask); }
static uint64_t opp_winning(const Pos *p) { return winning_spots(opp_stones(p), p->mask); }

/* 置ける手のうち、置いても相手に即負けしないもの */
static uint64_t non_losing(const Pos *p)
{
    uint64_t poss = moves_of(p);
    uint64_t ow = opp_winning(p) & poss;
    if (ow) {
        if (ow & (ow - 1)) return 0;   /* 2か所以上は防げない */
        poss = ow;
    }
    /* 真上が相手の勝ちになるマスには置けない */
    return poss & ~(opp_winning(p) >> 1);
}

static int popcount64(uint64_t x) { int n = 0; while (x) { x &= x - 1; n++; } return n; }

/* その手を指したあと自分が作る「次に勝てるマス」の数（手の並べ替え用） */
static int move_score(const Pos *p, uint64_t m)
{
    return popcount64(winning_spots(p->position | m, p->mask | m));
}

/* ────────────────────────────────────────────────────────────
 * 置換表
 * ──────────────────────────────────────────────────────────── */

static uint64_t *tt_key = NULL;
static int8_t   *tt_val = NULL;
static int8_t   *tt_flag = NULL;   /* 1=上限 2=下限 */
static uint64_t TTSIZE = 0;
static int g_usett = 1;

static void tt_alloc(int bits)
{
    free(tt_key); free(tt_val); free(tt_flag);
    TTSIZE = 1ULL << bits;
    tt_key = calloc(TTSIZE, sizeof(uint64_t));
    tt_val = calloc(TTSIZE, sizeof(int8_t));
    tt_flag = calloc(TTSIZE, sizeof(int8_t));
    if (!tt_key || !tt_val || !tt_flag) { fprintf(stderr, "置換表が確保できない\n"); exit(1); }
}

static void tt_free(void)
{
    free(tt_key); free(tt_val); free(tt_flag);
    tt_key = NULL; tt_val = NULL; tt_flag = NULL; TTSIZE = 0;
}

static void tt_clear(void)
{
    if (tt_key) {
        memset(tt_key, 0, TTSIZE * sizeof(uint64_t));
        memset(tt_val, 0, TTSIZE);
        memset(tt_flag, 0, TTSIZE);
    }
}

static uint64_t pos_key(const Pos *p) { return p->position + p->mask; }

static uint64_t tt_index(uint64_t key)
{
    uint64_t x = key * 0x9E3779B97F4A7C15ULL;
    x ^= x >> 29;
    return x & (TTSIZE - 1);
}

static int tt_get(uint64_t key, int8_t *val, int8_t *flag)
{
    if (!g_usett || !tt_key) return 0;
    uint64_t i = tt_index(key);
    if (tt_key[i] == key + 1) { *val = tt_val[i]; *flag = tt_flag[i]; return 1; }
    return 0;
}

static void tt_put(uint64_t key, int8_t val, int8_t flag)
{
    if (!g_usett || !tt_key) return;
    uint64_t i = tt_index(key);
    tt_key[i] = key + 1;
    tt_val[i] = val;
    tt_flag[i] = flag;
}

/* ────────────────────────────────────────────────────────────
 * 探索
 *
 * 評価値は「勝った側の石の数が少ないほど大きい」ようにしてある。
 * 引き分け 0、手番側の勝ち +(SLOTS+1-moves)/2、負けはその符号違い。
 * ──────────────────────────────────────────────────────────── */

static long long g_nodes = 0;

static int negamax(const Pos *p, int alpha, int beta)
{
    g_nodes++;

    uint64_t nl = non_losing(p);
    if (nl == 0) return -(SLOTS - p->moves) / 2;          /* どう置いても負け */
    if (p->moves >= SLOTS - 2) return 0;                   /* 引き分け確定 */

    int lo = -(SLOTS - 2 - p->moves) / 2;                   /* 下限 */
    if (alpha < lo) { alpha = lo; if (alpha >= beta) return alpha; }
    int hi = (SLOTS - 1 - p->moves) / 2;                    /* 上限 */
    if (beta > hi) { beta = hi; if (alpha >= beta) return beta; }

    uint64_t key = pos_key(p);
    int8_t tv, tf;
    if (tt_get(key, &tv, &tf)) {
        if (tf == 1) {                                      /* 上限 */
            int v = tv + lo - 1;
            if (beta > v) { beta = v; if (alpha >= beta) return beta; }
        } else {                                            /* 下限 */
            int v = tv + lo - 1;
            if (alpha < v) { alpha = v; if (alpha >= beta) return alpha; }
        }
    }

    /* 手を並べ替える */
    uint64_t ms[MAXBITS];
    int sc[MAXBITS], n = 0;
    for (int c = 0; c < W; c++) {
        if (!can_play(p, c)) continue;
        uint64_t m = (p->mask | (p->mask + bottom_col(c))) ^ p->mask;
        if (!(m & nl)) continue;
        int s = move_score(p, m) * 64 + (W - 1 - abs(2 * c - (W - 1)));
        int i = n++;
        while (i > 0 && sc[i - 1] < s) { sc[i] = sc[i - 1]; ms[i] = ms[i - 1]; i--; }
        sc[i] = s; ms[i] = m;
    }

    int best = alpha;
    for (int i = 0; i < n; i++) {
        Pos q = *p;
        play_mask(&q, p->mask | ms[i]);
        int s = -negamax(&q, -beta, -best);
        if (s >= beta) { tt_put(key, (int8_t)(s - lo + 1), 2); return s; }
        if (s > best) best = s;
    }
    tt_put(key, (int8_t)(best - lo + 1), 1);
    return best;
}

/* 空の盤から読み切る。weak なら勝ち負けだけ（±1/0）。 */
static int solve_pos(const Pos *p, int weak)
{
    g_nodes = 0;
    if (my_winning(p) & moves_of(p)) return (SLOTS + 1 - p->moves) / 2;
    int min = -(SLOTS - p->moves) / 2;
    int max = (SLOTS + 1 - p->moves) / 2;
    if (weak) { min = -1; max = 1; }
    while (min < max) {
        int med = min + (max - min) / 2;
        if (med <= 0 && min / 2 < med) med = min / 2;
        else if (med >= 0 && max / 2 > med) med = max / 2;
        int r = negamax(p, med, med + 1);
        if (r <= med) max = r; else min = r;
    }
    return min;
}

/* ────────────────────────────────────────────────────────────
 * 素直な実装（検算用）: ビット演算を使わず、盤を配列で持つ
 * ──────────────────────────────────────────────────────────── */

typedef struct { int g[16][16]; int hgt[16]; int moves; int side; } Grid;
/* g[c][r]: 0=空 1=先手 2=後手 3=岩 */

static void grid_init(Grid *G)
{
    memset(G, 0, sizeof(*G));
    for (int c = 0; c < W; c++) G->hgt[c] = 0;
    if (ROCKCOL >= 0) { G->g[ROCKCOL][0] = 3; G->hgt[ROCKCOL] = 1; }
    G->moves = 0; G->side = 1;
}

static int grid_can(const Grid *G, int c) { return G->hgt[c] < H; }

static void grid_play(Grid *G, int c)
{
    G->g[c][G->hgt[c]++] = G->side;
    G->side = 3 - G->side;
    G->moves++;
}

/* 誰かが4つ並べているか（1 か 2 を返す。いなければ 0） */
static int grid_winner(const Grid *G)
{
    static const int dc[4] = {1, 0, 1, 1};
    static const int dr[4] = {0, 1, 1, -1};
    for (int c = 0; c < W; c++)
        for (int r = 0; r < H; r++) {
            int v = G->g[c][r];
            if (v != 1 && v != 2) continue;
            for (int d = 0; d < 4; d++) {
                int k = 1;
                while (k < 4) {
                    int cc = c + dc[d] * k, rr = r + dr[d] * k;
                    if (cc < 0 || cc >= W || rr < 0 || rr >= H) break;
                    if (G->g[cc][rr] != v) break;
                    k++;
                }
                if (k == 4) return v;
            }
        }
    return 0;
}

/* 素直なミニマックス（枝刈りなし・置換表なし） */
static long long g_plain_nodes = 0;

/* 呼ぶ側は「まだ誰も4つ並べていない局面」を渡すこと。
 * 評価値の決め方はビット盤の探索とそろえてある。
 *   いま指して4つ並ぶ  → (SLOTS + 1 - 置いてある石の数) / 2
 *   盤が埋まった       → 0
 */
static int grid_plain(Grid *G)
{
    g_plain_nodes++;
    if (G->moves >= SLOTS) return 0;
    int best = -1000;
    for (int c = 0; c < W; c++) {
        if (!grid_can(G, c)) continue;
        Grid Q = *G;
        grid_play(&Q, c);
        int s;
        if (grid_winner(&Q)) s = (SLOTS + 1 - G->moves) / 2;
        else if (Q.moves >= SLOTS) s = 0;
        else s = -grid_plain(&Q);
        if (s > best) best = s;
    }
    return best;
}

/* ────────────────────────────────────────────────────────────
 * 表示
 * ──────────────────────────────────────────────────────────── */

static void print_board(const Pos *p)
{
    uint64_t me = p->position, you = opp_stones(p);
    if (p->moves % 2 == 1) { uint64_t t = me; me = you; you = t; }  /* 先手を ● に固定 */
    for (int r = H - 1; r >= 0; r--) {
        printf("  ");
        for (int c = 0; c < W; c++) {
            uint64_t b = 1ULL << (c * (H + 1) + r);
            if (ROCK & b) printf("岩");
            else if (me & b) printf("●");
            else if (you & b) printf("○");
            else printf("・");
        }
        printf("\n");
    }
    printf("  ");
    for (int c = 0; c < W; c++) printf("%d ", c);
    printf("\n");
}

static const char *verdict(int score)
{
    if (score > 0) return "手番の勝ち";
    if (score < 0) return "手番の負け";
    return "引き分け";
}

static double now(void)
{
    struct timespec ts;
    clock_gettime(CLOCK_MONOTONIC, &ts);
    return ts.tv_sec + ts.tv_nsec * 1e-9;
}

/* ────────────────────────────────────────────────────────────
 * 到達局面を数える
 * ──────────────────────────────────────────────────────────── */

static uint64_t *cnt_tab = NULL;
static uint64_t cnt_size = 0, cnt_used = 0;

static int cnt_insert(uint64_t key)
{
    uint64_t x = (key + 1) * 0x9E3779B97F4A7C15ULL;
    x ^= x >> 29;
    if (cnt_used * 10 >= cnt_size * 7) {
        fprintf(stderr, "表が足りない（%llu / %llu）。C4_CNT でビット数を増やす\n",
                (unsigned long long)cnt_used, (unsigned long long)cnt_size);
        exit(2);
    }
    uint64_t i = x & (cnt_size - 1);
    while (cnt_tab[i]) {
        if (cnt_tab[i] == key + 1) return 0;
        i = (i + 1) & (cnt_size - 1);
    }
    cnt_tab[i] = key + 1;
    cnt_used++;
    return 1;
}

static uint64_t g_byply[64];

static void count_dfs(const Pos *p)
{
    if (!cnt_insert(pos_key(p))) return;
    g_byply[p->moves]++;
    if (aligned(opp_stones(p))) return;      /* 直前の手で勝ちが決まった */
    if (p->moves >= SLOTS) return;
    for (int c = 0; c < W; c++) {
        if (!can_play(p, c)) continue;
        Pos q = *p;
        play_col(&q, c);
        count_dfs(&q);
    }
}

/* ────────────────────────────────────────────────────────────
 * コマンド
 * ──────────────────────────────────────────────────────────── */

/* 評価値どおりに進む手を1つ選ぶ。終局なら -1 */
static int best_move(const Pos *p, int score)
{
    for (int c = 0; c < W; c++) {
        if (!can_play(p, c)) continue;
        Pos q = *p;
        play_col(&q, c);
        if (aligned(opp_stones(&q))) {
            if (score == (SLOTS + 1 - p->moves) / 2) return c;
            continue;
        }
        if (q.moves >= SLOTS) { if (score == 0) return c; continue; }
        if (-solve_pos(&q, 0) == score) return c;
    }
    return -1;
}

/* 最善手を最後までたどって、何手目でどちらが勝つかを実際に数える */
static void cmd_pv(void)
{
    Pos p = pos_init();
    tt_clear();
    int s = solve_pos(&p, 0);
    printf("盤 %d列×%d段", W, H);
    if (ROCKCOL >= 0) printf("  いわ 列%d", ROCKCOL);
    printf("\n");
    printf("空の盤の評価値 %d（%s）\n", s, verdict(s));
    printf("手順: ");
    int ply = 0;
    for (;;) {
        if (aligned(opp_stones(&p))) break;
        if (p.moves >= SLOTS) break;
        int c = best_move(&p, s);
        if (c < 0) { printf("\n最善手が見つからない\n"); return; }
        printf("%d%s", c, "");
        play_col(&p, c);
        ply++;
        s = -s;
        if (aligned(opp_stones(&p)) || p.moves >= SLOTS) break;
        printf(",");
        fflush(stdout);
    }
    printf("\n");
    print_board(&p);
    if (aligned(opp_stones(&p)))
        printf("%s の勝ち  %d手目で決まった\n", (p.moves % 2 == 1) ? "先手" : "後手", p.moves);
    else
        printf("引き分け  %d手で盤が埋まった\n", p.moves);
}

static void cmd_board(void)
{
    Pos p = pos_init();
    printf("盤 %d列×%d段  置けるマス %d\n", W, H, SLOTS);
    if (ROCKCOL >= 0) printf("いわ 列%d の一番下\n", ROCKCOL);
    else printf("いわ なし\n");
    print_board(&p);

    /* 4つ並びの数を数える */
    int lines = 0;
    static const int dc[4] = {1, 0, 1, 1};
    static const int dr[4] = {0, 1, 1, -1};
    for (int c = 0; c < W; c++)
        for (int r = 0; r < H; r++)
            for (int d = 0; d < 4; d++) {
                int ok = 1;
                for (int k = 0; k < 4; k++) {
                    int cc = c + dc[d] * k, rr = r + dr[d] * k;
                    if (cc < 0 || cc >= W || rr < 0 || rr >= H) { ok = 0; break; }
                    if (ROCKCOL >= 0 && cc == ROCKCOL && rr == 0) { ok = 0; break; }
                }
                if (ok) lines++;
            }
    printf("4つ並びになりうる線 %d本\n", lines);
    {
        static const char *nm[4] = { "ヨコ", "タテ", "ナナメ／", "ナナメ＼" };
        for (int d = 0; d < 4; d++) {
            int n = 0;
            for (int c = 0; c < W; c++)
                for (int r = 0; r < H; r++) {
                    int ok = 1;
                    for (int k = 0; k < 4; k++) {
                        int cc = c + dc[d] * k, rr = r + dr[d] * k;
                        if (cc < 0 || cc >= W || rr < 0 || rr >= H) { ok = 0; break; }
                        if (ROCKCOL >= 0 && cc == ROCKCOL && rr == 0) { ok = 0; break; }
                    }
                    if (ok) n++;
                }
            printf("  %s %d本\n", nm[d], n);
        }
    }

    /* マスごとに、そのマスを通る線が何本あるかを数える */
    int per[16][16];
    memset(per, 0, sizeof(per));
    for (int c = 0; c < W; c++)
        for (int r = 0; r < H; r++)
            for (int d = 0; d < 4; d++) {
                int ok = 1;
                for (int k = 0; k < 4; k++) {
                    int cc = c + dc[d] * k, rr = r + dr[d] * k;
                    if (cc < 0 || cc >= W || rr < 0 || rr >= H) { ok = 0; break; }
                    if (ROCKCOL >= 0 && cc == ROCKCOL && rr == 0) { ok = 0; break; }
                }
                if (!ok) continue;
                for (int k = 0; k < 4; k++) per[c + dc[d] * k][r + dr[d] * k]++;
            }
    printf("マスごとに通る線の数（上の段から）\n");
    for (int r = H - 1; r >= 0; r--) {
        printf("  ");
        for (int c = 0; c < W; c++) printf("%3d", per[c][r]);
        printf("\n");
    }
    printf("列ごとの最大\n  ");
    for (int c = 0; c < W; c++) {
        int mx = 0;
        for (int r = 0; r < H; r++) if (per[c][r] > mx) mx = per[c][r];
        printf("%3d", mx);
    }
    printf("\n");
}

static void cmd_solve(int weak)
{
    Pos p = pos_init();
    double t0 = now();
    int s = solve_pos(&p, weak);
    double t1 = now();
    printf("盤 %d列×%d段", W, H);
    if (ROCKCOL >= 0) printf("  いわ 列%d", ROCKCOL);
    printf("\n");
    if (weak) printf("結果 %s（勝ち負けだけ）\n", verdict(s));
    else printf("結果 %s  評価値 %d\n", verdict(s), s);
    printf("調べた局面 %lld  かかった時間 %.2f秒\n", g_nodes, t1 - t0);
}

static void cmd_first(int weak)
{
    Pos p0 = pos_init();
    printf("盤 %d列×%d段", W, H);
    if (ROCKCOL >= 0) printf("  いわ 列%d", ROCKCOL);
    printf("\n");
    long long total = 0;
    int nw = 0, nd = 0, nl = 0;
    for (int c = 0; c < W; c++) {
        if (!can_play(&p0, c)) { printf("列%d  置けない\n", c); continue; }
        Pos q = p0;
        play_col(&q, c);
        tt_clear();
        int s = -solve_pos(&q, weak);
        total += g_nodes;
        const char *v = s > 0 ? "先手の勝ち" : (s < 0 ? "後手の勝ち" : "引き分け");
        if (s > 0) nw++; else if (s < 0) nl++; else nd++;
        printf("列%d  %s  評価値 %d  局面 %lld\n", c, v, s, g_nodes);
        fflush(stdout);
    }
    printf("先手の勝ち %d列・引き分け %d列・後手の勝ち %d列  のべ局面 %lld\n",
           nw, nd, nl, total);
}

static void cmd_rocks(int w, int h, int weak)
{
    printf("盤 %d列×%d段  いわの位置を総当たり\n", w, h);
    for (int rc = -1; rc < w; rc++) {
        setup(w, h, rc);
        tt_clear();
        Pos p = pos_init();
        int s = solve_pos(&p, weak);
        if (rc < 0) printf("いわなし    %s  評価値 %d  局面 %lld\n", verdict(s), s, g_nodes);
        else        printf("いわ 列%d    %s  評価値 %d  局面 %lld\n", rc, verdict(s), s, g_nodes);
        fflush(stdout);
    }
}

static void cmd_count(void)
{
    int cells = W * H;
    int bits = cells <= 16 ? 19 : cells <= 20 ? 23 : cells <= 25 ? 28 : 28;
    const char *ce = getenv("C4_CNT");
    if (ce) bits = atoi(ce);
    cnt_size = 1ULL << bits;
    cnt_tab = calloc(cnt_size, sizeof(uint64_t));
    if (!cnt_tab) { fprintf(stderr, "表が確保できない\n"); exit(1); }
    cnt_used = 0;
    memset(g_byply, 0, sizeof(g_byply));

    Pos p = pos_init();
    double t0 = now();
    count_dfs(&p);
    double t1 = now();

    printf("盤 %d列×%d段", W, H);
    if (ROCKCOL >= 0) printf("  いわ 列%d", ROCKCOL);
    printf("\n");
    for (int i = 0; i <= SLOTS; i++)
        if (g_byply[i]) printf("%2d手目まで進んだ盤 %llu\n", i, (unsigned long long)g_byply[i]);
    printf("到達できる局面 合計 %llu  （%.1f秒）\n", (unsigned long long)cnt_used, t1 - t0);
    free(cnt_tab); cnt_tab = NULL;
}

static int parse_moves(Pos *p, const char *s)
{
    int n = 0;
    const char *q = s;
    while (*q) {
        while (*q == ',' || *q == ' ') q++;
        if (!*q) break;
        int c = atoi(q);
        while (*q && *q != ',' && *q != ' ') q++;
        if (c < 0 || c >= W || !can_play(p, c)) return -1;
        if (aligned(opp_stones(p))) return -1;   /* もう終わっている */
        play_col(p, c);
        n++;
    }
    return n;
}

static void cmd_line(const char *moves)
{
    Pos p = pos_init();
    int n = parse_moves(&p, moves);
    if (n < 0) { printf("手順が正しくない\n"); return; }
    print_board(&p);
    uint64_t last = opp_stones(&p);
    if (aligned(last)) {
        printf("%s の勝ち（%d手目）\n", (p.moves % 2 == 1) ? "先手" : "後手", p.moves);
        return;
    }
    if (p.moves >= SLOTS) { printf("引き分け\n"); return; }
    tt_clear();
    int s = solve_pos(&p, 0);
    printf("手番 %s  %s  評価値 %d  局面 %lld\n",
           (p.moves % 2 == 0) ? "先手" : "後手", verdict(s), s, g_nodes);
}

/* その局面で指せる手それぞれの評価値を出す。いちばん良い手が複数あればぜんぶ。
 * ゲームの CPU が「正解」を選べているかを測るのに使う。 */
static void cmd_best(const char *moves)
{
    Pos p = pos_init();
    int n = parse_moves(&p, moves);
    if (n < 0) { printf("ERR\n"); return; }
    if (aligned(opp_stones(&p)) || p.moves >= SLOTS) { printf("OVER\n"); return; }
    int sc[MAXBITS], ok[MAXBITS], best = -1000;
    for (int c = 0; c < W; c++) {
        ok[c] = can_play(&p, c);
        if (!ok[c]) continue;
        Pos q = p;
        play_col(&q, c);
        if (aligned(opp_stones(&q))) sc[c] = (SLOTS + 1 - p.moves) / 2;
        else if (q.moves >= SLOTS) sc[c] = 0;
        else { tt_clear(); sc[c] = -solve_pos(&q, 0); }
        if (sc[c] > best) best = sc[c];
    }
    printf("BEST %d\n", best);
    printf("COLS");
    for (int c = 0; c < W; c++) if (ok[c] && sc[c] == best) printf(" %d", c);
    printf("\n");
    for (int c = 0; c < W; c++) if (ok[c]) printf("S %d %d\n", c, sc[c]);
}

/* 手順を再生して、盤と状態だけを機械が読める形で出す（探索はしない）。
 * ゲーム画面との突き合わせ（crosscheck.cjs）に使う。 */
static void cmd_replay(const char *moves)
{
    Pos p = pos_init();
    int n = parse_moves(&p, moves);
    if (n < 0) { printf("ERR\n"); return; }
    uint64_t first = (p.moves % 2 == 0) ? p.position : opp_stones(&p);
    uint64_t second = (p.moves % 2 == 0) ? opp_stones(&p) : p.position;
    printf("B %d %d %d %d\n", W, H, ROCKCOL, p.moves);
    for (int r = H - 1; r >= 0; r--) {
        printf("R");
        for (int c = 0; c < W; c++) {
            uint64_t b = 1ULL << (c * (H + 1) + r);
            int v = (ROCK & b) ? 3 : (first & b) ? 1 : (second & b) ? 2 : 0;
            printf("%d", v);
        }
        printf("\n");
    }
    if (aligned(first)) printf("S win1\n");
    else if (aligned(second)) printf("S win2\n");
    else if (p.moves >= SLOTS) printf("S draw\n");
    else printf("S go\n");
}

static void cmd_cmp(void)
{
    Pos p = pos_init();

    tt_clear(); g_usett = 1;
    int a = solve_pos(&p, 0);
    long long na = g_nodes;

    tt_clear(); g_usett = 0;
    int b = solve_pos(&p, 0);
    long long nb = g_nodes;
    g_usett = 1;

    Grid G; grid_init(&G);
    g_plain_nodes = 0;
    int c = grid_plain(&G);

    printf("盤 %d列×%d段", W, H);
    if (ROCKCOL >= 0) printf("  いわ 列%d", ROCKCOL);
    printf("\n");
    printf("置換表あり  評価値 %d  局面 %lld\n", a, na);
    printf("置換表なし  評価値 %d  局面 %lld\n", b, nb);
    printf("素直なミニマックス  評価値 %d  局面 %lld\n", c, g_plain_nodes);
    printf("3つとも一致 %s\n", (a == b && b == c) ? "はい" : "いいえ");
}

/* ────────────────────────────────────────────────────────────
 * 検算
 * ──────────────────────────────────────────────────────────── */

static uint32_t rs = 12345;
static uint32_t rnd(void) { rs ^= rs << 13; rs ^= rs >> 17; rs ^= rs << 5; return rs; }

/* ビット盤から配列盤を作る */
static void pos_to_grid(const Pos *p, Grid *G)
{
    memset(G, 0, sizeof(*G));
    uint64_t first = p->position, second = opp_stones(p);
    if (p->moves % 2 == 1) { uint64_t t = first; first = second; second = t; }
    for (int c = 0; c < W; c++) {
        int h = 0;
        for (int r = 0; r < H; r++) {
            uint64_t b = 1ULL << (c * (H + 1) + r);
            if (ROCK & b) G->g[c][r] = 3;
            else if (first & b) G->g[c][r] = 1;
            else if (second & b) G->g[c][r] = 2;
            else break;
            h = r + 1;
        }
        G->hgt[c] = h;
    }
    G->moves = p->moves;
    G->side = (p->moves % 2 == 0) ? 1 : 2;
}

/* 列を左右反転した局面 */
static uint64_t mirror_bits(uint64_t x)
{
    uint64_t r = 0;
    for (int c = 0; c < W; c++) {
        uint64_t cm = (x >> (c * (H + 1))) & ((1ULL << (H + 1)) - 1);
        r |= cm << ((W - 1 - c) * (H + 1));
    }
    return r;
}

static int check_fail = 0;

static void ck(const char *name, int ok, const char *fmt, ...)
{
    printf("[%s] %s", ok ? "OK" : "NG", name);
    if (fmt && *fmt) {
        va_list ap; va_start(ap, fmt);
        printf("  "); vprintf(fmt, ap);
        va_end(ap);
    }
    printf("\n");
    if (!ok) check_fail++;
    fflush(stdout);
}

static void cmd_check(void)
{
    printf("四目並べ 検算\n\n");

    /* [1] 盤のビット配置 */
    {
        setup(7, 6, -1);
        int bad = 0;
        for (int c = 0; c < W; c++) {
            if (!(BOARD & bottom_col(c))) bad++;
            if (!(BOARD & top_col(c))) bad++;
            if (BOARD & (1ULL << (c * (H + 1) + H))) bad++;   /* 番人は空 */
            if (popcount64(col_mask(c)) != H) bad++;
        }
        if (popcount64(BOARD) != W * H) bad++;
        ck("[1] ビット配置", bad == 0, "おかしい箇所 %d", bad);
    }

    /* [2] 4つ並びの判定を素直な走査と突き合わせる */
    {
        setup(7, 6, -1);
        int tested = 0, bad = 0;
        for (int it = 0; it < 200000; it++) {
            Pos p = pos_init();
            int len = rnd() % 20;
            for (int k = 0; k < len; k++) {
                int c = rnd() % W;
                if (!can_play(&p, c)) continue;
                play_col(&p, c);
                if (aligned(opp_stones(&p))) break;
            }
            Grid G; pos_to_grid(&p, &G);
            int gw = grid_winner(&G);
            uint64_t first = (p.moves % 2 == 0) ? p.position : opp_stones(&p);
            uint64_t second = (p.moves % 2 == 0) ? opp_stones(&p) : p.position;
            int bw = aligned(first) ? 1 : (aligned(second) ? 2 : 0);
            tested++;
            if (gw != bw) bad++;
        }
        ck("[2] 4つ並びの判定", bad == 0, "%d局面中ちがい %d", tested, bad);
    }

    /* [3] 「次に勝てるマス」の集合を素直な走査と突き合わせる */
    {
        setup(7, 6, -1);
        int tested = 0, bad = 0;
        for (int it = 0; it < 50000; it++) {
            Pos p = pos_init();
            int len = rnd() % 24;
            for (int k = 0; k < len; k++) {
                int c = rnd() % W;
                if (!can_play(&p, c)) continue;
                play_col(&p, c);
                if (aligned(opp_stones(&p))) break;
            }
            if (aligned(opp_stones(&p))) continue;
            uint64_t ws = my_winning(&p);
            /* 素直に: 空きマスそれぞれに石を置いて4つ並ぶか見る */
            uint64_t naive = 0;
            for (int c = 0; c < W; c++)
                for (int r = 0; r < H; r++) {
                    uint64_t b = 1ULL << (c * (H + 1) + r);
                    if (p.mask & b) continue;
                    if (aligned(p.position | b)) naive |= b;
                }
            tested++;
            if (ws != naive) bad++;
        }
        ck("[3] 次に勝てるマス", bad == 0, "%d局面中ちがい %d", tested, bad);
    }

    /* [4] 置ける手の集合 */
    {
        setup(7, 6, 3);
        int tested = 0, bad = 0;
        for (int it = 0; it < 50000; it++) {
            Pos p = pos_init();
            int len = rnd() % 30;
            for (int k = 0; k < len; k++) {
                int c = rnd() % W;
                if (!can_play(&p, c)) continue;
                play_col(&p, c);
            }
            Grid G; pos_to_grid(&p, &G);
            uint64_t mm = moves_of(&p);
            uint64_t naive = 0;
            for (int c = 0; c < W; c++)
                if (grid_can(&G, c)) naive |= 1ULL << (c * (H + 1) + G.hgt[c]);
            tested++;
            if (mm != naive) bad++;
        }
        ck("[4] 置ける手の集合", bad == 0, "%d局面中ちがい %d", tested, bad);
    }

    /* [5] 岩は誰のものにもならない */
    {
        setup(7, 6, 2);
        int tested = 0, bad = 0;
        for (int it = 0; it < 50000; it++) {
            Pos p = pos_init();
            int len = rnd() % 40;
            for (int k = 0; k < len; k++) {
                int c = rnd() % W;
                if (!can_play(&p, c)) continue;
                play_col(&p, c);
            }
            tested++;
            if (p.position & ROCK) bad++;
            if (opp_stones(&p) & ROCK) bad++;
            if (!(p.mask & ROCK)) bad++;
            if (popcount64(p.position) + popcount64(opp_stones(&p)) != p.moves) bad++;
        }
        ck("[5] 岩は誰のものにもならない", bad == 0, "%d局面中おかしい %d", tested, bad);
    }

    /* [6] 岩があると石を置ける数がちょうど1つ減る */
    {
        int bad = 0;
        setup(5, 4, -1);
        if (SLOTS != 20) bad++;
        setup(5, 4, 0);
        if (SLOTS != 19) bad++;
        Pos p = pos_init();
        int n = 0;
        while (n < 100) {
            int placed = 0;
            for (int c = 0; c < W; c++)
                if (can_play(&p, c)) { play_col(&p, c); placed = 1; break; }
            if (!placed) break;
            n++;
        }
        if (n != 19) bad++;
        ck("[6] 岩のぶんマスが減る", bad == 0, "おかしい箇所 %d", bad);
    }

    /* [7] 左右反転しても結論が変わらない */
    {
        setup(5, 4, -1);
        tt_alloc(20);
        int tested = 0, bad = 0;
        for (int it = 0; it < 300; it++) {
            Pos p = pos_init();
            int len = rnd() % 8;
            for (int k = 0; k < len; k++) {
                int c = rnd() % W;
                if (!can_play(&p, c)) continue;
                play_col(&p, c);
                if (aligned(opp_stones(&p))) break;
            }
            if (aligned(opp_stones(&p)) || p.moves >= SLOTS) continue;
            tt_clear();
            int a = solve_pos(&p, 0);
            Pos q = p;
            q.position = mirror_bits(p.position);
            q.mask = mirror_bits(p.mask);
            tt_clear();
            int b = solve_pos(&q, 0);
            tested++;
            if (a != b) bad++;
        }
        ck("[7] 左右反転で同じ", bad == 0, "%d局面中ちがい %d", tested, bad);
        tt_free();
    }

    /* [8] 置換表あり／なしで同じ答え */
    {
        setup(5, 4, -1);
        tt_alloc(20);
        Pos p = pos_init();
        tt_clear(); g_usett = 1;
        int a = solve_pos(&p, 0); long long na = g_nodes;
        g_usett = 0;
        int b = solve_pos(&p, 0); long long nb = g_nodes;
        g_usett = 1;
        ck("[8] 置換表あり／なし", a == b, "評価値 %d と %d  局面 %lld と %lld", a, b, na, nb);
        tt_free();
    }

    /* [9] 素直なミニマックスと同じ答え */
    {
        setup(4, 4, -1);
        tt_alloc(20);
        Pos p = pos_init();
        tt_clear();
        int a = solve_pos(&p, 0); long long na = g_nodes;
        Grid G; grid_init(&G);
        g_plain_nodes = 0;
        int b = grid_plain(&G);
        ck("[9] 素直なミニマックスと同じ（4列×4段）", a == b,
           "評価値 %d と %d  局面 %lld と %lld", a, b, na, g_plain_nodes);
        tt_free();
    }

    /* [10] 岩ありでも素直なミニマックスと同じ答え */
    {
        setup(4, 4, 1);
        tt_alloc(20);
        Pos p = pos_init();
        tt_clear();
        int a = solve_pos(&p, 0);
        Grid G; grid_init(&G);
        g_plain_nodes = 0;
        int b = grid_plain(&G);
        ck("[10] 岩ありでも同じ（4列×4段・岩 列1）", a == b,
           "評価値 %d と %d  局面 %lld", a, b, g_plain_nodes);
        tt_free();
    }

    /* [11] 到達局面の数が公表値と合う
     *
     * 右の数は John Tromp が公表している 4段の盤の局面数（他の人の結果）。
     * こちらで数えた値と突き合わせるために置いてある。
     */
    {
        static const struct { int w; unsigned long long n; } want[] = {
            {1, 5ULL}, {2, 179ULL}, {3, 6000ULL}, {4, 161029ULL}, {5, 3945711ULL},
        };
        int bad = 0;
        char detail[256]; detail[0] = 0;
        for (int i = 0; i < 5; i++) {
            setup(want[i].w, 4, -1);
            cnt_size = 1ULL << 24;
            cnt_tab = calloc(cnt_size, sizeof(uint64_t));
            if (!cnt_tab) { fprintf(stderr, "表が確保できない\n"); exit(1); }
            cnt_used = 0;
            memset(g_byply, 0, sizeof(g_byply));
            Pos p = pos_init();
            count_dfs(&p);
            unsigned long long got = (unsigned long long)cnt_used;
            free(cnt_tab); cnt_tab = NULL;
            if (got != want[i].n) bad++;
            char buf[48];
            snprintf(buf, sizeof(buf), "%d列=%llu%s", want[i].w, got,
                     (i < 4) ? " " : "");
            strncat(detail, buf, sizeof(detail) - strlen(detail) - 1);
        }
        ck("[11] 4段の盤の局面数が公表値と合う", bad == 0, "%s", detail);
    }

    /* [12] 勝ち方の読み: 即詰みの評価値が最大になる */
    {
        setup(7, 6, -1);
        tt_alloc(20);
        /* 先手が 0,0,0 と積んで、後手が別の列に3つ。先手が4つ目を置けば勝ち */
        Pos p = pos_init();
        int seq[] = {0, 1, 0, 1, 0, 1};
        for (int i = 0; i < 6; i++) play_col(&p, seq[i]);
        /* 手番は先手。列0 に置けば4つ並ぶ */
        int ok = (my_winning(&p) & moves_of(&p)) != 0;
        tt_clear();
        int s = solve_pos(&p, 0);
        int want = (SLOTS + 1 - p.moves) / 2;
        ck("[12] 即勝ちの評価値", ok && s == want, "評価値 %d / 期待 %d", s, want);
        tt_free();
    }

    printf("\n");
    if (check_fail == 0) printf("12項目すべて通った\n");
    else printf("%d項目が通らなかった\n", check_fail);
}

/* ──────────────────────────────────────────────────────────── */

int main(int argc, char **argv)
{
    if (argc < 2) {
        fprintf(stderr, "使い方: %s check|board|solve|first|rocks|count|line|replay|best|pv|cmp ...\n", argv[0]);
        return 1;
    }
    const char *cmd = argv[1];
    int ttbits = 24;
    const char *e = getenv("C4_TT");
    if (e) ttbits = atoi(e);

    if (!strcmp(cmd, "check")) {
        cmd_check();
        return check_fail ? 1 : 0;
    }

    if (argc < 4) { fprintf(stderr, "盤の大きさ（列数 段数）が要る\n"); return 1; }
    int w = atoi(argv[2]), h = atoi(argv[3]);
    int rockcol = -1;
    if (argc >= 5 && (argv[4][0] == '-' || (argv[4][0] >= '0' && argv[4][0] <= '9')))
        rockcol = atoi(argv[4]);
    if (!setup(w, h, rockcol)) { fprintf(stderr, "その盤は扱えない\n"); return 1; }

    int weak = 0;
    for (int i = 4; i < argc; i++) if (!strcmp(argv[i], "weak")) weak = 1;

    if (!strcmp(cmd, "board")) { cmd_board(); return 0; }
    if (!strcmp(cmd, "count")) { cmd_count(); return 0; }
    if (!strcmp(cmd, "replay")) {
        if (argc < 6) { fprintf(stderr, "手順が要る\n"); return 1; }
        cmd_replay(argv[5]);
        return 0;
    }

    tt_alloc(ttbits);
    printf("置換表 2^%d\n", ttbits);

    if (!strcmp(cmd, "solve"))      cmd_solve(weak);
    else if (!strcmp(cmd, "first")) cmd_first(weak);
    else if (!strcmp(cmd, "rocks")) cmd_rocks(w, h, weak);
    else if (!strcmp(cmd, "cmp"))   cmd_cmp();
    else if (!strcmp(cmd, "pv"))    cmd_pv();
    else if (!strcmp(cmd, "best")) {
        if (argc < 6) { fprintf(stderr, "手順が要る\n"); tt_free(); return 1; }
        cmd_best(argv[5]);
    }
    else if (!strcmp(cmd, "line")) {
        if (argc < 6) { fprintf(stderr, "手順が要る\n"); tt_free(); return 1; }
        cmd_line(argv[5]);
    } else {
        fprintf(stderr, "知らないコマンド: %s\n", cmd);
        tt_free();
        return 1;
    }
    tt_free();
    return 0;
}
