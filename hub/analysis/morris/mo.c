/* ボドゲ広場のナインメンズモリスの解析。
 *
 * 盤は点と線でできている。点に駒を置き、線にそって3つ並べると「ミル」。
 * ミルを作ったら相手の駒を1個取れる。相手が2個になったら勝ち。
 *
 * 大きさを3通り用意してある（ゲーム本体と同じ）。
 *   3メンズモリス  9点・各3個   線は縦横ななめの8本
 *   6メンズモリス  16点・各6個  四角2重。ミルは8本
 *   9メンズモリス  24点・各9個  四角3重＋4本の橋。ミルは16本
 *
 * ルール（実装 hub/public/play/morris/index.html と同じ）
 *   第1段階（ならべる）: 空いている点に1個ずつ置く。全部置くまで。
 *   第2段階（うごかす）: 線でつながった隣の空いている点へ1個動かす。
 *   第3段階（とぶ）   : 残り3個になったら、空いている点ならどこへでも。
 *                        9メンズモリスだけの決まり。
 *   ミルを作ったら相手の駒を1個取る。ミルに入っている駒は取れない。
 *   ただし相手の駒が全部ミルに入っているなら、そこから取ってよい。
 *   2個になったほうの負け。動かせる手が1つも無いほうの負け。
 *
 * ローカルルール「まもりの点」（当サイトオリジナル）
 *   盤の1点に星がつく。そこに乗っている駒は取られない。
 *   おたがい同じ点なので、場所そのものに有利不利は無い。
 *
 * 読み切りかた
 *   第2段階以降は同じ局面に何度でも戻れる（ループする）ので、
 *   ふつうの深さ優先では正しい答えが出ない。そこで
 *   「終わっている局面から逆向きにたどる」やり方（後退解析）で、
 *   盤上の駒の数が少ない組から順に、全部の局面の勝ち負けを確定させる。
 *   引き分けは「勝ちにも負けにも確定しなかった局面」として残る。
 *   第1段階は駒が増える一方でループしないので、こちらは前向きに読む。
 *
 * 9メンズモリスは局面が多すぎて（3の24乗＝2822億通り）この方法では持てない。
 * 読み切っていない。読み切っていないことは、そのまま読み切っていないと書く。
 *
 * 使い方:
 *   ./mo check                  検算
 *   ./mo board [v]              盤の形を数える（v: 3 / 6 / 9）
 *   ./mo solve v [星]           その大きさを読み切る（星: -1 なら無し）
 *   ./mo stars v                「まもりの点」の位置を変えて全部読み切る
 *   ./mo first v [星]           最初の1個をどこへ置くとどうなるか
 *   ./mo cmp v 星               まもりの点を入れると表がどれだけ変わるか
 *   ./mo moves v 星 "手,手,…"   手を順に打って盤を出す（ゲーム本体との照合用）
 */

#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>

#define MAXN 24
#define MAXADJ 8
#define MAXMILL 16

/* ── 盤の形 ── */
typedef struct {
    const char *name;
    int n;                      /* 点の数 */
    int pieces;                 /* 1人が持つ駒の数 */
    int fly;                    /* 3個になったら飛べるか */
    int adj[MAXN][MAXADJ];      /* 隣の点。-1 で終わり */
    int nmill;
    int mill[MAXMILL][3];
} Variant;

static Variant V3 = {
    "3メンズモリス", 9, 3, 0,
    {{1,3,4,-1},{0,2,4,-1},{1,5,4,-1},
     {0,4,6,-1},{0,1,2,3,5,6,7,8},{2,4,8,-1},
     {3,4,7,-1},{6,4,8,-1},{5,4,7,-1}},
    8,
    {{0,1,2},{3,4,5},{6,7,8},{0,3,6},{1,4,7},{2,5,8},{0,4,8},{2,4,6}}
};

static Variant V6 = {
    "6メンズモリス", 16, 6, 0,
    {{1,7,-1},{0,2,9,-1},{1,3,-1},{2,4,11,-1},
     {3,5,-1},{4,6,13,-1},{5,7,-1},{6,0,15,-1},
     {9,15,-1},{8,10,1,-1},{9,11,-1},{10,12,3,-1},
     {11,13,-1},{12,14,5,-1},{13,15,-1},{14,8,7,-1}},
    8,
    {{0,1,2},{2,3,4},{4,5,6},{6,7,0},{8,9,10},{10,11,12},{12,13,14},{14,15,8}}
};

static Variant V9 = {
    "9メンズモリス", 24, 9, 1,
    {{1,7,-1},{0,2,9,-1},{1,3,-1},{2,4,11,-1},
     {3,5,-1},{4,6,13,-1},{5,7,-1},{6,0,15,-1},
     {9,15,-1},{8,10,1,17,-1},{9,11,-1},{10,12,3,19,-1},
     {11,13,-1},{12,14,5,21,-1},{13,15,-1},{14,8,7,23,-1},
     {17,23,-1},{16,18,9,-1},{17,19,-1},{18,20,11,-1},
     {19,21,-1},{20,22,13,-1},{21,23,-1},{22,16,15,-1}},
    16,
    {{0,1,2},{2,3,4},{4,5,6},{6,7,0},
     {8,9,10},{10,11,12},{12,13,14},{14,15,8},
     {16,17,18},{18,19,20},{20,21,22},{22,23,16},
     {1,9,17},{3,11,19},{5,13,21},{7,15,23}}
};

static Variant *V;              /* いま使っている盤 */
static int STAR = -1;           /* まもりの点。-1 なら無し */

/* 点ごとに「その点を含むミル」の一覧（前もって作る） */
static int g_atmill[MAXN][4], g_natmill[MAXN];

static void build_tables(void) {
    for (int i = 0; i < V->n; i++) g_natmill[i] = 0;
    for (int m = 0; m < V->nmill; m++)
        for (int k = 0; k < 3; k++) {
            int p = V->mill[m][k];
            g_atmill[p][g_natmill[p]++] = m;
        }
}

/* ── 局面 ──
 * occ[i] は 0=空 1=先手 2=後手。3進数1桁ぶんにそのまま対応する。 */
typedef struct { unsigned char occ[MAXN]; } Pos;

static int in_mill(const Pos *p, int i) {
    int who = p->occ[i];
    if (!who) return 0;
    for (int k = 0; k < g_natmill[i]; k++) {
        const int *m = V->mill[g_atmill[i][k]];
        if (p->occ[m[0]] == who && p->occ[m[1]] == who && p->occ[m[2]] == who) return 1;
    }
    return 0;
}

/* i に駒を置いた（動かした）ことで、新しくミルが完成したか */
static int makes_mill(const Pos *p, int i) { return in_mill(p, i); }

