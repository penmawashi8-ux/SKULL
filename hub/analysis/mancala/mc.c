/* ボドゲ広場のマンカラの解析。
 *
 * 盤は輪になっていて、位置の番号はこう並ぶ（穴がP個のとき）。
 *   0 .. P-1      先手の穴
 *   P             先手のゴール
 *   P+1 .. 2P     後手の穴
 *   2P+1          後手のゴール
 * 石は番号が増える向きにまく。相手のゴールは飛ばす。
 *
 * ルール（実装 hub/public/play/mancala/index.html と同じ）
 *   共通: 自分の空でない穴から石を全部取り、1つずつまく。
 *         最後の1つが自分のゴールに入ったら、もう1手打てる。
 *   カラハ: 最後の1つが「自分側の空だった穴」に入ったら、その1つと
 *           向かいの相手の穴の石を全部、自分のゴールへ入れる。
 *           どちらかの側の穴が全部空になったら終わり。
 *           残った石は、その石がある側の人のゴールへ入る。石の多いほうが勝ち。
 *   ベーシック: 取りは無し。先に自分側の穴を全部空にしたほうが勝ち。
 *
 * 出すのは「双方が最善を尽くしたらどちらが勝つか」。
 * 読み切れた盤については、これは下限でも目安でもなく確定した答え。
 *
 * 使い方:
 *   ./mc solve P n [rule] [星] [上限]  穴P個・各n個の盤を1つ解く
 *   ./mc stars P n [rule] [上限]       おかわり穴の位置を変えて全部解く
 *   ./mc sweep [rule] [上限]           読み切れる盤を全部、星の位置ごとに解く
 *   ./mc best P n [rule] [星] [上限]   最初の1手ごとの答えを並べる
 *   ./mc table [rule] [上限]           穴と石の数を変えた表を出す
 *   ./mc moves P n rule 星 "0,1,2"     えらんだ穴を順に打って盤を出す
 *   ./mc check                         検算
 * rule は 0=カラハ 1=ベーシック。「星」はおかわり穴が穴のならびの何番目か
 * （0 から数える。-1 なら無し）。「上限」は読む局面数の上限で、
 * 超えた盤は答えを出さず「打ち切り」と書く。
 */

#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>

#define MAXP 8
#define MAXPOS (2 * MAXP + 2)

static int P;          /* 片側の穴の数 */
static int NPOS;       /* 2P+2 */
static int STORE0, STORE1;
static int RULE;       /* 0=カラハ 1=ベーシック */
static int STAR = -1;  /* おかわり穴。穴のならびの何番目か（0..P-1）。-1 なら無し。
                        * 当サイトのローカルルール。おたがい同じ位置につく。 */

typedef struct { unsigned char c[MAXPOS]; } Board;

static long g_nodes, g_rep;
static long g_cap = 2000000000L;   /* 読む局面数の上限。超えたら打ち切る */
static int g_abort;                /* 打ち切ったか（答えは出ていない） */

static inline int own_pit(int side, int i) {
    return side == 0 ? (i >= 0 && i < P) : (i > P && i < STORE1);
}
static inline int store_of(int side) { return side == 0 ? STORE0 : STORE1; }
static inline int opposite_pit(int i) { return 2 * P - i; }   /* 0↔2P, 1↔2P-1, … */
/* おかわり穴の位置。穴のならびの何番目かを、側ごとの位置の番号に直す */
static inline int star_pos(int side) {
    return STAR < 0 ? -1 : (side == 0 ? STAR : P + 1 + STAR);
}

static int side_empty(const Board *b, int side) {
    int lo = side == 0 ? 0 : P + 1, hi = side == 0 ? P : STORE1;
    for (int i = lo; i < hi; i++) if (b->c[i]) return 0;
    return 1;
}

/* 残った石をそれぞれの側のゴールへ入れる（カラハの終わり方） */
static void sweep(Board *b) {
    for (int i = 0; i < P; i++) { b->c[STORE0] += b->c[i]; b->c[i] = 0; }
    for (int i = P + 1; i < STORE1; i++) { b->c[STORE1] += b->c[i]; b->c[i] = 0; }
}

/* 1手打つ。戻り値は次に打つ側（もう1手なら同じ側）。
 * *ended に、この手で勝負がついたかどうかを入れる。 */
