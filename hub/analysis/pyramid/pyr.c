/* ボドゲ広場のピラミッドの解析。
 *
 * 配り方・ルールは実装 (hub/public/play/pyramid/index.html) に合わせてある。
 *   * 52枚を混ぜ、先頭28枚がピラミッド（7段、1+2+…+7）、残り24枚が引き札
 *   * A=1 … J=11, Q=12, K=13。合わせて13になる2枚を取り除く。K は1枚で取れる
 *   * ピラミッドの札は、下の2枚が両方なくなっていれば取れる
 *   * 引き札は1枚ずつめくる。めくり札の一番上は、ピラミッドの札と組める
 *   * 引き札を使い切ったら、めくった札をまとめて戻してもう一周できる（回数は設定）
 *   * 「めくり札どうしでも組める」設定を入れると、めくり札の上2枚でも組める
 *
 * 裏の札が無いので、崩せるかどうかを厳密に判定できる。
 * 状態は「ピラミッドに残っている札」「引き札とめくり札に残っている札」
 * 「いま何枚めくったところか」「残りの周回数」で決まる。
 *
 * 使い方:
 *   ./pyr solve N seed [pass] [wastePair]   N回配って崩せる割合を厳密に出す
 *   ./pyr rollout N seed [pass]             実装の試し打ち判定と厳密判定を比べる
 *   ./pyr check                             検算
 */

#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>

static inline int val_of(int c) { return c % 13 + 1; }   /* A=1 … K=13 */

/* ピラミッドの位置。段 r の i 番目は idx = r(r+1)/2 + i */
static int CHILD[28][2];
static void build_layout(void) {
    for (int r = 0; r < 7; r++) {
        for (int i = 0; i <= r; i++) {
            int k = r * (r + 1) / 2 + i;
            if (r == 6) { CHILD[k][0] = -1; CHILD[k][1] = -1; }
            else {
                int base = (r + 1) * (r + 2) / 2;
                CHILD[k][0] = base + i;
                CHILD[k][1] = base + i + 1;
            }
        }
    }
}

/* ── 乱数（xorshift128+） ── */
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
    for (int i = 51; i > 0; i--) {
        int j = rnd_below(i + 1);
        int t = d[i]; d[i] = d[j]; d[j] = t;
    }
}

/* ── 厳密な判定 ── */

static int g_pyr[28];      /* ピラミッドの札 */
static int g_ord[24];      /* 引き札。g_ord[0] が最初にめくる */
static int g_pass_max;
static int g_unlimited;
static int g_waste_pair;

#define HBITS 24
#define HSIZE (1u << HBITS)
static uint64_t *g_seen;
static long g_nodes, g_node_cap;

static int seen_add(uint64_t key) {
    uint64_t h = (key + 0x9e3779b97f4a7c15ULL) * 1181783497276652981ULL;
    uint32_t i = (uint32_t)(h >> (64 - HBITS));
    for (;;) {
        uint64_t v = g_seen[i];
        if (v == 0) { g_seen[i] = key | (1ULL << 63); return 0; }
        if ((v & ~(1ULL << 63)) == key) return 1;
        i = (i + 1) & (HSIZE - 1);
    }
}

static inline int freei(uint32_t m, int k) {
    if (!((m >> k) & 1u)) return 0;
    int a = CHILD[k][0];
    if (a < 0) return 1;
    return !((m >> a) & 1u) && !((m >> CHILD[k][1]) & 1u);
}

/* alive: 引き札24枚のうち残っているもの。p: ここまでめくった（alive の位置で p 未満がめくり札） */
static inline int waste_top(uint32_t alive, int p) {
    for (int j = p - 1; j >= 0; j--) if ((alive >> j) & 1u) return j;
    return -1;
}
static inline int waste_second(uint32_t alive, int p, int top) {
    for (int j = top - 1; j >= 0; j--) if ((alive >> j) & 1u) return j;
    return -1;
}
static inline int next_stock(uint32_t alive, int p) {
    for (int j = p; j < 24; j++) if ((alive >> j) & 1u) return j;
    return -1;
}