static int count_of(const Pos *p, int who) {
    int c = 0;
    for (int i = 0; i < V->n; i++) if (p->occ[i] == who) c++;
    return c;
}

/* 取れる相手の駒を並べる。
 * ミルに入っている駒は取れない。ただし全部ミルの中なら、そこから取ってよい。
 * 「まもりの点」の駒はいつでも取れない。 */
static int capturable(const Pos *p, int foe, int *out) {
    int n = 0, nfree = 0;
    for (int i = 0; i < V->n; i++) {
        if (p->occ[i] != foe) continue;
        if (i == STAR) continue;              /* まもりの点は取れない */
        if (!in_mill(p, i)) { out[nfree++] = i; }
    }
    n = nfree;
    if (n) return n;
    /* 全部ミルの中（またはまもりの点）なら、ミルの中からも取る */
    for (int i = 0; i < V->n; i++) {
        if (p->occ[i] != foe) continue;
        if (i == STAR) continue;
        out[n++] = i;
    }
    return n;
}

/* ── 3進数の番号 ── */
static uint64_t g_pow3[MAXN + 1];

static uint64_t encode(const Pos *p) {
    uint64_t c = 0;
    for (int i = V->n - 1; i >= 0; i--) c = c * 3 + p->occ[i];
    return c;
}
static void decode(uint64_t c, Pos *p) {
    for (int i = 0; i < V->n; i++) { p->occ[i] = (unsigned char)(c % 3); c /= 3; }
}

/* ── 動かす段階の手 ──
 * 1手は「from から to へ動かし、必要なら cap を取る」。
 * 置く段階では from = -1。取らないときは cap = -1。 */
typedef struct { signed char from, to, cap; } Move;

static int gen_moves(const Pos *p, int side, Move *out) {
    int me = side + 1, foe = 2 - side;
    int mine = count_of(p, me);
    int fly = V->fly && mine == 3;
    int n = 0;
    Pos q;
    int caps[MAXN];
    for (int from = 0; from < V->n; from++) {
        if (p->occ[from] != me) continue;
        if (fly) {
            for (int to = 0; to < V->n; to++) {
                if (p->occ[to]) continue;
                q = *p; q.occ[from] = 0; q.occ[to] = (unsigned char)me;
                if (makes_mill(&q, to)) {
                    int nc = capturable(&q, foe, caps);
                    if (nc == 0) { out[n].from = (signed char)from; out[n].to = (signed char)to; out[n].cap = -1; n++; }
                    for (int k = 0; k < nc; k++) {
                        out[n].from = (signed char)from; out[n].to = (signed char)to;
                        out[n].cap = (signed char)caps[k]; n++;
                    }
                } else { out[n].from = (signed char)from; out[n].to = (signed char)to; out[n].cap = -1; n++; }
            }
        } else {
            for (int a = 0; a < MAXADJ; a++) {
                int to = V->adj[from][a];
                if (to < 0) break;
                if (p->occ[to]) continue;
                q = *p; q.occ[from] = 0; q.occ[to] = (unsigned char)me;
                if (makes_mill(&q, to)) {
                    int nc = capturable(&q, foe, caps);
                    if (nc == 0) { out[n].from = (signed char)from; out[n].to = (signed char)to; out[n].cap = -1; n++; }
                    for (int k = 0; k < nc; k++) {
                        out[n].from = (signed char)from; out[n].to = (signed char)to;
                        out[n].cap = (signed char)caps[k]; n++;
                    }
                } else { out[n].from = (signed char)from; out[n].to = (signed char)to; out[n].cap = -1; n++; }
            }
        }
    }
    return n;
}

/* 置く段階の手 */
static int gen_places(const Pos *p, int side, Move *out) {
    int me = side + 1, foe = 2 - side;
    int n = 0;
    Pos q;
    int caps[MAXN];
    for (int to = 0; to < V->n; to++) {
        if (p->occ[to]) continue;
        q = *p; q.occ[to] = (unsigned char)me;
        if (makes_mill(&q, to)) {
            int nc = capturable(&q, foe, caps);
            if (nc == 0) { out[n].from = -1; out[n].to = (signed char)to; out[n].cap = -1; n++; }
            for (int k = 0; k < nc; k++) {
                out[n].from = -1; out[n].to = (signed char)to; out[n].cap = (signed char)caps[k]; n++;
            }
        } else { out[n].from = -1; out[n].to = (signed char)to; out[n].cap = -1; n++; }
    }
    return n;
}

static void apply(Pos *p, int side, const Move *m) {
    if (m->from >= 0) p->occ[m->from] = 0;
    p->occ[m->to] = (unsigned char)(side + 1);
    if (m->cap >= 0) p->occ[m->cap] = 0;
}

/* ── 盤の形を数える ── */
static void cmd_board(Variant *v) {
    V = v; build_tables();
    printf("\n■ %s の盤\n", v->name);
    printf("    点の数 %d／1人の駒 %d／ミルの本数 %d\n", v->n, v->pieces, v->nmill);
    int edges = 0, degcnt[MAXADJ + 1] = {0};
    for (int i = 0; i < v->n; i++) {
        int d = 0;
        for (int a = 0; a < MAXADJ && v->adj[i][a] >= 0; a++) d++;
        degcnt[d]++; edges += d;
    }
    if (edges % 2) { printf("    隣どうしの数が食いちがっている\n"); exit(1); }
    printf("    線の数 %d\n", edges / 2);
    printf("    隣の点の数で分けると:");
    for (int d = 0; d <= MAXADJ; d++) if (degcnt[d]) printf(" %d個の点が%d箇所", d, degcnt[d]);
    printf("\n");
    int mcnt[5] = {0};
    for (int i = 0; i < v->n; i++) mcnt[g_natmill[i]]++;
    printf("    その点を通るミルの本数で分けると:");
    for (int k = 0; k <= 4; k++) if (mcnt[k]) printf(" %d本が%d箇所", k, mcnt[k]);
    printf("\n");
}

/* ── 動かす段階を後退解析で読み切る ──
 * 値は「手番の側から見て」0=未定(引き分け) 1=勝ち 2=負け。 */
#define UNKNOWN 0
#define WIN 1
#define LOSS 2

static unsigned char *g_val;    /* [code*2 + side] */
static uint16_t *g_cnt;
static uint64_t g_states;
static unsigned char *g_popW, *g_popB;   /* 3進数の番号から駒の数を引く */

/* 3進数を1ずつ数え上げながら、各番号の駒の数を先に作っておく。
 * あとで組ごとに全部なめるので、ここで割り算を無くしておく。 */