static int play(Board *b, int side, int pit, int *ended) {
    int seeds = b->c[pit];
    b->c[pit] = 0;
    int i = pit, skip = store_of(1 - side);
    while (seeds > 0) {
        i = (i + 1) % NPOS;
        if (i == skip) continue;
        b->c[i]++;
        seeds--;
    }
    *ended = 0;
    if (RULE == 0) {
        /* カラハ: 自分側の空だった穴（いま1個）に止まったら、向かいごと取る */
        if (i != store_of(side) && own_pit(side, i) && b->c[i] == 1) {
            int opp = opposite_pit(i);
            if (b->c[opp] > 0) {
                b->c[store_of(side)] += b->c[opp] + 1;
                b->c[opp] = 0;
                b->c[i] = 0;
            }
        }
        if (side_empty(b, 0) || side_empty(b, 1)) { sweep(b); *ended = 1; return side; }
    } else {
        /* ベーシック: 自分側が空になったら、その時点で勝ち */
        if (side_empty(b, side)) { *ended = 1; return side; }
    }
    /* もう1手。自分のゴールで止まったときと、おかわり穴で止まったとき */
    if (i == store_of(side) || i == star_pos(side)) return side;
    return 1 - side;
}

/* ── 置換表 ── */
#define HBITS 24
#define HSIZE (1u << HBITS)
typedef struct { uint64_t key; short lo, hi; } TT;
static TT *g_tt;

static uint64_t hash_board(const Board *b, int side) {
    uint64_t h = 14695981039346656037ULL;
    for (int i = 0; i < NPOS; i++) { h ^= b->c[i] + 1u; h *= 1099511628211ULL; }
    h ^= (uint64_t)side + 7; h *= 1099511628211ULL;
    return h ? h : 1;
}

/* ── 探索 ──
 * 返す値は「先手のゴール − 後手のゴール」。先手が大きく、後手が小さくしたい。
 * もう1手のルールがあるので、手番が変わらないことがある。negamax ではなく
 * 素直に max / min で書く。
 *
 * 同じ局面が探索中の道筋にまた出てきたら引き分け（0）として扱う。
 * 実際にそれが起きた回数は数えて報告する。 */
#define MAXPATH 4096
static uint64_t g_path[MAXPATH];
static int g_pathcnt[MAXPATH];   /* そのときの「穴に残っている石の数」 */
static int g_plen;

/* 穴に残っている石は増えることがない（ゴールへ入ったら戻らない）。
 * だから同じ局面にもどれるのは、その数が変わっていない範囲だけ。
 * そこだけ見ればよいので、道筋を全部なめなくて済む。 */
static int pits_total(const Board *b) {
    int s = 0;
    for (int i = 0; i < P; i++) s += b->c[i];
    for (int i = P + 1; i < STORE1; i++) s += b->c[i];
    return s;
}
static int on_path(uint64_t k, int cnt) {
    for (int i = g_plen - 1; i >= 0 && g_pathcnt[i] == cnt; i--)
        if (g_path[i] == k) return 1;
    return 0;
}

/* その手で最後の1個がどこに落ちるか（盤は変えない） */
static int land_of(const Board *b, int side, int pit) {
    int seeds = b->c[pit], i = pit, skip = store_of(1 - side);
    while (seeds > 0) {
        i = (i + 1) % NPOS;
        if (i == skip) continue;
        seeds--;
    }
    return i;
}