/* 探索を軽くするための、安全な決め打ち（どちらも「やって損をしない手」）
 *   (a) 取れるところに K があれば、必ずすぐ取る。
 *       K は相手を必要とせず、取れば上の札が自由になるだけ。残して得をすることはない。
 *   (b) めくり札の一番上が K なら、必ずすぐ取る。
 *       K は誰の相手にもならないので、めくり札に残しておくと下の札をふさぐだけ。
 *   (c) 引き札をめくるのは「めくった札がその場で使えるところ」までまとめて進める。
 *       途中で止まって何もしないのは、そのまま進めるのと同じなので調べる必要がない。
 */
static int dfs(uint32_t pm, uint32_t alive, int p, int pass) {
    for (;;) {
        if (pm == 0) return 1;
        /* (b) めくり札の K */
        int wt0 = waste_top(alive, p);
        if (wt0 >= 0 && val_of(g_ord[wt0]) == 13) { alive &= ~(1u << wt0); continue; }
        /* (a) 取れる K */
        int kk = -1;
        for (int k = 0; k < 28; k++) if (freei(pm, k) && val_of(g_pyr[k]) == 13) { kk = k; break; }
        if (kk >= 0) { pm &= ~(1u << kk); continue; }
        break;
    }
    if (++g_nodes > g_node_cap) return -1;
    /* 「何回でも」のときは周回数を状態に入れない（入れると桁があふれる）。
       同じ盤・同じ札・同じ位置に戻ってきたら、そこから先は前と同じなので、
       見た状態として弾けば無限に回り続けることはない。 */
    uint64_t key = (uint64_t)pm | ((uint64_t)alive << 28)
                 | ((uint64_t)p << 52)
                 | ((uint64_t)(g_unlimited ? 0 : pass) << 57);
    if (seen_add(key)) return 0;
    int unknown = 0;
    int fr[28], nf = 0;
    for (int k = 0; k < 28; k++) if (freei(pm, k)) fr[nf++] = k;

    /* ピラミッドの2枚で13 */
    for (int x = 0; x < nf; x++)
        for (int y = x + 1; y < nf; y++) {
            if (val_of(g_pyr[fr[x]]) + val_of(g_pyr[fr[y]]) != 13) continue;
            int r = dfs(pm & ~(1u << fr[x]) & ~(1u << fr[y]), alive, p, pass);
            if (r == 1) return 1;
            if (r < 0) unknown = 1;
        }
    int wt = waste_top(alive, p);
    if (wt >= 0) {
        int wv = val_of(g_ord[wt]);
        /* めくり札 + ピラミッドの1枚 */
        for (int x = 0; x < nf; x++) {
            if (val_of(g_pyr[fr[x]]) + wv != 13) continue;
            int r = dfs(pm & ~(1u << fr[x]), alive & ~(1u << wt), p, pass);
            if (r == 1) return 1;
            if (r < 0) unknown = 1;
        }
        /* めくり札どうし（設定を入れたときだけ） */
        if (g_waste_pair) {
            int w2 = waste_second(alive, p, wt);
            if (w2 >= 0 && val_of(g_ord[w2]) + wv == 13) {
                int r = dfs(pm, alive & ~(1u << wt) & ~(1u << w2), p, pass);
                if (r == 1) return 1;
                if (r < 0) unknown = 1;
            }
        }
    }
    /* (c) 引き札をめくる。止まる意味のある位置だけ調べる */
    {
        int prev_top = wt;
        int seen_any = 0;
        for (int j = p; j < 24; j++) {
            if (!((alive >> j) & 1u)) continue;
            seen_any = 1;
            int v = val_of(g_ord[j]);
            int useful = (v == 13);
            if (!useful)
                for (int x = 0; x < nf; x++)
                    if (val_of(g_pyr[fr[x]]) + v == 13) { useful = 1; break; }
            if (!useful && g_waste_pair && prev_top >= 0
                && val_of(g_ord[prev_top]) + v == 13) useful = 1;
            if (useful) {
                int r = dfs(pm, alive, j + 1, pass);
                if (r == 1) return 1;
                if (r < 0) unknown = 1;
            }
            prev_top = j;
        }
        /* 何も使わずに引き札を最後までめくり切る。
           これをしないと「一周して戻す」にたどりつけない。 */
        if (seen_any && p < 24) {
            int r = dfs(pm, alive, 24, pass);
            if (r == 1) return 1;
            if (r < 0) unknown = 1;
        }
        /* 引き札を全部めくり切ったら、めくり札を戻してもう一周できる。
           実装と同じく、引き札が残っているうちは戻せない。 */
        int rest = 0;
        for (int j = p; j < 24; j++) if ((alive >> j) & 1u) { rest = 1; break; }
        int in_waste = 0;
        for (int j = 0; j < p; j++) if ((alive >> j) & 1u) { in_waste = 1; break; }
        if ((g_unlimited || pass < g_pass_max) && !rest && in_waste) {
            int r = dfs(pm, alive, 0, pass + 1);
            if (r == 1) return 1;
            if (r < 0) unknown = 1;
        }
    }
    return unknown ? -1 : 0;
}