static void build_pop(uint64_t total) {
    g_popW = malloc(total); g_popB = malloc(total);
    if (!g_popW || !g_popB) { fprintf(stderr, "memory\n"); exit(1); }
    unsigned char d[MAXN]; memset(d, 0, sizeof(d));
    int w = 0, b = 0;
    for (uint64_t c = 0; c < total; c++) {
        g_popW[c] = (unsigned char)w; g_popB[c] = (unsigned char)b;
        for (int i = 0; i < V->n; i++) {           /* 1 を足す */
            if (d[i] == 0) { d[i] = 1; w++; break; }
            if (d[i] == 1) { d[i] = 2; w--; b++; break; }
            d[i] = 0; b--;                          /* 繰り上がり */
        }
    }
}

static inline uint64_t sidx(uint64_t code, int side) { return code * 2 + (uint64_t)side; }

/* 逆向きの手を作る。t（手番 side）に至る直前の局面（手番 1-side）を並べる。
 * 直前の手は駒を取っていない手だけ（取った手は駒の数が違う組から来る）。 */
static int gen_pred_nocap(const Pos *t, int side, Pos *out) {
    int prev = 1 - side, mover = prev + 1;
    int nmover = count_of(t, mover);
    int fly = V->fly && nmover == 3;
    int n = 0;
    for (int to = 0; to < V->n; to++) {
        if (t->occ[to] != mover) continue;
        if (in_mill(t, to)) continue;       /* ミルができていたら取っているはず */
        if (fly) {
            for (int from = 0; from < V->n; from++) {
                if (t->occ[from]) continue;
                out[n] = *t; out[n].occ[to] = 0; out[n].occ[from] = (unsigned char)mover; n++;
            }
        } else {
            for (int a = 0; a < MAXADJ; a++) {
                int from = V->adj[to][a];
                if (from < 0) break;
                if (t->occ[from]) continue;
                out[n] = *t; out[n].occ[to] = 0; out[n].occ[from] = (unsigned char)mover; n++;
            }
        }
    }
    return n;
}

/* 駒の数の組（a,b）を順に確定させる。a=先手の駒数 b=後手の駒数 */
static void solve_moving(int verbose) {
    uint64_t total = g_pow3[V->n];
    g_states = total * 2;
    g_val = calloc(g_states, 1);
    g_cnt = calloc(g_states, sizeof(uint16_t));
    if (!g_val || !g_cnt) { fprintf(stderr, "memory\n"); exit(1); }
    build_pop(total);

    Move mv[512];
    Pos pred[512];
    uint64_t *queue = malloc(sizeof(uint64_t) * g_states / 4 + 64);
    if (!queue) { fprintf(stderr, "memory\n"); exit(1); }

    int P = V->pieces;
    for (int sum = 4; sum <= 2 * P; sum++) {
        for (int a = 2; a <= P; a++) {
            int b = sum - a;
            if (b < 2 || b > P) continue;
            uint64_t qh = 0, qt = 0, nstate = 0;

            /* 第1段階: 組の中の局面を見て、分かるものを確定させる */
            for (uint64_t code = 0; code < total; code++) {
                if (g_popW[code] != a || g_popB[code] != b) continue;
                Pos p; decode(code, &p);
                int ca = a, cb = b;
                nstate++;
                for (int side = 0; side < 2; side++) {
                    uint64_t s = sidx(code, side);
                    int mine = side == 0 ? ca : cb, his = side == 0 ? cb : ca;
                    if (mine < 3) { g_val[s] = LOSS; queue[qt++] = s; continue; }
                    if (his < 3) { g_val[s] = WIN; queue[qt++] = s; continue; }
                    int nm = gen_moves(&p, side, mv);
                    if (nm == 0) { g_val[s] = LOSS; queue[qt++] = s; continue; }
                    int cnt = 0, win = 0;
                    for (int k = 0; k < nm; k++) {
                        Pos q = p; apply(&q, side, &mv[k]);
                        if (mv[k].cap < 0) { cnt++; continue; }   /* 同じ組の中。あとで数える */
                        uint64_t t = sidx(encode(&q), 1 - side);  /* 駒が減った組。もう確定している */
                        if (g_val[t] == LOSS) { win = 1; break; }
                        if (g_val[t] == UNKNOWN) cnt++;           /* 引き分け。負けにはならない */
                    }
                    if (win) { g_val[s] = WIN; queue[qt++] = s; continue; }
                    if (cnt == 0) { g_val[s] = LOSS; queue[qt++] = s; continue; }
                    g_cnt[s] = (uint16_t)cnt;
                }
            }

            /* 第2段階: 組の中だけを逆向きにたどる */
            while (qh < qt) {
                uint64_t s = queue[qh++];
                int side = (int)(s & 1);
                Pos t; decode(s >> 1, &t);
                int np = gen_pred_nocap(&t, side, pred);
                for (int k = 0; k < np; k++) {
                    uint64_t u = sidx(encode(&pred[k]), 1 - side);
                    if (g_val[u]) continue;
                    if (g_val[s] == LOSS) { g_val[u] = WIN; queue[qt++] = u; }
                    else if (--g_cnt[u] == 0) { g_val[u] = LOSS; queue[qt++] = u; }
                }
            }
            if (verbose) {
                long nw = 0, nl = 0, nd = 0;
                for (uint64_t code = 0; code < total; code++) {
                    if (g_popW[code] != a || g_popB[code] != b) continue;
                    for (int side = 0; side < 2; side++) {
                        int v = g_val[sidx(code, side)];
                        if (v == WIN) nw++; else if (v == LOSS) nl++; else nd++;
                    }
                }
                printf("    先手%d個・後手%d個: 局面 %llu／手番の勝ち %ld・負け %ld・引き分け %ld\n",
                       a, b, (unsigned long long)nstate * 2, nw, nl, nd);
            }
            fflush(stdout);
        }
    }
    free(queue);
}

/* ── 置く段階を前向きに読む ──
 * 戻り値は「手番の側から見て」1=勝ち 0=引き分け -1=負け。 */
typedef struct { uint64_t key; signed char val; } PTT;
#define PBITS 24
static PTT *g_ptt;
static long g_pnodes;
static int g_usett = 1;         /* 0 にすると表を使わずに読む（検算用） */