static int search(Board *b, int side, int alpha, int beta) {
    if (++g_nodes > g_cap) { g_abort = 1; return 0; }
    uint64_t key = hash_board(b, side);
    int pcnt = pits_total(b);
    if (on_path(key, pcnt)) { g_rep++; return 0; }

    uint32_t slot = (uint32_t)(key >> (64 - HBITS));
    TT *e = &g_tt[slot];
    if (e->key == key) {
        if (e->lo == e->hi) return e->lo;
        if (e->lo >= beta) return e->lo;
        if (e->hi <= alpha) return e->hi;
        if (e->lo > alpha) alpha = e->lo;
        if (e->hi < beta) beta = e->hi;
    }
    int a0 = alpha, b0 = beta;

    int lo = side == 0 ? 0 : P + 1, hi = side == 0 ? P : STORE1;
    int best = side == 0 ? -30000 : 30000, any = 0;

    /* 手の順番。先に「良さそうな手」から見るほど枝が早く刈れる。
       もう1手になる手 → 取りになる手 → ゴールに近い穴から、の順に並べる。 */
    int ord[MAXP], nord = 0, sc[MAXP];
    for (int pit = lo; pit < hi; pit++) {
        if (!b->c[pit]) continue;
        int L = land_of(b, side, pit), s;
        if (L == store_of(side)) s = 1000;
        else if (L == star_pos(side)) s = 900;
        else if (RULE == 0 && own_pit(side, L) && b->c[L] == 0 && b->c[opposite_pit(L)] > 0)
            s = 500 + b->c[opposite_pit(L)];
        else s = side == 0 ? pit : (STORE1 - pit);
        ord[nord] = pit; sc[nord] = s; nord++;
    }
    for (int i = 1; i < nord; i++) {
        int pv = ord[i], sv = sc[i], j = i - 1;
        while (j >= 0 && sc[j] < sv) { ord[j + 1] = ord[j]; sc[j + 1] = sc[j]; j--; }
        ord[j + 1] = pv; sc[j + 1] = sv;
    }

    g_path[g_plen] = key; g_pathcnt[g_plen] = pcnt; g_plen++;
    for (int oi = 0; oi < nord; oi++) {
        int pit = ord[oi];
        any = 1;
        Board nb = *b;
        int ended, nside = play(&nb, side, pit, &ended);
        int v;
        if (ended) {
            if (RULE == 0) v = nb.c[STORE0] - nb.c[STORE1];
            else v = nside == 0 ? 10000 : -10000;   /* 自分側を先に空にしたほうの勝ち */
        } else {
            v = search(&nb, nside, alpha, beta);
        }
        if (side == 0) { if (v > best) best = v; if (best > alpha) alpha = best; }
        else { if (v < best) best = v; if (best < beta) beta = best; }
        if (g_abort) break;
        if (alpha >= beta) break;
    }
    g_plen--;
    /* 打ち切ったときの best は答えになっていないので、表にも残さず返す */
    if (g_abort) return 0;

    if (!any) {
        /* 打てる手が無い。カラハでは起きない（空になった時点で終わっている）。
           ベーシックでも、自分側が空なら勝ちになっているので来ない。 */
        Board nb = *b;
        sweep(&nb);
        best = RULE == 0 ? (nb.c[STORE0] - nb.c[STORE1]) : (side == 0 ? 10000 : -10000);
    }

    if (e->key != key) { e->key = key; e->lo = -30000; e->hi = 30000; }
    if (best <= a0) { if (best < e->hi) e->hi = (short)best; }
    else if (best >= b0) { if (best > e->lo) e->lo = (short)best; }
    else { e->lo = e->hi = (short)best; }
    return best;
}

static void init_board(Board *b, int p, int n) {
    P = p; NPOS = 2 * P + 2; STORE0 = P; STORE1 = 2 * P + 1;
    memset(b, 0, sizeof(*b));
    for (int i = 0; i < P; i++) b->c[i] = (unsigned char)n;
    for (int i = P + 1; i < STORE1; i++) b->c[i] = (unsigned char)n;
}

/* star は「おかわり穴が穴のならびの何番目か」。-1 なら無し。 */
static int solve_board(int p, int n, int rule, int star, long *nodes, long *reps) {
    RULE = rule;
    if (star >= p) { fprintf(stderr, "おかわり穴の位置が穴の数より大きい\n"); exit(1); }
    STAR = star;
    Board b;
    init_board(&b, p, n);
    memset(g_tt, 0, (size_t)HSIZE * sizeof(TT));
    g_nodes = 0; g_rep = 0; g_plen = 0; g_abort = 0;
    int v = search(&b, 0, -30000, 30000);
    *nodes = g_nodes; *reps = g_rep;
    return v;
}

static const char *verdict(int v) {
    if (v > 0) return "先手の勝ち";
    if (v < 0) return "後手の勝ち";
    return "引き分け";
}

/* ── コマンド ── */

static void cmd_solve(int p, int n, int rule, int star) {
    long nodes, reps;
    int v = solve_board(p, n, rule, star, &nodes, &reps);
    printf("穴%d個・各%d個（%s", p, n, rule == 0 ? "カラハ" : "ベーシック");
    if (star >= 0) printf("・おかわり穴は%d番目", star + 1);
    printf("）: ");
    if (g_abort) {
        printf("上限%ld局面では読み切れず（答えは出していない）\n", g_cap);
        return;
    }
    printf("%s", verdict(v));
    if (rule == 0) printf("（%+d個差）", v);
    printf("　調べた局面 %ld / 同じ局面の出戻り %ld\n", nodes, reps);
}