static int exact(const int *deck, int pass_max, int waste_pair, long cap) {
    for (int i = 0; i < 28; i++) g_pyr[i] = deck[i];
    for (int i = 0; i < 24; i++) g_ord[i] = deck[28 + i];
    g_pass_max = pass_max;
    g_unlimited = (pass_max >= 24);
    g_waste_pair = waste_pair;
    memset(g_seen, 0, (size_t)HSIZE * sizeof(uint64_t));
    g_nodes = 0;
    g_node_cap = cap;
    return dfs((1u << 28) - 1, (1u << 24) - 1, 0, 1);
}

/* ── 実装の試し打ち判定を写したもの ── */
static int rollout(const int *deck, int pass_max, int waste_pair, int tries) {
    for (int t = 0; t < tries; t++) {
        int pyr[28];
        for (int i = 0; i < 28; i++) pyr[i] = deck[i];
        uint32_t pm = (1u << 28) - 1;
        int st[24], ns = 0, ws[24], nw = 0;
        for (int i = 23; i >= 0; i--) st[ns++] = deck[28 + i];   /* st[ns-1] が次に出る */
        int pass = pass_max;
        for (int step = 0; step < 400; step++) {
            if (pm == 0) return 1;
            int fr[28], nf = 0;
            for (int k = 0; k < 28; k++) if (freei(pm, k)) fr[nf++] = k;
            /* 手を集める。種類: 0=Kひとり 1=ピラミッド2枚 2=めくりK 3=めくり+ピラミッド 4=めくり2枚 */
            int ma[200], mb[200], mt[200], nm = 0;
            for (int x = 0; x < nf && nm < 190; x++)
                if (val_of(pyr[fr[x]]) == 13) { mt[nm] = 0; ma[nm] = fr[x]; mb[nm] = -1; nm++; }
            for (int x = 0; x < nf && nm < 190; x++)
                for (int y = x + 1; y < nf && nm < 190; y++)
                    if (val_of(pyr[fr[x]]) + val_of(pyr[fr[y]]) == 13) {
                        mt[nm] = 1; ma[nm] = fr[x]; mb[nm] = fr[y]; nm++;
                    }
            if (nw) {
                int wv = val_of(ws[nw - 1]);
                if (wv == 13) { mt[nm] = 2; ma[nm] = -1; mb[nm] = -1; nm++; }
                for (int x = 0; x < nf && nm < 190; x++)
                    if (val_of(pyr[fr[x]]) + wv == 13) { mt[nm] = 3; ma[nm] = fr[x]; mb[nm] = -1; nm++; }
                if (waste_pair && nw >= 2 && val_of(ws[nw - 2]) + wv == 13) {
                    mt[nm] = 4; ma[nm] = -1; mb[nm] = -1; nm++;
                }
            }
            if (!nm) {
                if (ns) { ws[nw++] = st[--ns]; continue; }
                if (pass > 1 && nw) {
                    pass--;
                    while (nw) st[ns++] = ws[--nw];
                    continue;
                }
                break;
            }
            if (ns && rnd64() % 100 < 30) { ws[nw++] = st[--ns]; continue; }
            int m = rnd_below(nm);
            if (mt[m] == 0) pm &= ~(1u << ma[m]);
            else if (mt[m] == 1) pm &= ~(1u << ma[m]) & ~(1u << mb[m]);
            else if (mt[m] == 2) nw--;
            else if (mt[m] == 3) { pm &= ~(1u << ma[m]); nw--; }
            else { nw -= 2; }
        }
    }
    return 0;
}

