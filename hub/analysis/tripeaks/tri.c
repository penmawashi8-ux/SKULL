/* ボドゲ広場のトライピークスの解析。
 *
 * 配り方・ルールは実装 (hub/public/play/tripeaks/index.html) に合わせてある。
 *   * 52枚を混ぜ、先頭28枚が盤（3つの山）、29枚目がめくり札、残り23枚が引き札
 *   * 盤の札は、下の段で自分を覆う2枚が両方とれていれば取れる
 *   * めくり札とランクが1つ違いなら取れる（つなげる設定を入れると A と K もつながる）
 *   * 引き札は1枚ずつめくるだけ。やり直しは無い
 *
 * この並びは完全情報（裏の札が無い）なので、崩せるかどうかを厳密に判定できる。
 * 状態は「盤に残っている28枚の組み合わせ」「引き札を何枚めくったか」
 * 「いまのめくり札」の3つで決まる。同じ状態を2度調べないようにして深さ優先で探す。
 *
 * 使い方:
 *   ./tri solve N seed [wrap]    N回配って、崩せる割合を厳密に出す
 *   ./tri rollout N seed [wrap]  実装の試し打ち判定と厳密判定を比べる
 *   ./tri check                  検算
 */

#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>

/* 盤の形。0〜27。下の段ほど番号が大きい。
 *   段0:  0  1  2                 （3つの山の頂上）
 *   段1:  3 4  5 6  7 8
 *   段2:  9 10 11 12 13 14 15 16 17
 *   段3: 18..27（10枚）
 */
static int CHILD[28][2];
static int ROW[28];

static const int CHILD_INIT[28][2] = {
    {3,4}, {5,6}, {7,8},
    {9,10}, {10,11}, {12,13}, {13,14}, {15,16}, {16,17},
    {18,19}, {19,20}, {20,21}, {21,22}, {22,23}, {23,24}, {24,25}, {25,26}, {26,27},
    {-1,-1}, {-1,-1}, {-1,-1}, {-1,-1}, {-1,-1},
    {-1,-1}, {-1,-1}, {-1,-1}, {-1,-1}, {-1,-1}
};
static const int ROW_INIT[28] = {
    0,0,0, 1,1,1,1,1,1, 2,2,2,2,2,2,2,2,2, 3,3,3,3,3,3,3,3,3,3
};

static void build_layout(void) {
    for (int i = 0; i < 28; i++) {
        CHILD[i][0] = CHILD_INIT[i][0];
        CHILD[i][1] = CHILD_INIT[i][1];
        ROW[i] = ROW_INIT[i];
    }
}

static inline int rank_of(int c) { return c % 13; }

/* ── 乱数（xorshift128+。やり直せるように自前で持つ） ── */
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
static int rnd_below(int n) { return (int)(rnd64() % (uint64_t)n); }

static void shuffle_deck(int *d) {
    for (int i = 0; i < 52; i++) d[i] = i;
    /* 実装と同じ向き（後ろから） */
    for (int i = 51; i > 0; i--) {
        int j = rnd_below(i + 1);
        int t = d[i]; d[i] = d[j]; d[j] = t;
    }
}

/* ── 厳密な判定 ── */

static int g_wrap;
static int g_card[28];      /* 盤の札 */
static int g_stock[23];     /* 引き札。g_stock[0] が最初にめくるもの */

/* 見た状態を覚えておく（開番地ハッシュ）。
 * 鍵 = 盤に残っている札のビット列(28) | めくった枚数(5) | いまのめくり札(6) */
#define HBITS 23
#define HSIZE (1u << HBITS)
static uint64_t *g_seen;
static long g_nodes;
static long g_node_cap;

static int seen_add(uint64_t key) {
    uint64_t h = key * 1181783497276652981ULL;
    uint32_t i = (uint32_t)(h >> (64 - HBITS));
    for (;;) {
        uint64_t v = g_seen[i];
        if (v == 0) { g_seen[i] = key | (1ULL << 63); return 0; }
        if ((v & ~(1ULL << 63)) == key) return 1;
        i = (i + 1) & (HSIZE - 1);
    }
}

static inline int links(int a, int b) {
    int d = rank_of(a) - rank_of(b);
    if (d < 0) d = -d;
    return d == 1 || (g_wrap && d == 12);
}

/* 盤の i が取れるか（覆う2枚が両方とも取れている） */
static inline int freei(uint32_t mask, int i) {
    if (!((mask >> i) & 1u)) return 0;
    int a = CHILD[i][0];
    if (a < 0) return 1;
    return !((mask >> a) & 1u) && !((mask >> CHILD[i][1]) & 1u);
}

/* mask: 盤に残っている札。si: 次にめくる引き札の番号。top: いまのめくり札 */
static int dfs(uint32_t mask, int si, int top) {
    if (mask == 0) return 1;
    if (++g_nodes > g_node_cap) return -1;      /* 打ち切り */
    uint64_t key = (uint64_t)mask | ((uint64_t)si << 28) | ((uint64_t)top << 33);
    if (seen_add(key)) return 0;
    int unknown = 0;
    for (int i = 0; i < 28; i++) {
        if (!freei(mask, i)) continue;
        if (!links(g_card[i], top)) continue;
        int r = dfs(mask & ~(1u << i), si, g_card[i]);
        if (r == 1) return 1;
        if (r < 0) unknown = 1;
    }
    if (si < 23) {
        int r = dfs(mask, si + 1, g_stock[si]);
        if (r == 1) return 1;
        if (r < 0) unknown = 1;
    }
    return unknown ? -1 : 0;
}