/* おかわり穴を1番目〜P番目に置いたとき、答えがどう動くかを並べる。
 * 「ゴールから遠い穴ほど効く」のような傾向があるのかを見るため。 */
static void cmd_stars(int p, int n, int rule) {
    printf("\n■ おかわり穴の位置で答えがどう変わるか（穴%d個・各%d個・%s）\n",
           p, n, rule == 0 ? "カラハ" : "ベーシック");
    printf("  ゴールに近いほうが%d番目（1番目＝ゴールからいちばん遠い穴）\n", p);
    for (int star = -1; star < p; star++) {
        long nodes, reps;
        int v = solve_board(p, n, rule, star, &nodes, &reps);
        if (star < 0) printf("    おかわり穴なし    : ");
        else          printf("    おかわり穴 %d番目  : ", star + 1);
        if (g_abort) { printf("上限%ld局面では読み切れず\n", g_cap); continue; }
        printf("%s", verdict(v));
        if (rule == 0) printf("（%+d個差）", v);
        printf("　局面 %ld / 出戻り %ld\n", nodes, reps);
    }
}

/* ゲーム画面（public/play/mancala/index.html）と同じ動きをするかを
 * 突き合わせるためのコマンド。えらんだ穴を順に打って、盤をそのまま出す。 */
static void cmd_moves(int p, int n, int rule, int star, const char *list) {
    RULE = rule;
    STAR = star;
    Board b;
    init_board(&b, p, n);
    int side = 0, ended = 0;
    printf("穴%d個・各%d個・%s・おかわり穴 %d\n", p, n, rule == 0 ? "カラハ" : "ベーシック", star);
    const char *s = list;
    while (*s && !ended) {
        while (*s == ',' || *s == ' ') s++;
        if (!*s) break;
        int pit = atoi(s);
        while (*s && *s != ',' && *s != ' ') s++;
        if (pit < 0 || pit >= NPOS || !own_pit(side, pit) || !b.c[pit]) {
            printf("打てない手: %d（手番 %d）\n", pit, side);
            return;
        }
        side = play(&b, side, pit, &ended);
        printf("%d を打った → 手番 %d / 終了 %d / 盤", pit, side, ended);
        for (int i = 0; i < NPOS; i++) printf(" %d", b.c[i]);
        printf("\n");
    }
}

/* 最初の1手で、どの穴をえらぶのが正解か。手ごとの確定した答えを並べる。 */
static void cmd_best(int p, int n, int rule, int star) {
    RULE = rule;
    if (star >= p) { fprintf(stderr, "おかわり穴の位置が穴の数より大きい\n"); exit(1); }
    STAR = star;
    Board b;
    init_board(&b, p, n);
    printf("\n■ 最初の1手ごとの答え（穴%d個・各%d個・%s", p, n, rule == 0 ? "カラハ" : "ベーシック");
    if (star >= 0) printf("・おかわり穴は%d番目", star + 1);
    printf("）\n  穴は1番目＝ゴールからいちばん遠い、%d番目＝ゴールのとなり\n", p);
    for (int pit = 0; pit < p; pit++) {
        memset(g_tt, 0, (size_t)HSIZE * sizeof(TT));
        g_nodes = 0; g_rep = 0; g_plen = 0; g_abort = 0;
        Board c = b;
        int ended = 0;
        int nx = play(&c, 0, pit, &ended);
        int v;
        if (ended) v = rule == 0 ? (c.c[STORE0] - c.c[STORE1]) : (nx == 0 ? 10000 : -10000);
        else v = search(&c, nx, -30000, 30000);
        printf("    %d番目の穴: ", pit + 1);
        if (g_abort) { printf("読み切れず\n"); continue; }
        if (rule == 0) printf("%+d個差", v);
        else printf("%s", v > 0 ? "先手の勝ち" : "後手の勝ち");
        printf("%s　局面 %ld\n", nx == 0 ? "（もう1手）" : "", g_nodes);
    }
}

/* おかわり穴は、おたがい同じ番目の穴につく「公平な」決まりのはず。
 * それでも勝つ人が入れ替わることがあるのか、読み切れる盤を全部調べて数える。 */