/* ── コマンド ── */

static void cmd_solve(int n, uint64_t seed, int pass_max, int waste_pair) {
    seed_rng(seed);
    int win = 0, lose = 0, unk = 0;
    for (int t = 0; t < n; t++) {
        int deck[52];
        shuffle_deck(deck);
        int r = exact(deck, pass_max, waste_pair, 60000000L);
        if (r == 1) win++; else if (r == 0) lose++; else unk++;
        if ((t + 1) % 100 == 0) {
            printf("  %d/%d  崩せる %d / 崩せない %d / 打ち切り %d\n", t + 1, n, win, lose, unk);
            fflush(stdout);
        }
    }
    printf("\n■ ピラミッド（めくり直し %d回%s）%d回\n",
           pass_max, waste_pair ? "・めくり札どうしも組める" : "", n);
    printf("  崩せる配り: %d / %d = %.2f%%\n", win, n, 100.0 * win / n);
    printf("  崩せない配り: %d（%.2f%%）\n", lose, 100.0 * lose / n);
    printf("  打ち切り: %d\n", unk);
}

static void cmd_rollout(int n, uint64_t seed, int pass_max) {
    seed_rng(seed);
    int win = 0, found = 0, miss = 0, falsepos = 0, unk = 0;
    for (int t = 0; t < n; t++) {
        int deck[52];
        shuffle_deck(deck);
        int r = exact(deck, pass_max, 0, 60000000L);
        int ro = rollout(deck, pass_max, 0, 320);
        if (r == 1) { win++; if (ro) found++; else miss++; }
        else if (r == 0) { if (ro) falsepos++; }
        else unk++;
        if ((t + 1) % 100 == 0) { printf("  %d/%d\n", t + 1, n); fflush(stdout); }
    }
    printf("\n■ 試し打ち判定（320回）と厳密判定の比べ（めくり直し %d回）%d回\n", pass_max, n);
    printf("  厳密に崩せる配り: %d\n", win);
    printf("    試し打ちでも見つかった: %d（%.1f%%）\n", found, 100.0 * found / (win ? win : 1));
    printf("    見つからなかった: %d（%.1f%%）\n", miss, 100.0 * miss / (win ? win : 1));
    printf("  崩せないのに「崩せる」と言った回数: %d（0であるべき）\n", falsepos);
    printf("  打ち切り: %d\n", unk);
    if (falsepos != 0) { printf("  ★試し打ち判定が嘘をついている★\n"); exit(1); }
}