static int solve_placing(Pos *p, int side, int leftW, int leftB) {
    g_pnodes++;
    int left = side == 0 ? leftW : leftB;
    if (left == 0 && (side == 0 ? leftB : leftW) == 0) {
        /* 置き終わった。ここから先は後退解析の表が答えを持っている */
        uint64_t s = sidx(encode(p), side);
        if (g_val[s] == WIN) return 1;
        if (g_val[s] == LOSS) return -1;
        return 0;
    }
    uint64_t key = encode(p) * 2 + (uint64_t)side;
    key = key * 37 + (uint64_t)(leftW * 16 + leftB);
    key ^= key >> 29; key *= 0xbf58476d1ce4e5b9ULL; key ^= key >> 32;
    if (!key) key = 1;
    PTT *e = &g_ptt[key >> (64 - PBITS)];
    if (g_usett && e->key == key) return e->val;

    Move mv[256];
    int nm = gen_places(p, side, mv);
    int best = -1;
    if (nm == 0) best = -1;        /* 置く場所が無い。起きないはずだが負け扱い */
    for (int k = 0; k < nm; k++) {
        Pos q = *p; apply(&q, side, &mv[k]);
        int nw = leftW - (side == 0), nb = leftB - (side == 1);
        /* 置く段階でも、相手が2個になったら勝ち（置き終わっていなければ続く） */
        int foecnt = count_of(&q, 2 - side) + (side == 0 ? nb : nw);
        int v;
        if (foecnt < 3) v = 1;
        else v = -solve_placing(&q, 1 - side, nw, nb);
        if (v > best) best = v;
        if (best == 1) break;
    }
    if (g_usett) { e->key = key; e->val = (signed char)best; }
    return best;
}

static const char *verdict3(int v) {
    return v > 0 ? "先手の勝ち" : (v < 0 ? "後手の勝ち" : "引き分け");
}

static void cmd_solve(Variant *v, int star) {
    V = v; STAR = star; build_tables();
    printf("\n■ %s を読み切る", v->name);
    if (star >= 0) printf("（まもりの点は %d番）", star);
    printf("\n");
    if (v->n > 16) {
        printf("    局面が多すぎて、この方法では読み切れません（3の%d乗）。\n", v->n);
        return;
    }
    solve_moving(1);
    g_ptt = calloc((size_t)1 << PBITS, sizeof(PTT));
    if (!g_ptt) { fprintf(stderr, "memory\n"); exit(1); }
    g_pnodes = 0;
    Pos p; memset(&p, 0, sizeof(p));
    int r = solve_placing(&p, 0, v->pieces, v->pieces);
    printf("    → %s（置く段階で調べた局面 %ld）\n", verdict3(r), g_pnodes);
    free(g_ptt); free(g_val); free(g_cnt); free(g_popW); free(g_popB);
        g_popW = NULL; g_popB = NULL;
    g_val = NULL; g_cnt = NULL;
}

static void cmd_stars(Variant *v) {
    printf("\n■ 「まもりの点」の位置を変えて読み切る（%s）\n", v->name);
    for (int s = -1; s < v->n; s++) {
        V = v; STAR = s; build_tables();
        if (v->n > 16) { printf("    読み切れません\n"); return; }
        solve_moving(0);
        g_ptt = calloc((size_t)1 << PBITS, sizeof(PTT));
        g_pnodes = 0;
        Pos p; memset(&p, 0, sizeof(p));
        int r = solve_placing(&p, 0, v->pieces, v->pieces);
        if (s < 0) printf("    まもりの点なし : %s\n", verdict3(r));
        else        printf("    まもりの点 %2d番 : %s\n", s, verdict3(r));
        fflush(stdout);
        free(g_ptt); free(g_val); free(g_cnt); free(g_popW); free(g_popB);
        g_popW = NULL; g_popB = NULL;
        g_val = NULL; g_cnt = NULL;
    }
}

/* 最初の1個をどこへ置くとどうなるか。
 * 盤の対称な点どうしは同じ結果でなければならないので、これも突き合わせになる。 */
static void cmd_first(Variant *v, int star) {
    V = v; STAR = star; build_tables();
    printf("\n■ %s・最初の1個をどこへ置くか", v->name);
    if (star >= 0) printf("（まもりの点は %d番）", star);
    printf("\n");
    if (v->n > 16) { printf("    読み切れません\n"); return; }
    solve_moving(0);
    g_ptt = calloc((size_t)1 << PBITS, sizeof(PTT));
    if (!g_ptt) { fprintf(stderr, "memory\n"); exit(1); }
    for (int i = 0; i < v->n; i++) {
        Pos p; memset(&p, 0, sizeof(p));
        p.occ[i] = 1;
        g_pnodes = 0;
        int r = -solve_placing(&p, 1, v->pieces - 1, v->pieces);
        int deg = 0; for (int a = 0; a < MAXADJ && v->adj[i][a] >= 0; a++) deg++;
        printf("    %2d番（隣%d点・ミル%d本）: %s\n", i, deg, g_natmill[i], verdict3(r));
        fflush(stdout);
    }
    free(g_ptt); free(g_val); free(g_cnt); free(g_popW); free(g_popB);
    g_val = NULL; g_cnt = NULL; g_popW = NULL; g_popB = NULL;
}

/* 「まもりの点」を入れると、勝ち負けの表がどれだけ変わるか数える。 */
static void cmd_cmp(Variant *v, int star) {
    V = v; build_tables();
    if (v->n > 16) { printf("    読み切れません\n"); return; }
    uint64_t total = g_pow3[v->n];
    STAR = -1; solve_moving(0);
    unsigned char *base = malloc(total * 2);
    if (!base) { fprintf(stderr, "memory\n"); exit(1); }
    memcpy(base, g_val, total * 2);
    unsigned char *popW = g_popW, *popB = g_popB;
    g_popW = NULL; g_popB = NULL;
    free(g_val); free(g_cnt);
    STAR = star; solve_moving(0);
    long diff = 0, n = 0, w2l = 0, w2d = 0, d2w = 0, d2l = 0, l2w = 0, l2d = 0;
    for (uint64_t code = 0; code < total; code++) {
        int a = popW[code], b = popB[code];
        if (a < 2 || b < 2 || a > v->pieces || b > v->pieces) continue;
        for (int side = 0; side < 2; side++) {
            uint64_t s = sidx(code, side);
            n++;
            if (base[s] == g_val[s]) continue;
            diff++;
            if (base[s] == WIN && g_val[s] == LOSS) w2l++;
            else if (base[s] == WIN) w2d++;
            else if (base[s] == LOSS && g_val[s] == WIN) l2w++;
            else if (base[s] == LOSS) l2d++;
            else if (g_val[s] == WIN) d2w++;
            else d2l++;
        }
    }
    printf("\n■ %s・まもりの点 %d番 を入れたときの変わりかた\n", v->name, star);
    printf("    見た局面 %ld／値が変わった局面 %ld（%.3f%%）\n", n, diff, n ? 100.0 * diff / n : 0.0);
    printf("    勝ち→負け %ld／勝ち→引き分け %ld／引き分け→勝ち %ld／引き分け→負け %ld／負け→勝ち %ld／負け→引き分け %ld\n",
           w2l, w2d, d2w, d2l, l2w, l2d);
    free(base); free(g_val); free(g_cnt); free(g_popW); free(g_popB); free(popW); free(popB);
    g_val = NULL; g_cnt = NULL; g_popW = NULL; g_popB = NULL;
}