static void cmd_sweep(int rule) {
    printf("\n■ おかわり穴で勝つ人が入れ替わるか（%s）\n", rule == 0 ? "カラハ" : "ベーシック");
    printf("  各行: 星なしの答え → 星を1番目…P番目に置いたときの答え\n");
    printf("  先=先手の勝ち 後=後手の勝ち 分=引き分け ?=読み切れず\n\n");
    int boards = 0, flips = 0, to_first = 0, to_second = 0, to_draw = 0, skipped = 0;
    for (int p = 2; p <= 6; p++) for (int n = 1; n <= 6; n++) {
        long nodes, reps;
        int base = solve_board(p, n, rule, -1, &nodes, &reps);
        if (g_abort) { skipped++; continue; }
        int sign0 = base > 0 ? 1 : (base < 0 ? -1 : 0);
        char line[256];
        int len = snprintf(line, sizeof(line), "    穴%d個・各%d個: %s →",
                           p, n, sign0 > 0 ? "先" : (sign0 < 0 ? "後" : "分"));
        int cut = 0, myflip = 0;
        for (int star = 0; star < p; star++) {
            int v = solve_board(p, n, rule, star, &nodes, &reps);
            if (g_abort) { cut = 1; len += snprintf(line + len, sizeof(line) - len, " ?"); continue; }
            int sg = v > 0 ? 1 : (v < 0 ? -1 : 0);
            len += snprintf(line + len, sizeof(line) - len, " %s",
                            sg > 0 ? "先" : (sg < 0 ? "後" : "分"));
            if (sg != sign0) {
                myflip++;
                if (sg > 0) to_first++;
                else if (sg < 0) to_second++;
                else to_draw++;
            }
        }
        printf("%s%s\n", line, myflip ? "  ← 入れ替わり" : "");
        fflush(stdout);
        if (cut) { skipped++; continue; }
        boards++;
        flips += myflip;
    }
    printf("\n  読み切れた盤: %d／読み切れなかった盤: %d\n", boards, skipped);
    printf("  星の位置を変えて答えが入れ替わった回数: %d\n", flips);
    printf("    うち「先手の勝ち」になった: %d／「後手の勝ち」になった: %d／「引き分け」になった: %d\n",
           to_first, to_second, to_draw);
}

static void cmd_table(int rule) {
    printf("\n■ 双方最善でどちらが勝つか（%s）\n", rule == 0 ? "カラハ" : "ベーシック");
    printf("    %-8s", "穴＼石");
    for (int n = 1; n <= 6; n++) printf(" %-16d", n);
    printf("\n");
    for (int p = 2; p <= 6; p++) {
        printf("    %-8d", p);
        for (int n = 1; n <= 6; n++) {
            long nodes, reps;
            int v = solve_board(p, n, rule, -1, &nodes, &reps);
            char cell[32];
            if (g_abort) snprintf(cell, sizeof(cell), "%s", "未（打ち切り）");
            else if (rule == 0) snprintf(cell, sizeof(cell), "%s%+d", v > 0 ? "先" : (v < 0 ? "後" : "分"), v);
            else snprintf(cell, sizeof(cell), "%s", v > 0 ? "先手" : (v < 0 ? "後手" : "引分"));
            printf(" %-16s", cell);
            fflush(stdout);
        }
        printf("\n");
    }
}