static void cmd_check(void) {
    printf("[1] ピラミッドの形\n");
    printf("    段ごとの枚数: 1 2 3 4 5 6 7 = 28\n");
    uint32_t full = (1u << 28) - 1;
    int cnt = 0;
    for (int k = 0; k < 28; k++) if (freei(full, k)) cnt++;
    printf("    最初から取れる札: %d枚（最下段の7枚であるべき）\n", cnt);
    if (cnt != 7) exit(1);
    for (int k = 21; k < 28; k++) if (CHILD[k][0] != -1) { printf("    ★最下段に覆いがある★\n"); exit(1); }
    printf("    OK\n");

    printf("[2] 13の組み合わせ\n");
    int pairs = 0;
    for (int a = 1; a <= 13; a++) for (int b = a + 1; b <= 13; b++) if (a + b == 13) pairs++;
    printf("    2枚で13になる組み合わせ: %d通り（A+Q, 2+J, 3+10, 4+9, 5+8, 6+7 の6通り）\n", pairs);
    if (pairs != 6) exit(1);

    printf("[3] ピラミッドの札だけで必ず崩せる並び\n");
    {
        /* 段ごとに、K を1枚（段の枚数が奇数のとき）と、13になる組で埋める。
           段7,6,5,4,3,2,1 の枚数は 7,6,5,4,3,2,1 で、奇数の段がちょうど4つ。
           K は4枚なので過不足なく収まる。下の段から順に取れば必ず崩せる。 */
        int deck[52], used[52];
        memset(used, 0, sizeof(used));
        int pa[6] = {1, 2, 3, 4, 5, 6}, pb[6] = {12, 11, 10, 9, 8, 7};
        int g = 0, ok = 1;
        for (int r = 6; r >= 0 && ok; r--) {
            int base = r * (r + 1) / 2, n = r + 1, k = 0;
            if (n % 2 == 1) {
                int c = -1;
                for (int x = 0; x < 52; x++) if (!used[x] && val_of(x) == 13) { c = x; break; }
                if (c < 0) { ok = 0; break; }
                used[c] = 1; deck[base + k] = c; k++;
            }
            while (k < n) {
                int va = pa[g % 6], vb = pb[g % 6];
                g++;
                int ca = -1, cb = -1;
                for (int x = 0; x < 52; x++) if (!used[x] && val_of(x) == va) { ca = x; break; }
                if (ca >= 0) used[ca] = 1;
                for (int x = 0; x < 52; x++) if (!used[x] && val_of(x) == vb) { cb = x; break; }
                if (ca < 0 || cb < 0) { ok = 0; break; }
                used[cb] = 1;
                deck[base + k] = ca; deck[base + k + 1] = cb; k += 2;
            }
        }
        if (!ok) { printf("    作れなかった\n"); exit(1); }
        int p = 28;
        for (int x = 0; x < 52 && p < 52; x++) if (!used[x]) { used[x] = 1; deck[p++] = x; }
        int r = exact(deck, 1, 0, 60000000L);
        printf("    判定: %s（崩せる であるべき）\n",
               r == 1 ? "崩せる" : (r == 0 ? "崩せない" : "打ち切り"));
        if (r != 1) exit(1);
    }

    printf("[4] めくり直しの回数を増やすと、崩せる配りは減らないか\n");
    {
        /* 1周で崩せる配りは、3周でも何周でも必ず崩せるはず。
           逆向きの取りこぼしがあれば、探索のどこかが間違っている。 */
        seed_rng(12345);
        int bad = 0, n1 = 0, n3 = 0, n99 = 0;
        for (int t = 0; t < 300; t++) {
            int deck[52];
            shuffle_deck(deck);
            int a = exact(deck, 1, 0, 60000000L);
            int b = exact(deck, 3, 0, 60000000L);
            int c = exact(deck, 99, 0, 60000000L);
            if (a == 1) n1++;
            if (b == 1) n3++;
            if (c == 1) n99++;
            if (a == 1 && b != 1) bad++;
            if (b == 1 && c != 1) bad++;
        }
        printf("    300回: 1周 %d / 3周 %d / 何周でも %d\n", n1, n3, n99);
        printf("    逆転した回数: %d（0であるべき）\n", bad);
        if (bad != 0) exit(1);
    }

    printf("[5] 「めくり札どうしも組める」を入れると、崩せる配りは減らないか\n");
    {
        seed_rng(54321);
        int bad = 0, off = 0, on = 0;
        for (int t = 0; t < 200; t++) {
            int deck[52];
            shuffle_deck(deck);
            int a = exact(deck, 3, 0, 60000000L);
            int b = exact(deck, 3, 1, 60000000L);
            if (a == 1) off++;
            if (b == 1) on++;
            if (a == 1 && b != 1) bad++;
        }
        printf("    200回: 切り %d / 入り %d\n", off, on);
        printf("    逆転した回数: %d（0であるべき）\n", bad);
        if (bad != 0) exit(1);
    }

    printf("検算すべて通過\n");
}

int main(int argc, char **argv) {
    build_layout();
    g_seen = malloc((size_t)HSIZE * sizeof(uint64_t));
    if (!g_seen) { fprintf(stderr, "memory\n"); return 1; }
    const char *cmd = argc > 1 ? argv[1] : "check";
    if (!strcmp(cmd, "solve"))
        cmd_solve(atoi(argv[2]), (uint64_t)atoll(argv[3]),
                  argc > 4 ? atoi(argv[4]) : 3, argc > 5 ? atoi(argv[5]) : 0);
    else if (!strcmp(cmd, "rollout"))
        cmd_rollout(atoi(argv[2]), (uint64_t)atoll(argv[3]), argc > 4 ? atoi(argv[4]) : 3);
    else
        cmd_check();
    free(g_seen);
    return 0;
}