/* 手を順に打って盤を出す。ゲーム本体との照合用。
 * 手の書きかた:  4 = 4番に置く   4>5 = 4番から5番へ動かす   うしろに x7 で7番を取る
 * 例) "0 8 1 9 2x8" */
static void cmd_moves(Variant *v, int star, const char *list) {
    V = v; STAR = star; build_tables();
    Pos p; memset(&p, 0, sizeof(p));
    int left[2] = { v->pieces, v->pieces }, side = 0, nth = 0;
    const char *s = list;
    while (*s) {
        while (*s == ' ' || *s == ',') s++;
        if (!*s) break;
        int from = -1, to = -1, cap = -1;
        char *e;
        long x = strtol(s, &e, 10);
        if (e == s) { printf("読めない手: %s\n", s); exit(1); }
        s = e;
        if (*s == '>') { from = (int)x; s++; to = (int)strtol(s, &e, 10); s = e; }
        else to = (int)x;
        if (*s == 'x') { s++; cap = (int)strtol(s, &e, 10); s = e; }
        nth++;
        /* 打てる手かどうか確かめる */
        Move mv[512];
        int nm = (left[side] > 0) ? gen_places(&p, side, mv) : gen_moves(&p, side, mv);
        int ok = 0;
        for (int k = 0; k < nm; k++)
            if (mv[k].from == from && mv[k].to == to && mv[k].cap == cap) ok = 1;
        if (!ok) { printf("%d手目 は打てない手です（%d>%d x%d）\n", nth, from, to, cap); exit(1); }
        Move m = { (signed char)from, (signed char)to, (signed char)cap };
        apply(&p, side, &m);
        if (left[side] > 0) left[side]--;
        side = 1 - side;
    }
    printf("手数 %d／つぎは %s\n", nth, side == 0 ? "先手" : "後手");
    printf("手持ち 先手%d個・後手%d個／盤上 先手%d個・後手%d個\n",
           left[0], left[1], count_of(&p, 1), count_of(&p, 2));
    for (int i = 0; i < V->n; i++)
        printf("%d%s", p.occ[i], i + 1 == V->n ? "\n" : ",");
}

/* ── 検算 ── */
int mo_plain(Pos *p, int side, int lw, int lb, long *nodes);

static unsigned rnd_state = 123456789u;
static unsigned rnd(void) { rnd_state = rnd_state * 1103515245u + 12345u; return rnd_state >> 16; }