static void cmd_check(void) {
    printf("[1] 石の数が増えも減りもしないか\n");
    {
        int bad = 0;
        for (int p = 2; p <= 6; p++) for (int n = 1; n <= 6; n++) {
            for (int rule = 0; rule <= 1; rule++) {
                RULE = rule;
                Board b; init_board(&b, p, n);
                int total = 2 * p * n;
                /* でたらめに打って、どの時点でも合計が変わらないことを見る */
                unsigned seed = (unsigned)(p * 1000 + n * 10 + rule) + 1u;
                int side = 0;
                for (int step = 0; step < 400; step++) {
                    int lo = side == 0 ? 0 : p + 1, hi = side == 0 ? p : 2 * p + 1;
                    int cand[MAXP], nc = 0;
                    for (int i = lo; i < hi; i++) if (b.c[i]) cand[nc++] = i;
                    if (!nc) break;
                    seed = seed * 1103515245u + 12345u;
                    int ended;
                    side = play(&b, side, cand[(seed >> 16) % (unsigned)nc], &ended);
                    int sum = 0;
                    for (int i = 0; i < NPOS; i++) sum += b.c[i];
                    if (sum != total) { bad++; break; }
                    if (ended) break;
                }
            }
        }
        printf("    穴2〜6×石1〜6×2ルールをでたらめに打って合計がずれた回数: %d（0であるべき）\n", bad);
        if (bad) exit(1);
    }

    printf("[2] まく向きと、相手のゴールを飛ばすこと\n");
    {
        RULE = 0;
        Board b; init_board(&b, 6, 4);
        /* 先手の0番の穴（4個）からまくと、1,2,3,4番に1個ずつ入る */
        int ended;
        int ns = play(&b, 0, 0, &ended);
        printf("    穴0から4個まいた後: ");
        for (int i = 0; i < NPOS; i++) printf("%d ", b.c[i]);
        printf("\n    1〜4番が5個、0番が0個であるべき: %s\n",
               (b.c[0] == 0 && b.c[1] == 5 && b.c[2] == 5 && b.c[3] == 5 && b.c[4] == 5
                && b.c[5] == 4 && b.c[STORE0] == 0) ? "OK" : "★ちがう★");
        if (!(b.c[0] == 0 && b.c[1] == 5 && b.c[2] == 5 && b.c[3] == 5 && b.c[4] == 5)) exit(1);
        printf("    次の手番: %s（後手であるべき）\n", ns == 1 ? "後手" : "先手");
        if (ns != 1) exit(1);

        /* 相手のゴールを飛ばすこと: 先手の5番（自分のゴールの手前）から
           たくさんまくと、自分のゴールには入るが相手のゴールは飛ばす */
        Board c; init_board(&c, 6, 4);
        c.c[5] = 9;                     /* ゴール・相手の穴6つ・さらに2つ先まで届く数 */
        int sum0 = 0; for (int i = 0; i < NPOS; i++) sum0 += c.c[i];
        play(&c, 0, 5, &ended);
        int sum1 = 0; for (int i = 0; i < NPOS; i++) sum1 += c.c[i];
        printf("    相手のゴール（%d番）: %d個（0であるべき）、自分のゴール: %d個（1であるべき）\n",
               STORE1, c.c[STORE1], c.c[STORE0]);
        printf("    合計: %d → %d（変わらないべき）\n", sum0, sum1);
        if (c.c[STORE1] != 0 || c.c[STORE0] != 1 || sum0 != sum1) exit(1);
    }

    printf("[3] 自分のゴールで止まったらもう1手\n");
    {
        RULE = 0;
        Board b; init_board(&b, 6, 4);
        b.c[2] = 4;      /* 2番から4個 → 3,4,5,ゴール。最後がゴール */
        int ended;
        int ns = play(&b, 0, 2, &ended);
        printf("    自分のゴールに入って終わった手: 次の手番は %s（先手であるべき）\n",
               ns == 0 ? "先手" : "後手");
        if (ns != 0) exit(1);
        printf("    ゴール: %d個（1であるべき）\n", b.c[STORE0]);
        if (b.c[STORE0] != 1) exit(1);
    }

    printf("[4] カラハの「取り」\n");
    {
        RULE = 0;
        Board b; init_board(&b, 6, 4);
        b.c[0] = 1; b.c[1] = 0;                 /* 0番に1個、1番は空 */
        b.c[opposite_pit(1)] = 7;               /* 1番の向かいに7個 */
        int before = b.c[STORE0];
        int ended;
        play(&b, 0, 0, &ended);
        printf("    空だった1番に止まったとき: ゴール %d → %d（1+7=8個ふえるべき）\n",
               before, b.c[STORE0]);
        printf("    1番: %d個、向かい: %d個（どちらも0であるべき）\n", b.c[1], b.c[opposite_pit(1)]);
        if (b.c[STORE0] != before + 8 || b.c[1] != 0 || b.c[opposite_pit(1)] != 0) exit(1);

        /* 向かいが空なら何も起きない */
        Board c; init_board(&c, 6, 4);
        c.c[0] = 1; c.c[1] = 0; c.c[opposite_pit(1)] = 0;
        int b2 = c.c[STORE0];
        play(&c, 0, 0, &ended);
        printf("    向かいが空のとき: ゴール %d → %d（ふえないべき）、1番: %d個（1であるべき）\n",
               b2, c.c[STORE0], c.c[1]);
        if (c.c[STORE0] != b2 || c.c[1] != 1) exit(1);
    }

    printf("[5] いちばん小さい盤を手で解いた答えと合うか\n");
    {
        /* 穴1個・石1個のカラハ。先手は唯一の手を打つ。
           0番の1個 → 自分のゴールへ。最後がゴールなのでもう1手だが、
           自分側が空になったので終わり。残る後手の1個は後手のゴールへ。
           よって 1 対 1 の引き分け。 */
        long nodes, reps;
        P = 1;
        int v = solve_board(1, 1, 0, -1, &nodes, &reps);
        printf("    穴1個・石1個（カラハ）: %s（%+d）／手で数えると 1対1 の引き分け\n", verdict(v), v);
        if (v != 0) exit(1);

        /* 穴1個・石1個のベーシック。先手が打つと自分側が空になるので先手の勝ち。 */
        int w = solve_board(1, 1, 1, -1, &nodes, &reps);
        printf("    穴1個・石1個（ベーシック）: %s／手で数えると先手の勝ち\n", verdict(w));
        if (w <= 0) exit(1);
    }

    printf("[6] 石の合計はゴール2つの和と一致するか（終わったあと）\n");
    {
        int bad = 0;
        for (int p = 2; p <= 6; p++) for (int n = 1; n <= 6; n++) {
            RULE = 0;
            Board b; init_board(&b, p, n);
            int total = 2 * p * n;
            unsigned seed = (unsigned)(p * 77 + n) + 1u;
            int side = 0, ended = 0;
            for (int step = 0; step < 2000 && !ended; step++) {
                int lo = side == 0 ? 0 : p + 1, hi = side == 0 ? p : 2 * p + 1;
                int cand[MAXP], nc = 0;
                for (int i = lo; i < hi; i++) if (b.c[i]) cand[nc++] = i;
                if (!nc) break;
                seed = seed * 1103515245u + 12345u;
                side = play(&b, side, cand[(seed >> 16) % (unsigned)nc], &ended);
            }
            if (ended && b.c[STORE0] + b.c[STORE1] != total) bad++;
        }
        printf("    終わった局面でゴール2つの和が合計とちがった回数: %d（0であるべき）\n", bad);
        if (bad) exit(1);
    }
    printf("[7] おかわり穴（当サイトのローカルルール）\n");
    {
        /* 穴6個。3番目の穴（位置2）を星にして、0番の2個をまく。
           1番・2番に1個ずつ入り、2番＝星で止まるので手番は変わらないはず。 */
        P = 6; NPOS = 14; STORE0 = 6; STORE1 = 13; RULE = 0;
        Board b; memset(&b, 0, sizeof(b));
        b.c[0] = 2;
        b.c[5] = 1;      /* 片側が空だと終わってしまうので、両側に石を残す */
        b.c[8] = 1;
        Board c = b;     /* 星なしの同じ盤 */
        int ended = 0;
        STAR = 2;
        int nx = play(&b, 0, 0, &ended);
        printf("    星の穴で止まった: 次の手番は %s（先手であるべき）\n", nx == 0 ? "先手" : "後手");
        if (nx != 0) exit(1);
        STAR = -1;
        ended = 0;
        int nx2 = play(&c, 0, 0, &ended);
        printf("    同じ手を星なしで: 次の手番は %s（後手であるべき）\n", nx2 == 0 ? "先手" : "後手");
        if (nx2 != 1) exit(1);

        /* 星はもう1手を増やすだけで、減らさない。
           星なしでもう1手になる手は、どこに星を置いてももう1手のままのはず。 */
        int bad = 0, checked = 0;
        unsigned seed = 12345u;
        for (int t = 0; t < 40000; t++) {
            int p = 2 + (int)((seed = seed * 1103515245u + 12345u) >> 16) % 5;
            int n = 1 + (int)((seed = seed * 1103515245u + 12345u) >> 16) % 5;
            RULE = (int)((seed = seed * 1103515245u + 12345u) >> 16) % 2;
            Board base; init_board(&base, p, n);
            int side = 0, e = 0;
            /* 適当に何手か進めてから調べる */
            int steps = (int)((seed = seed * 1103515245u + 12345u) >> 16) % 12;
            for (int k = 0; k < steps && !e; k++) {
                int lo = side == 0 ? 0 : p + 1, hi = side == 0 ? p : 2 * p + 1;
                int cand[MAXP], nc = 0;
                for (int i = lo; i < hi; i++) if (base.c[i]) cand[nc++] = i;
                if (!nc) break;
                STAR = -1;
                seed = seed * 1103515245u + 12345u;
                side = play(&base, side, cand[(seed >> 16) % (unsigned)nc], &e);
            }
            if (e) continue;
            int lo = side == 0 ? 0 : p + 1, hi = side == 0 ? p : 2 * p + 1;
            for (int pit = lo; pit < hi; pit++) {
                if (!base.c[pit]) continue;
                Board x = base; int e0 = 0;
                STAR = -1;
                int without = play(&x, side, pit, &e0);
                if (without != side || e0) continue;     /* 星なしでもう1手になる手だけ見る */
                checked++;
                for (int st = 0; st < p; st++) {
                    Board y = base; int e1 = 0;
                    STAR = st;
                    if (play(&y, side, pit, &e1) != side) bad++;
                }
            }
        }
        printf("    星なしでもう1手だった手 %d通りに星を足して、もう1手で"
               "なくなった回数: %d（0であるべき）\n", checked, bad);
        if (bad || checked < 100) exit(1);
        STAR = -1;
    }

    printf("[8] 打ち切りが答えをねじ曲げないか\n");
    {
        long save = g_cap;
        long nodes, reps;
        /* 小さすぎる上限では、答えを出さずに打ち切りと言うこと */
        g_cap = 1000;
        solve_board(4, 4, 0, -1, &nodes, &reps);
        printf("    穴4個・各4個を上限1000局面で: %s（打ち切りであるべき）\n",
               g_abort ? "打ち切り" : "答えを出してしまった");
        if (!g_abort) exit(1);
        /* 足りる上限なら、上限の大きさで答えが変わらないこと */
        int bad = 0;
        for (int p = 2; p <= 4; p++) for (int n = 1; n <= 3; n++) {
            g_cap = 2000000000L;
            int a = solve_board(p, n, 0, -1, &nodes, &reps);
            int aa = g_abort;
            g_cap = nodes + 1;            /* ぎりぎり足りる上限 */
            int b2 = solve_board(p, n, 0, -1, &nodes, &reps);
            if (aa || g_abort || a != b2) bad++;
        }
        printf("    足りる上限2通りで答えがちがった盤の数: %d（0であるべき）\n", bad);
        if (bad) exit(1);
        g_cap = save;
    }
    printf("検算すべて通過\n");
}