/* 1 崩せる / 0 崩せない / -1 打ち切り */
static int exact(const int *deck, int wrap, long cap) {
    g_wrap = wrap;
    for (int i = 0; i < 28; i++) g_card[i] = deck[i];
    for (int i = 0; i < 23; i++) g_stock[i] = deck[29 + i];
    memset(g_seen, 0, (size_t)HSIZE * sizeof(uint64_t));
    g_nodes = 0;
    g_node_cap = cap;
    return dfs((1u << 28) - 1, 0, deck[28]);
}

/* ── 実装の試し打ち判定（canClear）をそのまま写したもの ── */
static int rollout(const int *deck, int wrap, int tries) {
    int saveWrap = g_wrap;
    g_wrap = wrap;
    for (int t = 0; t < tries; t++) {
        int b[28];
        for (int i = 0; i < 28; i++) b[i] = deck[i];
        uint32_t mask = (1u << 28) - 1;
        int st[23], ns = 0;
        for (int i = 22; i >= 0; i--) st[ns++] = deck[29 + i];   /* 末尾が一番上 */
        /* 実装は deck.slice(29).reverse() で、pop() が deck[29] から順。
           ここでは st[ns-1] が次に出る札になるように積む */
        ns = 0;
        for (int i = 22; i >= 0; i--) st[ns++] = deck[29 + i];
        int top = deck[28];
        int cleared = 0;
        for (int step = 0; step < 200; step++) {
            if (mask == 0) { cleared = 1; break; }
            int moves[28], nm = 0;
            for (int i = 0; i < 28; i++)
                if (freei(mask, i) && links(b[i], top)) moves[nm++] = i;
            if (!nm) {
                if (!ns) break;
                top = st[--ns];
                continue;
            }
            /* 深い段を優先。実装と同じく6割は最深手 */
            int best = moves[0];
            for (int k = 1; k < nm; k++) if (ROW[moves[k]] > ROW[best]) best = moves[k];
            int pick = (rnd64() % 100 < 60) ? best : moves[rnd_below(nm)];
            top = b[pick];
            mask &= ~(1u << pick);
        }
        if (cleared) { g_wrap = saveWrap; return 1; }
    }
    g_wrap = saveWrap;
    return 0;
}

/* ── コマンド ── */

static void cmd_solve(int n, uint64_t seed, int wrap) {
    seed_rng(seed);
    int win = 0, lose = 0, unk = 0;
    long cleared_left_sum = 0;
    int left_hist[29];
    memset(left_hist, 0, sizeof(left_hist));
    for (int t = 0; t < n; t++) {
        int deck[52];
        shuffle_deck(deck);
        int r = exact(deck, wrap, 40000000L);
        if (r == 1) win++;
        else if (r == 0) lose++;
        else unk++;
        if ((t + 1) % 50 == 0) {
            printf("  %d/%d  崩せる %d / 崩せない %d / 打ち切り %d\n",
                   t + 1, n, win, lose, unk);
            fflush(stdout);
        }
    }
    (void)cleared_left_sum; (void)left_hist;
    printf("\n■ トライピークス（%s）%d回\n", wrap ? "AとKをつなげる（初期設定）" : "つなげない", n);
    printf("  崩せる配り: %d / %d = %.2f%%\n", win, n, 100.0 * win / n);
    printf("  崩せない配り: %d（%.2f%%）\n", lose, 100.0 * lose / n);
    printf("  打ち切り: %d\n", unk);
}

static void cmd_rollout(int n, uint64_t seed, int wrap) {
    seed_rng(seed);
    int win = 0, found = 0, miss = 0, falsepos = 0, unk = 0;
    for (int t = 0; t < n; t++) {
        int deck[52];
        shuffle_deck(deck);
        int r = exact(deck, wrap, 40000000L);
        int ro = rollout(deck, wrap, 260);
        if (r == 1) {
            win++;
            if (ro) found++; else miss++;
        } else if (r == 0) {
            if (ro) falsepos++;
        } else unk++;
        if ((t + 1) % 50 == 0) { printf("  %d/%d\n", t + 1, n); fflush(stdout); }
    }
    printf("\n■ 試し打ち判定（260回）と厳密判定の比べ（%s）%d回\n",
           wrap ? "AとKをつなげる" : "つなげない", n);
    printf("  厳密に崩せる配り: %d\n", win);
    printf("    そのうち試し打ちでも見つかった: %d（%.1f%%）\n", found, 100.0 * found / (win ? win : 1));
    printf("    試し打ちでは見つからなかった: %d（%.1f%%）\n", miss, 100.0 * miss / (win ? win : 1));
    printf("  崩せないのに「崩せる」と言った回数: %d（0であるべき）\n", falsepos);
    printf("  打ち切り: %d\n", unk);
    if (falsepos != 0) { printf("  ★試し打ち判定が嘘をついている★\n"); exit(1); }
}