static void cmd_check(void) {
    Variant *vs[3] = { &V3, &V6, &V9 };

    printf("[1] 盤の形がつじつま合っているか\n");
    {
        int bad = 0, millbad = 0;
        for (int k = 0; k < 3; k++) {
            V = vs[k]; build_tables();
            /* 隣どうしは両向きになっているか */
            for (int i = 0; i < V->n; i++)
                for (int a = 0; a < MAXADJ && V->adj[i][a] >= 0; a++) {
                    int j = V->adj[i][a], back = 0;
                    for (int c = 0; c < MAXADJ && V->adj[j][c] >= 0; c++) if (V->adj[j][c] == i) back = 1;
                    if (!back) bad++;
                }
            /* ミルの3点は線でつながっているか（まん中が両はしの隣） */
            for (int m = 0; m < V->nmill; m++) {
                int x = V->mill[m][0], y = V->mill[m][1], z = V->mill[m][2], ok1 = 0, ok2 = 0;
                for (int c = 0; c < MAXADJ && V->adj[y][c] >= 0; c++) {
                    if (V->adj[y][c] == x) ok1 = 1;
                    if (V->adj[y][c] == z) ok2 = 1;
                }
                if (!(ok1 && ok2)) millbad++;
            }
        }
        printf("    片道だけの線: %d（0であるべき）／線でつながっていないミル: %d（0であるべき）\n", bad, millbad);
        if (bad || millbad) exit(1);
    }

    printf("[2] ミルの見つけかた\n");
    {
        V = &V9; STAR = -1; build_tables();
        Pos p; memset(&p, 0, sizeof(p));
        p.occ[0] = 1; p.occ[1] = 1;
        printf("    0,1 に先手: 1番はミルか %d（0であるべき）\n", in_mill(&p, 1));
        if (in_mill(&p, 1)) exit(1);
        p.occ[2] = 1;
        printf("    0,1,2 に先手: 1番はミルか %d（1であるべき）\n", in_mill(&p, 1));
        if (!in_mill(&p, 1)) exit(1);
        p.occ[2] = 2;
        printf("    2番だけ後手に変える: 1番はミルか %d（0であるべき）\n", in_mill(&p, 1));
        if (in_mill(&p, 1)) exit(1);
        /* 橋のミル */
        Pos q; memset(&q, 0, sizeof(q));
        q.occ[1] = 1; q.occ[9] = 1; q.occ[17] = 1;
        printf("    1,9,17（橋）に先手: 9番はミルか %d（1であるべき）\n", in_mill(&q, 9));
        if (!in_mill(&q, 9)) exit(1);
    }

    printf("[3] 取れる駒の決まり\n");
    {
        V = &V9; STAR = -1; build_tables();
        Pos p; memset(&p, 0, sizeof(p));
        p.occ[8] = 2; p.occ[9] = 2; p.occ[10] = 2;   /* 後手のミル */
        p.occ[0] = 2;                                 /* ミルに入っていない駒 */
        int c[MAXN];
        int n = capturable(&p, 2, c);
        printf("    ミル3個＋ミル外1個: 取れるのは %d個（1であるべき、場所 %d）\n", n, n ? c[0] : -1);
        if (n != 1 || c[0] != 0) exit(1);
        p.occ[0] = 0;
        n = capturable(&p, 2, c);
        printf("    全部ミルの中: 取れるのは %d個（3であるべき）\n", n);
        if (n != 3) exit(1);
        /* まもりの点 */
        p.occ[0] = 2; STAR = 0;
        n = capturable(&p, 2, c);
        printf("    まもりの点にミル外の駒: 取れるのは %d個（3であるべき＝ミルの中から取る）\n", n);
        if (n != 3) exit(1);
        for (int k = 0; k < n; k++) if (c[k] == 0) { printf("    まもりの点が候補に入っている\n"); exit(1); }
        STAR = -1;
    }

    printf("[4] 手を作るのと、逆向きにたどるのが合うか\n");
    {
        int bad = 0, checked = 0;
        for (int k = 0; k < 2; k++) {
            V = vs[k]; STAR = -1; build_tables();
            for (int t = 0; t < 3000; t++) {
                Pos p; memset(&p, 0, sizeof(p));
                /* でたらめに駒を置く */
                int np = 3 + (int)(rnd() % (unsigned)(V->pieces - 2));
                for (int who = 1; who <= 2; who++)
                    for (int c = 0; c < np; c++) {
                        int i = (int)(rnd() % (unsigned)V->n);
                        if (!p.occ[i]) p.occ[i] = (unsigned char)who;
                    }
                int side = (int)(rnd() % 2);
                if (count_of(&p, 1) < 3 || count_of(&p, 2) < 3) continue;
                Move mv[512];
                int nm = gen_moves(&p, side, mv);
                for (int m = 0; m < nm; m++) {
                    if (mv[m].cap >= 0) continue;         /* 取らない手だけ */
                    Pos q = p; apply(&q, side, &mv[m]);
                    Pos pred[512];
                    int npd = gen_pred_nocap(&q, 1 - side, pred);
                    int found = 0;
                    for (int d = 0; d < npd; d++)
                        if (!memcmp(pred[d].occ, p.occ, (size_t)V->n)) found = 1;
                    checked++;
                    if (!found) bad++;
                }
            }
        }
        printf("    取らない手 %d通りのうち、逆向きにたどれなかった数: %d（0であるべき）\n", checked, bad);
        if (bad || checked < 1000) exit(1);
    }

    printf("[5] 残り3個で飛べるか（9メンズモリスだけ）\n");
    {
        V = &V9; STAR = -1; build_tables();
        Pos p; memset(&p, 0, sizeof(p));
        p.occ[0] = 1; p.occ[2] = 1; p.occ[4] = 1;      /* 先手3個。どれも隣は空 */
        p.occ[8] = 2; p.occ[10] = 2; p.occ[12] = 2; p.occ[14] = 2;
        Move mv[512];
        int nm = gen_moves(&p, 0, mv);
        int empt = 0;
        for (int i = 0; i < V->n; i++) if (!p.occ[i]) empt++;
        printf("    先手3個・空き%d点: 手の数 %d（飛べるなら 3×空き以上）\n", empt, nm);
        if (nm < 3 * (empt - 1)) { printf("    飛べていない\n"); exit(1); }
        V = &V6;
        build_tables();
        Pos r; memset(&r, 0, sizeof(r));
        r.occ[0] = 1; r.occ[2] = 1; r.occ[4] = 1;
        r.occ[8] = 2; r.occ[10] = 2; r.occ[12] = 2;
        int nm6 = gen_moves(&r, 0, mv);
        printf("    6メンズモリスは3個でも飛ばない: 手の数 %d（隣への手だけ＝6であるべき）\n", nm6);
        if (nm6 != 6) exit(1);
    }

    printf("[6] 後退解析の答えが、それ自体でつじつま合っているか（3メンズモリス）\n");
    {
        V = &V3; STAR = -1; build_tables();
        solve_moving(0);
        uint64_t total = g_pow3[V->n];
        long badwin = 0, badloss = 0, baddraw = 0, nw = 0, nl = 0, nd = 0;
        Move mv[512];
        for (uint64_t code = 0; code < total; code++) {
            int a = g_popW[code], b = g_popB[code];
            if (a != 3 || b != 3) continue;          /* 3メンズモリスは常に3対3 */
            Pos p; decode(code, &p);
            for (int side = 0; side < 2; side++) {
                uint64_t s = sidx(code, side);
                int nm = gen_moves(&p, side, mv);
                if (nm == 0) continue;               /* 終わっている局面は別扱い */
                int anyloss = 0, allwin = 1, anydraw = 0;
                for (int k = 0; k < nm; k++) {
                    Pos q = p; apply(&q, side, &mv[k]);
                    int cf = count_of(&q, 2 - side);
                    int tv;
                    if (cf < 3) tv = LOSS;           /* 相手が2個になった＝相手の負け */
                    else tv = g_val[sidx(encode(&q), 1 - side)];
                    if (tv == LOSS) anyloss = 1;
                    if (tv != WIN) allwin = 0;
                    if (tv == UNKNOWN) anydraw = 1;
                }
                if (g_val[s] == WIN) { nw++; if (!anyloss) badwin++; }
                else if (g_val[s] == LOSS) { nl++; if (!allwin) badloss++; }
                else { nd++; if (anyloss || !anydraw) baddraw++; }
            }
        }
        printf("    勝ち %ld／負け %ld／引き分け %ld\n", nw, nl, nd);
        printf("    勝ちなのに負けへ進む手が無い: %ld（0であるべき）\n", badwin);
        printf("    負けなのに勝ち以外へ進める: %ld（0であるべき）\n", badloss);
        printf("    引き分けなのにつじつまが合わない: %ld（0であるべき）\n", baddraw);
        if (badwin || badloss || baddraw) exit(1);
        free(g_val); free(g_cnt); free(g_popW); free(g_popB);
        g_val = NULL; g_cnt = NULL; g_popW = NULL; g_popB = NULL;
    }

    printf("[7] 手で分かる終わりかた\n");
    {
        V = &V9; STAR = -1; build_tables();
        Pos p; memset(&p, 0, sizeof(p));
        p.occ[0] = 1; p.occ[1] = 1;                 /* 先手2個 */
        p.occ[8] = 2; p.occ[9] = 2; p.occ[10] = 2;
        printf("    先手が2個: 先手の駒の数 %d（3未満なので先手の負け）\n", count_of(&p, 1));
        if (count_of(&p, 1) >= 3) exit(1);
        /* 動けない局面。先手3個を角に閉じこめる */
        Pos q; memset(&q, 0, sizeof(q));
        q.occ[0] = 1; q.occ[1] = 2; q.occ[7] = 2;
        q.occ[2] = 1; q.occ[3] = 2;
        q.occ[4] = 1; q.occ[5] = 2;
        Move mv[512];
        int nm = gen_moves(&q, 0, mv);
        printf("    先手3個が全部ふさがれている: 手の数 %d", nm);
        printf("（9メンズモリスは3個で飛べるので 0 にはならない）\n");
        V = &V6; build_tables();
        Pos r; memset(&r, 0, sizeof(r));
        r.occ[0] = 1; r.occ[1] = 2; r.occ[7] = 2;
        r.occ[2] = 1; r.occ[3] = 2;
        r.occ[4] = 1; r.occ[5] = 2;
        int nm6 = gen_moves(&r, 0, mv);
        printf("    6メンズモリスで同じ形: 手の数 %d（0であるべき＝負け）\n", nm6);
        if (nm6 != 0) exit(1);
    }

    printf("[8] 別のやり方で出した答えと一致するか（3メンズモリス）\n");
    {
        /* [6] は「答えがそれ自体でつじつま合っているか」を見ただけなので、
         * ぐるぐる回る勝ち（根拠のない勝ち）までは弾けない。
         * そこで、後退解析とはまったく別の手順＝
         * 「全部不明から始めて、分かるものを足せなくなるまで繰り返す」
         * で同じ表をもう一度作り、1局面ずつ突き合わせる。 */
        V = &V3; STAR = -1; build_tables();
        solve_moving(0);
        uint64_t total = g_pow3[V->n];
        unsigned char *v2 = calloc(total * 2, 1);
        if (!v2) { fprintf(stderr, "memory\n"); exit(1); }
        Move mv[512];
        int round = 0;
        for (;;) {
            long changed = 0;
            for (uint64_t code = 0; code < total; code++) {
                if (g_popW[code] != 3 || g_popB[code] != 3) continue;
                Pos p; decode(code, &p);
                for (int side = 0; side < 2; side++) {
                    uint64_t s = sidx(code, side);
                    if (v2[s]) continue;
                    int nm = gen_moves(&p, side, mv);
                    if (nm == 0) { v2[s] = LOSS; changed++; continue; }
                    int anyloss = 0, allwin = 1;
                    for (int k = 0; k < nm; k++) {
                        Pos q = p; apply(&q, side, &mv[k]);
                        int tv;
                        if (count_of(&q, 2 - side) < 3) tv = LOSS;   /* 相手が2個 */
                        else tv = v2[sidx(encode(&q), 1 - side)];
                        if (tv == LOSS) { anyloss = 1; break; }
                        if (tv != WIN) allwin = 0;
                    }
                    if (anyloss) { v2[s] = WIN; changed++; }
                    else if (allwin) { v2[s] = LOSS; changed++; }
                }
            }
            round++;
            if (!changed) break;
        }
        long diff = 0, n3 = 0;
        for (uint64_t code = 0; code < total; code++) {
            if (g_popW[code] != 3 || g_popB[code] != 3) continue;
            for (int side = 0; side < 2; side++) {
                uint64_t s = sidx(code, side);
                n3++;
                if (v2[s] != g_val[s]) diff++;
            }
        }
        printf("    繰り返し %d回で落ち着いた／突き合わせた局面 %ld／食いちがい %ld（0であるべき）\n",
               round, n3, diff);
        free(v2);
        free(g_val); free(g_cnt); free(g_popW); free(g_popB);
        g_val = NULL; g_cnt = NULL; g_popW = NULL; g_popB = NULL;
        if (diff) exit(1);
    }

    printf("[9] 置く段階の読みが、表を使っても使わなくても同じか（3メンズモリス）\n");
    {
        V = &V3; STAR = -1; build_tables();
        solve_moving(0);
        int res[2]; long nodes[2];
        for (int t = 0; t < 2; t++) {
            g_usett = t;
            g_ptt = calloc((size_t)1 << PBITS, sizeof(PTT));
            if (!g_ptt) { fprintf(stderr, "memory\n"); exit(1); }
            g_pnodes = 0;
            Pos p; memset(&p, 0, sizeof(p));
            res[t] = solve_placing(&p, 0, V->pieces, V->pieces);
            nodes[t] = g_pnodes;
            free(g_ptt);
        }
        g_usett = 1;
        printf("    表なし: %s（局面 %ld）／表あり: %s（局面 %ld）\n",
               verdict3(res[0]), nodes[0], verdict3(res[1]), nodes[1]);
        if (res[0] != res[1]) { printf("    答えが食いちがっている\n"); exit(1); }
        free(g_val); free(g_cnt); free(g_popW); free(g_popB);
        g_val = NULL; g_cnt = NULL; g_popW = NULL; g_popB = NULL;
    }

    printf("[10] 先手と後手を入れ替えても同じ答えになるか（3メンズモリス）\n");
    {
        /* 盤も決まりも先手・後手で区別が無いので、
         * 「色を全部入れ替えて手番も入れ替えた局面」は同じ値でなければならない。
         * 組ごとに別々に計算しているので、これは独立した突き合わせになる。 */
        V = &V3; STAR = -1; build_tables();
        solve_moving(0);
        uint64_t total = g_pow3[V->n];
        long diff = 0, n = 0;
        for (uint64_t code = 0; code < total; code++) {
            int a = g_popW[code], b = g_popB[code];
            if (a < 2 || b < 2 || a > 3 || b > 3) continue;
            Pos p; decode(code, &p);
            Pos m = p;
            for (int i = 0; i < V->n; i++) if (m.occ[i]) m.occ[i] = (unsigned char)(3 - m.occ[i]);
            uint64_t mc = encode(&m);
            for (int side = 0; side < 2; side++) {
                n++;
                if (g_val[sidx(code, side)] != g_val[sidx(mc, 1 - side)]) diff++;
            }
        }
        printf("    突き合わせた局面 %ld／食いちがい %ld（0であるべき）\n", n, diff);
        free(g_val); free(g_cnt); free(g_popW); free(g_popB);
        g_val = NULL; g_cnt = NULL; g_popW = NULL; g_popB = NULL;
        if (diff) exit(1);
    }

    printf("[11] 盤をひっくり返しても同じ答えになるか（3メンズモリス）\n");
    {
        /* 3×3 の盤は、回転4通り×裏返し2通りの8通りで自分自身に重なる。
         * 重なった先の局面は同じ値でなければならない。
         * 局面の番号はまったく別の値になるので、これも独立した突き合わせになる。 */
        V = &V3; STAR = -1; build_tables();
        solve_moving(0);
        uint64_t total = g_pow3[V->n];
        int perm[8][9];
        for (int t = 0; t < 8; t++)
            for (int i = 0; i < 9; i++) {
                int r = i / 3, c = i % 3, nr, nc;
                int rot = t & 3, flip = t >> 2;
                if (flip) { int s = r; r = c; c = s; }
                switch (rot) {
                    case 0: nr = r;     nc = c;     break;
                    case 1: nr = c;     nc = 2 - r; break;
                    case 2: nr = 2 - r; nc = 2 - c; break;
                    default: nr = 2 - c; nc = r;    break;
                }
                perm[t][i] = nr * 3 + nc;
            }
        /* 作った写しが、ほんとうに盤を保つか先に確かめる */
        int permbad = 0;
        for (int t = 0; t < 8; t++) {
            for (int m = 0; m < V->nmill; m++) {
                int q[3] = { perm[t][V->mill[m][0]], perm[t][V->mill[m][1]], perm[t][V->mill[m][2]] };
                int found = 0;
                for (int m2 = 0; m2 < V->nmill; m2++) {
                    int *w = V->mill[m2], hit = 0;
                    for (int k = 0; k < 3; k++)
                        for (int l = 0; l < 3; l++) if (q[k] == w[l]) hit++;
                    if (hit == 3) found = 1;
                }
                if (!found) permbad++;
            }
            int seen[9] = {0};
            for (int i = 0; i < 9; i++) seen[perm[t][i]]++;
            for (int i = 0; i < 9; i++) if (seen[i] != 1) permbad++;
        }
        printf("    8通りの写しが盤を保たない数: %d（0であるべき）\n", permbad);
        if (permbad) exit(1);
        long diff = 0, n = 0;
        for (uint64_t code = 0; code < total; code++) {
            int a = g_popW[code], b = g_popB[code];
            if (a < 2 || b < 2 || a > 3 || b > 3) continue;
            Pos p; decode(code, &p);
            for (int t = 1; t < 8; t++) {
                Pos q; memset(&q, 0, sizeof(q));
                for (int i = 0; i < 9; i++) q.occ[perm[t][i]] = p.occ[i];
                uint64_t qc = encode(&q);
                for (int side = 0; side < 2; side++) {
                    n++;
                    if (g_val[sidx(code, side)] != g_val[sidx(qc, side)]) diff++;
                }
            }
        }
        printf("    突き合わせた局面 %ld／食いちがい %ld（0であるべき）\n", n, diff);
        free(g_val); free(g_cnt); free(g_popW); free(g_popB);
        g_val = NULL; g_cnt = NULL; g_popW = NULL; g_popB = NULL;
        if (diff) exit(1);
    }

    printf("[12] 置く段階を、枝刈りも表もなしで読んでも同じか（3メンズモリス）\n");
    {
        /* [9] は表の有無を比べただけで、αβの枝刈りそのものは両方で使っている。
         * ここでは刈らずに全部の手を見る素朴な読みで同じ答えが出るかを確かめる。 */
        V = &V3; STAR = -1; build_tables();
        solve_moving(0);
        /* 素朴な読み。戻り値は手番から見て 1=勝ち 0=引き分け -1=負け */
        long plain_nodes = 0;
        Pos p0; memset(&p0, 0, sizeof(p0));
        int r0 = mo_plain(&p0, 0, V->pieces, V->pieces, &plain_nodes);
        g_ptt = calloc((size_t)1 << PBITS, sizeof(PTT));
        if (!g_ptt) { fprintf(stderr, "memory\n"); exit(1); }
        g_usett = 1; g_pnodes = 0;
        Pos p1; memset(&p1, 0, sizeof(p1));
        int r1 = solve_placing(&p1, 0, V->pieces, V->pieces);
        free(g_ptt);
        printf("    刈らずに読む: %s（局面 %ld）／ふだんの読み: %s（局面 %ld）\n",
               verdict3(r0), plain_nodes, verdict3(r1), g_pnodes);
        if (r0 != r1) { printf("    答えが食いちがっている\n"); exit(1); }
        free(g_val); free(g_cnt); free(g_popW); free(g_popB);
        g_val = NULL; g_cnt = NULL; g_popW = NULL; g_popB = NULL;
    }

    printf("検算すべて通過\n");
}