int main(int argc, char **argv) {
    setvbuf(stdout, NULL, _IOLBF, 0);
    g_tt = calloc((size_t)HSIZE, sizeof(TT));
    if (!g_tt) { fprintf(stderr, "memory\n"); return 1; }
    const char *cmd = argc > 1 ? argv[1] : "check";
    if (!strcmp(cmd, "solve")) {
        if (argc > 6) g_cap = atol(argv[6]);
        cmd_solve(atoi(argv[2]), atoi(argv[3]), argc > 4 ? atoi(argv[4]) : 0,
                  argc > 5 ? atoi(argv[5]) : -1);
    } else if (!strcmp(cmd, "stars")) {
        if (argc > 5) g_cap = atol(argv[5]);
        cmd_stars(atoi(argv[2]), atoi(argv[3]), argc > 4 ? atoi(argv[4]) : 0);
    } else if (!strcmp(cmd, "best")) {
        if (argc > 6) g_cap = atol(argv[6]);
        cmd_best(atoi(argv[2]), atoi(argv[3]), argc > 4 ? atoi(argv[4]) : 0,
                 argc > 5 ? atoi(argv[5]) : -1);
    } else if (!strcmp(cmd, "sweep")) {
        if (argc > 3) g_cap = atol(argv[3]);
        cmd_sweep(argc > 2 ? atoi(argv[2]) : 0);
    } else if (!strcmp(cmd, "moves")) {
        cmd_moves(atoi(argv[2]), atoi(argv[3]), atoi(argv[4]), atoi(argv[5]), argv[6]);
    } else if (!strcmp(cmd, "table")) {
        if (argc > 3) g_cap = atol(argv[3]);
        cmd_table(argc > 2 ? atoi(argv[2]) : 0);
    }
    else
        cmd_check();
    free(g_tt);
    return 0;
}