static void cmd_check(void) {
    printf("[1] 盤の形\n");
    int cover[28];
    memset(cover, 0, sizeof(cover));
    for (int i = 0; i < 28; i++)
        for (int k = 0; k < 2; k++)
            if (CHILD[i][k] >= 0) cover[CHILD[i][k]]++;
    printf("    段ごとの枚数: %d %d %d %d\n", 3, 6, 9, 10);
    for (int i = 18; i < 28; i++)
        if (!(cover[i] <= 2)) { printf("    ★覆いがおかしい★\n"); exit(1); }
    printf("    最下段10枚は覆われていない: ");
    for (int i = 18; i < 28; i++) if (CHILD[i][0] != -1) { printf("★NG★\n"); exit(1); }
    printf("OK\n");

    printf("[2] 最初から取れる札は最下段の10枚だけか\n");
    uint32_t full = (1u << 28) - 1;
    int cnt = 0;
    for (int i = 0; i < 28; i++) if (freei(full, i)) cnt++;
    printf("    %d枚（10であるべき）\n", cnt);
    if (cnt != 10) exit(1);

    printf("[3] 必ず取り除ける並びで、厳密判定が「崩せる」と言うか\n");
    {
        /* 取る順番（下の段から）にランクを 0,1,2,...,12,0,1,... と割り当てる。
           となりどうしは必ず1つ違い（12→0 は「つなげる」設定でつながる）。 */
        int seq[28] = {18,19,20,21,22,23,24,25,26,27,
                       9,10,11,12,13,14,15,16,17,
                       3,4,5,6,7,8, 0,1,2};
        int deck[52], used[52];
        memset(used, 0, sizeof(used));
        int ok = 1;
        for (int k = 0; k < 28; k++) {
            int want = k % 13;
            int c = -1;
            for (int x = 0; x < 52; x++) if (!used[x] && rank_of(x) == want) { c = x; break; }
            if (c < 0) { ok = 0; break; }
            used[c] = 1;
            deck[seq[k]] = c;
        }
        if (!ok) { printf("    作れなかった\n"); exit(1); }
        /* めくり札は K（12）。最初に取る seq[0] はランク0なので、つなげる設定で1つ違い */
        int c0 = -1;
        for (int x = 0; x < 52; x++) if (!used[x] && rank_of(x) == 12) { c0 = x; break; }
        if (c0 < 0) { printf("    めくり札が作れなかった\n"); exit(1); }
        used[c0] = 1; deck[28] = c0;
        int p = 29;
        for (int x = 0; x < 52 && p < 52; x++) if (!used[x]) { used[x] = 1; deck[p++] = x; }
        int r = exact(deck, 1, 40000000L);
        printf("    判定: %s（崩せる であるべき）\n",
               r == 1 ? "崩せる" : (r == 0 ? "崩せない" : "打ち切り"));
        if (r != 1) exit(1);
    }

    printf("[4] 数の上で絶対に崩せない並びで、「崩せない」と言うか\n");
    {
        /* 盤28枚を A,3,5,7,9,J,K（1つおきのランク7種×4枚＝ちょうど28枚）にする。
           つなげない設定では、盤の札どうしは決して1つ違いにならない。
           盤の札を取るとめくり札もそのランクになるので、次の1枚を取るには
           必ず引き札を新しくめくる必要がある。使えるめくり札は
           最初の1枚＋引き札23枚＝24枚しかないので、28枚は取りきれない。 */
        int deck[52], used[52], p = 0;
        memset(used, 0, sizeof(used));
        for (int x = 0; x < 52; x++) if (rank_of(x) % 2 == 0) { deck[p++] = x; used[x] = 1; }
        if (p != 28) { printf("    盤が28枚にならない: %d\n", p); exit(1); }
        for (int x = 0; x < 52 && p < 52; x++) if (!used[x]) { deck[p++] = x; used[x] = 1; }
        int r = exact(deck, 0, 200000000L);
        printf("    判定: %s（崩せない であるべき）\n",
               r == 1 ? "崩せる" : (r == 0 ? "崩せない" : "打ち切り"));
        if (r != 0) exit(1);
    }

    printf("検算すべて通過\n");
}

int main(int argc, char **argv) {
    build_layout();
    g_seen = malloc((size_t)HSIZE * sizeof(uint64_t));
    if (!g_seen) { fprintf(stderr, "memory\n"); return 1; }
    const char *cmd = argc > 1 ? argv[1] : "check";
    if (!strcmp(cmd, "solve"))
        cmd_solve(atoi(argv[2]), (uint64_t)atoll(argv[3]), argc > 4 ? atoi(argv[4]) : 1);
    else if (!strcmp(cmd, "rollout"))
        cmd_rollout(atoi(argv[2]), (uint64_t)atoll(argv[3]), argc > 4 ? atoi(argv[4]) : 1);
    else
        cmd_check();
    free(g_seen);
    return 0;
}