/* 枝刈りも置換表も使わない、ただの読み。検算[12]で使う。 */
int mo_plain(Pos *p, int side, int lw, int lb, long *nodes) {
    (*nodes)++;
    if (lw == 0 && lb == 0) {
        uint64_t s = sidx(encode(p), side);
        if (g_val[s] == WIN) return 1;
        if (g_val[s] == LOSS) return -1;
        return 0;
    }
    Move mv[256];
    int nm = gen_places(p, side, mv);
    if (nm == 0) return -1;
    int best = -1;
    for (int k = 0; k < nm; k++) {
        Pos q = *p;
        apply(&q, side, &mv[k]);
        int nw = lw - (side == 0), nb = lb - (side == 1);
        int foe = count_of(&q, 2 - side) + (side == 0 ? nb : nw);
        int v = (foe < 3) ? 1 : -mo_plain(&q, 1 - side, nw, nb, nodes);
        if (v > best) best = v;          /* 刈らない。全部の手を見る */
    }
    return best;
}

int main(int argc, char **argv) {
    setvbuf(stdout, NULL, _IOLBF, 0);
    g_pow3[0] = 1;
    for (int i = 1; i <= MAXN; i++) g_pow3[i] = g_pow3[i - 1] * 3;
    const char *cmd = argc > 1 ? argv[1] : "check";
    Variant *vs[3] = { &V3, &V6, &V9 };
    if (!strcmp(cmd, "board")) {
        if (argc > 2) {
            int k = atoi(argv[2]);
            cmd_board(k == 3 ? &V3 : k == 6 ? &V6 : &V9);
        } else for (int i = 0; i < 3; i++) cmd_board(vs[i]);
    } else if (!strcmp(cmd, "solve")) {
        int k = atoi(argv[2]);
        cmd_solve(k == 3 ? &V3 : k == 6 ? &V6 : &V9, argc > 3 ? atoi(argv[3]) : -1);
    } else if (!strcmp(cmd, "stars")) {
        int k = atoi(argv[2]);
        cmd_stars(k == 3 ? &V3 : k == 6 ? &V6 : &V9);
    } else if (!strcmp(cmd, "first")) {
        int k = atoi(argv[2]);
        cmd_first(k == 3 ? &V3 : k == 6 ? &V6 : &V9, argc > 3 ? atoi(argv[3]) : -1);
    } else if (!strcmp(cmd, "cmp")) {
        int k = atoi(argv[2]);
        cmd_cmp(k == 3 ? &V3 : k == 6 ? &V6 : &V9, argc > 3 ? atoi(argv[3]) : 0);
    } else if (!strcmp(cmd, "moves")) {
        if (argc < 5) { fprintf(stderr, "使い方: ./mo moves v 星 \"0 8 1>2\"\n"); return 1; }
        int k = atoi(argv[2]);
        cmd_moves(k == 3 ? &V3 : k == 6 ? &V6 : &V9, atoi(argv[3]), argv[4]);
    } else if (!strcmp(cmd, "check")) {
        cmd_check();
    } else {
        fprintf(stderr, "使い方: ./mo check|board|solve|stars|first|moves|cmp\n");
        return 1;
    }
    return 0;
}
