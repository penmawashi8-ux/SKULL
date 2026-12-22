/* ブロックス・デュオの解析
 *
 *   gcc -O2 -Wall -o blokus blokus.c
 *
 * 盤は n×n。読み切りに使うビットボードが 64 ビットなので n は 8 まで。
 * 数えるだけのコマンド（pieces / place / firstcount）は 14×14 でも動く。
 *
 * ルール（ブロックス・デュオ）
 *   - 2人。どちらも同じ21個のピースを1個ずつ持つ。
 *   - 最初の1個は、自分のスタート地点のマスを踏んでいなければならない。
 *   - 2個目からは、自分の置いたピースと「かどだけ」で接していること。
 *     自分のピースと辺でくっつけてはいけない。相手とはくっついてよい。
 *   - 置けなくなった人はパス。両方パスで終わり。
 *   - 置いたマスの数が多いほうが勝ち。
 *
 * ローカルルール「つけたし」
 *   1ゲームに1回だけ、自分のピースと辺でぴったりくっつけて置いてよい。
 *   （かどで接する必要はなく、辺でも、かどでも、どちらかで自分と接していればよい）
 */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#include <time.h>

typedef unsigned long long u64;

#define MAXCELL 5          /* ピースの最大マス数（ペントミノまで） */
#define MAXFIX  128        /* 向きちがいを含むピースの総数（実際は91） */
#define MAXFREE 32         /* 裏返し・回転を同じとみなしたピースの数（実際は21） */

/* ───────────────────────── ピースを作る ───────────────────────── */

typedef struct {
    int n;                 /* マス数 */
    signed char r[MAXCELL], c[MAXCELL];   /* 正規化した座標（最小が0） */
    int h, w;              /* 高さ・幅 */
    int free_id;           /* 裏返し・回転を同じとみなしたときの番号 */
} Fix;

static Fix FIXP[MAXFIX];
static int NFIX = 0;
static int NFREE = 0;
static int FREE_SIZE[MAXFREE];     /* その free ピースのマス数 */
static int FREE_NORI[MAXFREE];     /* その free ピースの向きの数 */
static char FREE_NAME[MAXFREE][8];

/* 座標の並びを「上から下、左から右」に並べ、左上を (0,0) に寄せる */
static void normalize(signed char *r, signed char *c, int n, int *h, int *w)
{
    int i, j, mr = 127, mc = 127, Mr = -127, Mc = -127;
    for (i = 0; i < n; i++) { if (r[i] < mr) mr = r[i]; if (c[i] < mc) mc = c[i]; }
    for (i = 0; i < n; i++) { r[i] -= mr; c[i] -= mc; }
    /* 単純な挿入ソート（n は 5 まで） */
    for (i = 1; i < n; i++) {
        signed char rr = r[i], cc = c[i];
        for (j = i - 1; j >= 0 && (r[j] > rr || (r[j] == rr && c[j] > cc)); j--) {
            r[j + 1] = r[j]; c[j + 1] = c[j];
        }
        r[j + 1] = rr; c[j + 1] = cc;
    }
    for (i = 0; i < n; i++) { if (r[i] > Mr) Mr = r[i]; if (c[i] > Mc) Mc = c[i]; }
    *h = Mr + 1; *w = Mc + 1;
}

static int same_shape(const Fix *a, const Fix *b)
{
    int i;
    if (a->n != b->n) return 0;
    for (i = 0; i < a->n; i++) if (a->r[i] != b->r[i] || a->c[i] != b->c[i]) return 0;
    return 1;
}

/* (r,c) を t 番目の対称変換にかける。t=0..3 は回転、t=4..7 は裏返してから回転 */
static void symop(int t, int r, int c, int *or_, int *oc)
{
    if (t >= 4) { c = -c; t -= 4; }
    switch (t) {
        case 0: *or_ = r;  *oc = c;  break;
        case 1: *or_ = c;  *oc = -r; break;
        case 2: *or_ = -r; *oc = -c; break;
        default:*or_ = -c; *oc = r;  break;
    }
}

static void transform(const Fix *in, int t, Fix *out)
{
    int i, rr, cc;
    out->n = in->n;
    for (i = 0; i < in->n; i++) {
        symop(t, in->r[i], in->c[i], &rr, &cc);
        out->r[i] = (signed char)rr; out->c[i] = (signed char)cc;
    }
    normalize(out->r, out->c, out->n, &out->h, &out->w);
}

/* 辞書順でくらべる（free ピースの代表を決めるため） */
static int shape_cmp(const Fix *a, const Fix *b)
{
    int i;
    if (a->n != b->n) return a->n - b->n;
    for (i = 0; i < a->n; i++) {
        if (a->r[i] != b->r[i]) return a->r[i] - b->r[i];
        if (a->c[i] != b->c[i]) return a->c[i] - b->c[i];
    }
    return 0;
}

static int find_fix(const Fix *f)
{
    int i;
    for (i = 0; i < NFIX; i++) if (same_shape(&FIXP[i], f)) return i;
    return -1;
}

/* 大きさ 1 から maxcell まで、向きちがいを別々に数えたピースを全部作る */
static void gen_pieces(int maxcell)
{
    static const int DR[4] = { -1, 1, 0, 0 }, DC[4] = { 0, 0, -1, 1 };
    int size, i, j, d, k;
    Fix f;

    NFIX = 0;
    memset(&f, 0, sizeof f);
    f.n = 1; f.r[0] = 0; f.c[0] = 0; normalize(f.r, f.c, 1, &f.h, &f.w);
    FIXP[NFIX++] = f;

    for (size = 1; size < maxcell; size++) {
        int start = 0, end = NFIX;
        for (i = start; i < end; i++) {
            if (FIXP[i].n != size) continue;
            for (j = 0; j < size; j++) {
                for (d = 0; d < 4; d++) {
                    int nr = FIXP[i].r[j] + DR[d], nc = FIXP[i].c[j] + DC[d];
                    int dup = 0;
                    for (k = 0; k < size; k++)
                        if (FIXP[i].r[k] == nr && FIXP[i].c[k] == nc) { dup = 1; break; }
                    if (dup) continue;
                    f = FIXP[i];
                    f.r[size] = (signed char)nr; f.c[size] = (signed char)nc;
                    f.n = size + 1;
                    normalize(f.r, f.c, f.n, &f.h, &f.w);
                    if (find_fix(&f) < 0) {
                        if (NFIX >= MAXFIX) { fprintf(stderr, "ピースが多すぎる\n"); exit(1); }
                        FIXP[NFIX++] = f;
                    }
                }
            }
        }
    }

    /* 裏返し・回転で同じものをまとめる */
    for (i = 0; i < NFIX; i++) FIXP[i].free_id = -1;
    NFREE = 0;
    for (i = 0; i < NFIX; i++) {
        Fix best, t;
        int bi;
        if (FIXP[i].free_id >= 0) continue;
        /* 8通りの変換のうち、辞書順でいちばん小さいものを代表にする */
        transform(&FIXP[i], 0, &best);
        for (k = 1; k < 8; k++) { transform(&FIXP[i], k, &t); if (shape_cmp(&t, &best) < 0) best = t; }
        bi = NFREE++;
        FREE_SIZE[bi] = FIXP[i].n;
        FREE_NORI[bi] = 0;
        for (j = 0; j < NFIX; j++) {
            Fix b2, t2;
            if (FIXP[j].n != FIXP[i].n || FIXP[j].free_id >= 0) continue;
            transform(&FIXP[j], 0, &b2);
            for (k = 1; k < 8; k++) { transform(&FIXP[j], k, &t2); if (shape_cmp(&t2, &b2) < 0) b2 = t2; }
            if (shape_cmp(&b2, &best) == 0) { FIXP[j].free_id = bi; FREE_NORI[bi]++; }
        }
    }
    /* 番号を「マス数の小さい順、同じならかたちの順」に付け直す。
       ゲーム画面（JavaScript）も同じ順に並べているので、ピース番号が一致する。 */
    {
        int order[MAXFREE], m = 0, s;
        Fix canon[MAXFREE];
        for (i = 0; i < NFREE; i++) {
            int j, t;
            for (j = 0; j < NFIX; j++) if (FIXP[j].free_id == i) break;
            transform(&FIXP[j], 0, &canon[i]);
            for (t = 1; t < 8; t++) {
                Fix g; transform(&FIXP[j], t, &g);
                if (shape_cmp(&g, &canon[i]) < 0) canon[i] = g;
            }
        }
        for (s = 1; s <= maxcell; s++) {
            int cnt = 0, pick;
            for (i = 0; i < NFREE; i++) if (FREE_SIZE[i] == s) cnt++;
            while (cnt-- > 0) {
                pick = -1;
                for (i = 0; i < NFREE; i++) {
                    if (FREE_SIZE[i] != s || canon[i].n == 0) continue;
                    if (pick < 0 || shape_cmp(&canon[i], &canon[pick]) < 0) pick = i;
                }
                order[pick] = m++;
                canon[pick].n = 0;   /* 選んだ印 */
            }
        }
        for (i = 0; i < NFIX; i++) FIXP[i].free_id = order[FIXP[i].free_id];
        {
            int sz[MAXFREE], no[MAXFREE];
            for (i = 0; i < NFREE; i++) { sz[order[i]] = FREE_SIZE[i]; no[order[i]] = FREE_NORI[i]; }
            for (i = 0; i < NFREE; i++) { FREE_SIZE[i] = sz[i]; FREE_NORI[i] = no[i]; }
        }
    }
    {
        /* 通り名。ポリオミノは形がアルファベットに似ているので、
           昔からこの記号で呼ばれる。並び順は上で決めたとおりなので、
           ここは表を引くだけ。表と形が合っているかは check [17] で確かめる。 */
        static const char *LBL[6][12] = {
            { 0 },
            { "1" },
            { "2" },
            { "I3", "L3" },
            { "I4", "L4", "T4", "O4", "S4" },
            { "I", "L", "Y", "P", "U", "V", "T", "N", "F", "W", "Z", "X" },
        };
        int cnt[6]; memset(cnt, 0, sizeof cnt);
        for (i = 0; i < NFREE; i++) {
            int s = FREE_SIZE[i];
            const char *nm = (s <= 5 && cnt[s] < 12 && LBL[s][cnt[s]]) ? LBL[s][cnt[s]] : "?";
            snprintf(FREE_NAME[i], sizeof FREE_NAME[i], "%s", nm);
            cnt[s]++;
        }
    }
}

/* ───────────────────────── 盤と置きかた ───────────────────────── */

static int N, CELLS;
static u64 BOARD;                 /* 盤のマス全部 */
static u64 BLOCKED;               /* 使えないマス（今は使っていない） */
static int START[2];              /* スタート地点 */

typedef struct {
    u64 occ;      /* 置いたら埋まるマス */
    u64 edge;     /* 辺でとなり合うマス（盤の中だけ） */
    u64 diag;     /* かどで接するマス（盤の中だけ） */
    short fix;    /* 向きちがいを含むピース番号 */
    short piece;  /* free ピース番号 */
    short size;   /* マス数 */
} Place;

static Place *PL = NULL;
static int NPL = 0;
static int *PL_BY_PIECE_HEAD = NULL;   /* 使っていない（将来の並べ替え用） */

#define BIT(i) (1ULL << (i))

static void build_places(int maxcell)
{
    int i, dr, dc, k, cap;
    N = N; /* 既に設定済み */
    cap = 1 << 16;
    PL = (Place *)malloc(sizeof(Place) * cap);
    NPL = 0;
    for (i = 0; i < NFIX; i++) {
        if (FIXP[i].n > maxcell) continue;
        for (dr = 0; dr + FIXP[i].h <= N; dr++) {
            for (dc = 0; dc + FIXP[i].w <= N; dc++) {
                u64 occ = 0, edge = 0, diag = 0;
                int bad = 0;
                for (k = 0; k < FIXP[i].n; k++) {
                    int r = FIXP[i].r[k] + dr, c = FIXP[i].c[k] + dc;
                    occ |= BIT(r * N + c);
                }
                if (occ & BLOCKED) bad = 1;
                if (bad) continue;
                for (k = 0; k < FIXP[i].n; k++) {
                    int r = FIXP[i].r[k] + dr, c = FIXP[i].c[k] + dc;
                    int d;
                    static const int ER[4] = { -1, 1, 0, 0 }, EC[4] = { 0, 0, -1, 1 };
                    static const int XR[4] = { -1, -1, 1, 1 }, XC[4] = { -1, 1, -1, 1 };
                    for (d = 0; d < 4; d++) {
                        int rr = r + ER[d], cc = c + EC[d];
                        if (rr >= 0 && rr < N && cc >= 0 && cc < N) edge |= BIT(rr * N + cc);
                        rr = r + XR[d]; cc = c + XC[d];
                        if (rr >= 0 && rr < N && cc >= 0 && cc < N) diag |= BIT(rr * N + cc);
                    }
                }
                edge &= ~occ;
                diag &= ~occ;
                diag &= ~edge;      /* 辺で接しているマスは「かど接し」には数えない */
                if (NPL >= cap) { cap *= 2; PL = (Place *)realloc(PL, sizeof(Place) * cap); }
                PL[NPL].occ = occ; PL[NPL].edge = edge; PL[NPL].diag = diag;
                PL[NPL].fix = (short)i; PL[NPL].piece = (short)FIXP[i].free_id;
                PL[NPL].size = (short)FIXP[i].n;
                NPL++;
            }
        }
    }
    (void)PL_BY_PIECE_HEAD;
}

/* ───────────────────────── 読み切り ───────────────────────── */

typedef struct {
    u64 own[2];        /* それぞれが埋めたマス */
    unsigned rem[2];   /* まだ使っていないピース（ビット） */
    int score[2];      /* 置いたマス数 */
    int passed[2];     /* もう置けないと分かっているか */
    int first[2];      /* まだ1個も置いていないか */
    int token[2];      /* ローカルルール「つけたし」の残り回数 */
} Pos;

static int USE_TOKEN = 0;      /* ローカルルールを使うか */
static u64 NODES = 0;
static u64 NODE_CAP = 0;
static int CAPPED = 0;

/* 置けるかどうか */
static int legal(const Pos *p, int who, const Place *pl, int use_token)
{
    u64 all = p->own[0] | p->own[1];
    if (!(p->rem[who] >> pl->piece & 1)) return 0;
    if (pl->occ & all) return 0;
    if (p->first[who]) return (pl->occ & BIT(START[who])) != 0;
    if (use_token) {
        if (!p->token[who]) return 0;
        /* 辺でくっつけてよい。ただし自分のどこかと接してはいること */
        return ((pl->edge | pl->diag) & p->own[who]) != 0;
    }
    if (pl->edge & p->own[who]) return 0;
    return (pl->diag & p->own[who]) != 0;
}

/* 指し手の一覧を作る。戻り値は手の数。mv[i] は置きかた番号、tk[i] はトークンを使うか */
static int gen_moves(const Pos *p, int who, int *mv, char *tk, int cap)
{
    int i, m = 0;
    for (i = 0; i < NPL && m < cap; i++) {
        if (legal(p, who, &PL[i], 0)) { mv[m] = i; tk[m] = 0; m++; }
    }
    if (USE_TOKEN && p->token[who] && !p->first[who]) {
        for (i = 0; i < NPL && m < cap; i++) {
            if (legal(p, who, &PL[i], 1)) {
                /* ふつうに置ける手と重なるものは、トークンを使わない手として既に出ている */
                if (!(PL[i].edge & p->own[who])) continue;
                mv[m] = i; tk[m] = 1; m++;
            }
        }
    }
    return m;
}

/* 置換表 */
typedef struct { u64 key; short val; char depth; char flag; } TT;
static TT *TTAB = NULL;
static u64 TTMASK = 0;
static u64 ZOBR[2][64], ZREM[2][MAXFREE], ZTURN, ZTOK[2], ZPASS[2], ZFIRST[2];

static u64 rnd64(void)
{
    static u64 s = 0x9E3779B97F4A7C15ULL;
    s ^= s << 13; s ^= s >> 7; s ^= s << 17;
    return s;
}

static void init_zobrist(void)
{
    int i, j;
    for (i = 0; i < 2; i++) {
        for (j = 0; j < 64; j++) ZOBR[i][j] = rnd64();
        for (j = 0; j < MAXFREE; j++) ZREM[i][j] = rnd64();
        ZTOK[i] = rnd64(); ZPASS[i] = rnd64(); ZFIRST[i] = rnd64();
    }
    ZTURN = rnd64();
}

static u64 hash_pos(const Pos *p, int who)
{
    u64 h = 0;
    int i, j;
    for (i = 0; i < 2; i++) {
        u64 b = p->own[i];
        while (b) { j = __builtin_ctzll(b); b &= b - 1; h ^= ZOBR[i][j]; }
        for (j = 0; j < NFREE; j++) if (p->rem[i] >> j & 1) h ^= ZREM[i][j];
        if (p->token[i]) h ^= ZTOK[i];
        if (p->passed[i]) h ^= ZPASS[i];
        if (p->first[i]) h ^= ZFIRST[i];
    }
    if (who) h ^= ZTURN;
    return h;
}

/* 手番の人から見た「置いたマス数の差」を最大にする */
static int negamax(Pos *p, int who, int alpha, int beta)
{
    int mv[4096]; char tk[4096];
    int m, i, best, a0 = alpha;
    u64 key;
    TT *e;

    if (NODE_CAP && ++NODES > NODE_CAP) { CAPPED = 1; return 0; }
    else if (!NODE_CAP) NODES++;

    if (p->passed[0] && p->passed[1])
        return (who == 0) ? (p->score[0] - p->score[1]) : (p->score[1] - p->score[0]);

    key = hash_pos(p, who);
    e = &TTAB[key & TTMASK];
    if (e->key == key) {
        if (e->flag == 0) return e->val;
        if (e->flag == 1 && e->val > alpha) alpha = e->val;
        if (e->flag == 2 && e->val < beta) beta = e->val;
        if (alpha >= beta) return e->val;
    }

    m = gen_moves(p, who, mv, tk, 4096);
    if (m == 0) {
        int sv = p->passed[who];
        p->passed[who] = 1;
        best = -negamax(p, who ^ 1, -beta, -alpha);
        p->passed[who] = sv;
        if (!CAPPED) {
            e->key = key; e->val = (short)best; e->flag = 0; e->depth = 0;
        }
        return best;
    }

    /* 大きいピースから試す。そのほうが早く枝が切れる */
    for (i = 1; i < m; i++) {
        int k = mv[i]; char t = tk[i]; int j;
        for (j = i - 1; j >= 0 && PL[mv[j]].size < PL[k].size; j--) { mv[j + 1] = mv[j]; tk[j + 1] = tk[j]; }
        mv[j + 1] = k; tk[j + 1] = t;
    }

    best = -30000;
    for (i = 0; i < m; i++) {
        const Place *pl = &PL[mv[i]];
        int sf = p->first[who], st = p->token[who], v;
        p->own[who] |= pl->occ;
        p->rem[who] &= ~(1u << pl->piece);
        p->score[who] += pl->size;
        p->first[who] = 0;
        if (tk[i]) p->token[who] = 0;
        v = -negamax(p, who ^ 1, -beta, -alpha);
        p->own[who] &= ~pl->occ;
        p->rem[who] |= (1u << pl->piece);
        p->score[who] -= pl->size;
        p->first[who] = sf;
        p->token[who] = st;
        if (CAPPED) return 0;
        if (v > best) best = v;
        if (best > alpha) alpha = best;
        if (alpha >= beta) break;
    }

    if (!CAPPED) {
        e->key = key; e->depth = 0;
        e->val = (short)best;
        if (best <= a0) e->flag = 2;        /* 上限 */
        else if (best >= beta) e->flag = 1; /* 下限 */
        else e->flag = 0;
    }
    return best;
}

static void pos_init(Pos *p, int maxcell)
{
    int i, j;
    memset(p, 0, sizeof *p);
    for (i = 0; i < 2; i++) {
        p->rem[i] = 0;
        for (j = 0; j < NFREE; j++) if (FREE_SIZE[j] <= maxcell) p->rem[i] |= 1u << j;
        p->first[i] = 1;
        p->token[i] = USE_TOKEN ? 1 : 0;
    }
}

static void alloc_tt(void)
{
    const char *s = getenv("BLK_TT");
    int bits = s ? atoi(s) : 22;
    u64 sz;
    if (bits < 10) bits = 10;
    if (bits > 30) bits = 30;
    sz = 1ULL << bits;
    free(TTAB);
    TTAB = (TT *)calloc((size_t)sz, sizeof(TT));
    if (!TTAB) { fprintf(stderr, "置換表が確保できない\n"); exit(1); }
    TTMASK = sz - 1;
    fprintf(stderr, "置換表 2^%d\n", bits);
}

/* スタート地点の「角からの距離」。
   ゲーム本体 hub/public/play/blokus/index.html の startIndex() と同じ式にしてある。
   本来のデュオ（14×14）は角から5マス目。小さい盤では盤に合わせてせばめる。
   ここがずれると、記事の数字が「遊べるゲームの話」ではなくなる。 */
static int start_index(int n)
{
    if (n >= 13) return 4;
    if (n >= 10) return 3;
    if (n >= 4)  return 1;
    return 0;
}

static void setup_board(int n, int maxcell)
{
    int i;
    N = n; CELLS = n * n;
    if (n > 8) { fprintf(stderr, "読み切りは8辺まで\n"); exit(1); }
    BOARD = (CELLS == 64) ? ~0ULL : (BIT(CELLS) - 1);
    BLOCKED = 0;
    /* スタート地点。公式のデュオは 14×14 で角から5マス目。
       小さい盤では、同じ「角から5分の1くらい」の位置に置く。 */
    i = start_index(n);
    START[0] = i * n + i;
    START[1] = (n - 1 - i) * n + (n - 1 - i);
    free(PL); PL = NULL;
    build_places(maxcell);
}

static double now(void)
{
    struct timespec ts;
    clock_gettime(CLOCK_MONOTONIC, &ts);
    return ts.tv_sec + ts.tv_nsec * 1e-9;
}

static const char *verdict(int v)
{
    if (v > 0) return "先手の勝ち";
    if (v < 0) return "後手の勝ち";
    return "引き分け";
}

/* ───────────────────────── コマンド ───────────────────────── */

static void print_shape(const Fix *f)
{
    int r, c, k;
    for (r = 0; r < f->h; r++) {
        printf("    ");
        for (c = 0; c < f->w; c++) {
            int on = 0;
            for (k = 0; k < f->n; k++) if (f->r[k] == r && f->c[k] == c) { on = 1; break; }
            printf("%s", on ? "■" : "・");
        }
        printf("\n");
    }
}

static void cmd_pieces(int maxcell, int verbose)
{
    int s, i, totfix = 0, totfree = 0, totsq = 0;
    gen_pieces(maxcell);
    printf("ピースをマス数ごとに数える（裏返しと回転は同じものとみなす）\n");
    for (s = 1; s <= maxcell; s++) {
        int nf = 0, no = 0, ns = 0;
        for (i = 0; i < NFREE; i++) if (FREE_SIZE[i] == s) { nf++; no += FREE_NORI[i]; }
        for (i = 0; i < NFIX; i++) if (FIXP[i].n == s) ns++;
        printf("  %dマス  ピース %d種類  向き %d通り\n", s, nf, ns);
        totfree += nf; totfix += ns; totsq += nf * s;
        (void)no;
    }
    printf("合計  ピース %d種類  向き %d通り  マス %d個\n", totfree, totfix, totsq);
    if (!verbose) return;
    printf("\nピース一覧\n");
    for (i = 0; i < NFREE; i++) {
        int j, rep = -1;
        for (j = 0; j < NFIX; j++) if (FIXP[j].free_id == i) { rep = j; break; }
        printf("  %s  %dマス  向き%d通り\n", FREE_NAME[i], FREE_SIZE[i], FREE_NORI[i]);
        print_shape(&FIXP[rep]);
    }
}

static void cmd_place(int n, int maxcell)
{
    /* 盤に置ける場所の数を数える（置ける・置けないのルールは見ず、
       はみ出さないかどうかだけ）。14×14 でも数えられる。 */
    long long tot = 0;
    int s, i;
    gen_pieces(maxcell);
    printf("盤 %d×%d  ピースのはみ出さない置きかたを数える\n", n, n);
    for (s = 1; s <= maxcell; s++) {
        long long sub = 0;
        for (i = 0; i < NFIX; i++) {
            if (FIXP[i].n != s) continue;
            if (FIXP[i].h > n || FIXP[i].w > n) continue;
            sub += (long long)(n - FIXP[i].h + 1) * (n - FIXP[i].w + 1);
        }
        printf("  %dマスのピース  %lld通り\n", s, sub);
        tot += sub;
    }
    printf("合計 %lld通り\n", tot);
}

static void cmd_firstcount(int n, int maxcell)
{
    /* 最初の1個は、スタート地点を踏んでいなければならない。その置きかたの数。 */
    long long tot = 0;
    int s, i, dr, dc, k, sr, sc;
    gen_pieces(maxcell);
    sr = start_index(n);
    sc = sr;
    printf("盤 %d×%d  スタート地点 (%d,%d) を踏む最初の1個の置きかた\n", n, n, sr + 1, sc + 1);
    for (s = 1; s <= maxcell; s++) {
        long long sub = 0;
        for (i = 0; i < NFIX; i++) {
            if (FIXP[i].n != s) continue;
            for (dr = 0; dr + FIXP[i].h <= n; dr++)
                for (dc = 0; dc + FIXP[i].w <= n; dc++)
                    for (k = 0; k < FIXP[i].n; k++)
                        if (FIXP[i].r[k] + dr == sr && FIXP[i].c[k] + dc == sc) { sub++; break; }
        }
        printf("  %dマスのピース  %lld通り\n", s, sub);
        tot += sub;
    }
    printf("合計 %lld通り\n", tot);
}

static void show_board(const Pos *p)
{
    int r, c;
    for (r = 0; r < N; r++) {
        printf("  ");
        for (c = 0; c < N; c++) {
            u64 b = BIT(r * N + c);
            if (p->own[0] & b) printf("○");
            else if (p->own[1] & b) printf("●");
            else if (r * N + c == START[0] || r * N + c == START[1]) printf("＋");
            else printf("・");
        }
        printf("\n");
    }
}

static void cmd_solve(int n, int maxcell)
{
    Pos p;
    double t0;
    int v;
    gen_pieces(maxcell);
    setup_board(n, maxcell);
    alloc_tt();
    pos_init(&p, maxcell);
    printf("盤 %d×%d  %dマスまでのピース %d種類  置きかた %d通り%s\n",
           n, n, maxcell, NFREE, NPL, USE_TOKEN ? "  ローカルルール「つけたし」あり" : "");
    printf("スタート地点 (%d,%d) と (%d,%d)\n",
           START[0] / N + 1, START[0] % N + 1, START[1] / N + 1, START[1] % N + 1);
    show_board(&p);
    NODES = 0; CAPPED = 0;
    t0 = now();
    v = negamax(&p, 0, -30000, 30000);
    printf("結果 %s  マス数の差 %+d\n", verdict(v), v);
    printf("調べた局面 %llu  かかった時間 %.2f秒\n", NODES, now() - t0);
}

/* 最初の1手を全部ためす */
static void cmd_first(int n, int maxcell)
{
    Pos p;
    int i, best = -30000, win = 0, draw = 0, lose = 0;
    u64 total = 0;
    double t0 = now();
    gen_pieces(maxcell);
    setup_board(n, maxcell);
    alloc_tt();
    printf("盤 %d×%d  %dマスまでのピース  最初の1手を全部ためす%s\n",
           n, n, maxcell, USE_TOKEN ? "（つけたしあり）" : "");
    for (i = 0; i < NPL; i++) {
        int v;
        pos_init(&p, maxcell);
        if (!legal(&p, 0, &PL[i], 0)) continue;
        p.own[0] |= PL[i].occ;
        p.rem[0] &= ~(1u << PL[i].piece);
        p.score[0] += PL[i].size;
        p.first[0] = 0;
        NODES = 0; CAPPED = 0;
        v = -negamax(&p, 1, -30000, 30000);
        total += NODES;
        if (v > 0) win++; else if (v == 0) draw++; else lose++;
        if (v > best) best = v;
        printf("  %s %dマス  差 %+d  %s  局面 %llu\n",
               FREE_NAME[PL[i].piece], PL[i].size, v, verdict(v), NODES);
    }
    printf("勝てる手 %d / 引き分けの手 %d / 負ける手 %d  いちばん良い差 %+d\n",
           win, draw, lose, best);
    printf("のべ局面 %llu  かかった時間 %.2f秒\n", total, now() - t0);
}

/* 最初の1個に「どのピースを使うか」で、どこまで差がつくか */
static void cmd_firstpiece(int n, int maxcell)
{
    Pos p;
    int i, bestv[MAXFREE], cnt[MAXFREE], j;
    double t0 = now();
    u64 total = 0;
    gen_pieces(maxcell);
    setup_board(n, maxcell);
    alloc_tt();
    for (i = 0; i < NFREE; i++) { bestv[i] = -30000; cnt[i] = 0; }
    for (i = 0; i < NPL; i++) {
        int v;
        pos_init(&p, maxcell);
        if (!legal(&p, 0, &PL[i], 0)) continue;
        p.own[0] |= PL[i].occ;
        p.rem[0] &= ~(1u << PL[i].piece);
        p.score[0] += PL[i].size;
        p.first[0] = 0;
        NODES = 0; CAPPED = 0;
        v = -negamax(&p, 1, -30000, 30000);
        total += NODES;
        cnt[PL[i].piece]++;
        if (v > bestv[PL[i].piece]) bestv[PL[i].piece] = v;
    }
    printf("盤 %d×%d  %dマスまでのピース  最初に置くピースごとの、いちばん良い差\n",
           n, n, maxcell);
    for (j = 0; j < NFREE; j++) {
        if (!cnt[j]) continue;
        printf("  %s %dマス  置きかた %d通り  いちばん良い差 %+d\n",
               FREE_NAME[j], FREE_SIZE[j], cnt[j], bestv[j]);
    }
    printf("のべ局面 %llu  かかった時間 %.2f秒\n", total, now() - t0);
}

/* ローカルルール「つけたし」を入れると結果が変わるか */
static void cmd_tokencmp(int n, int maxcell)
{
    Pos p;
    int a, b;
    u64 na, nb;
    double t0;
    printf("盤 %d×%d  %dマスまでのピース\n", n, n, maxcell);

    gen_pieces(maxcell);
    USE_TOKEN = 0; setup_board(n, maxcell); alloc_tt();
    pos_init(&p, maxcell); NODES = 0; CAPPED = 0; t0 = now();
    a = negamax(&p, 0, -30000, 30000); na = NODES;
    printf("  つけたしなし   %s 差%+d  局面 %llu  %.2f秒\n", verdict(a), a, na, now() - t0);

    USE_TOKEN = 1; setup_board(n, maxcell); alloc_tt();
    pos_init(&p, maxcell); NODES = 0; CAPPED = 0; t0 = now();
    b = negamax(&p, 0, -30000, 30000); nb = NODES;
    printf("  つけたしあり   %s 差%+d  局面 %llu  %.2f秒\n", verdict(b), b, nb, now() - t0);
    printf("  差の変化 %+d\n", b - a);
    USE_TOKEN = 0;
}


/* スタート地点をそのまま出す。ゲーム画面との突き合わせに使う。 */
static void cmd_startpos(int n)
{
    int i = start_index(n);
    printf("%d %d %d\n", n, i * n + i, (n - 1 - i) * n + (n - 1 - i));
}


/* 最初の1個で、相手のスタート地点まで届いてしまうピースはどれか。
   届けば相手は最初の1個を置けなくなり、1マスも置けないまま終わる。 */
static void cmd_bothstart(int n)
{
    int i, k, dr, dc, s0, s1, hit[MAXFREE], cnt = 0;
    int si = start_index(n);
    gen_pieces(5);
    for (i = 0; i < NFREE; i++) hit[i] = 0;
    s0 = si * n + si;
    s1 = (n - 1 - si) * n + (n - 1 - si);
    printf("盤 %d×%d  スタート地点 (%d,%d) と (%d,%d)\n",
           n, n, si + 1, si + 1, n - si, n - si);
    for (i = 0; i < NFIX; i++)
        for (dr = 0; dr + FIXP[i].h <= n; dr++)
            for (dc = 0; dc + FIXP[i].w <= n; dc++) {
                int a = 0, b = 0;
                for (k = 0; k < FIXP[i].n; k++) {
                    int cell = (FIXP[i].r[k] + dr) * n + (FIXP[i].c[k] + dc);
                    if (cell == s0) a = 1;
                    if (cell == s1) b = 1;
                }
                if (a && b) hit[FIXP[i].free_id] = 1;
            }
    for (i = 0; i < NFREE; i++)
        if (hit[i]) { printf("  %s (%dマス) が両方のスタート地点を踏める\n", FREE_NAME[i], FREE_SIZE[i]); cnt++; }
    printf("両方を踏めるピース %d個 / %d個\n", cnt, NFREE);
}

/* ピースの枚数をしぼって、どこまで読み切れるか測る */
static void cmd_sweep(void)
{
    int n, mc;
    gen_pieces(MAXCELL);
    printf("盤の大きさとピースの大きさを変えて読み切る\n");
    for (n = 4; n <= 7; n++) {
        for (mc = 1; mc <= 5; mc++) {
            Pos p;
            double t0;
            int v;
            gen_pieces(mc);
            setup_board(n, mc);
            alloc_tt();
            pos_init(&p, mc);
            NODES = 0; CAPPED = 0;
            NODE_CAP = 3000000000ULL;
            t0 = now();
            v = negamax(&p, 0, -30000, 30000);
            NODE_CAP = 0;
            if (CAPPED)
                printf("  %d×%d  %dマスまで  打ち切り  %.2f秒\n", n, n, mc, now() - t0);
            else
                printf("  %d×%d  %dマスまで  %s 差%+d  局面 %llu  %.2f秒\n",
                       n, n, mc, verdict(v), v, NODES, now() - t0);
            fflush(stdout);
        }
    }
}

/* ───────────────────────── 真似っこ（180度回転）───────────────────────── */

/* 盤を180度まわしたときの、マスの対応 */
static u64 rot180(u64 m)
{
    u64 o = 0;
    while (m) {
        int i = __builtin_ctzll(m); m &= m - 1;
        o |= BIT((N - 1 - i / N) * N + (N - 1 - i % N));
    }
    return o;
}

/* 後手が「先手の手を180度まわして真似する」作戦をとれるか。
 *
 * スタート地点は180度回転で入れかわるように取ってある。だから先手が打つ
 * 直前の盤はいつも点対称で、先手の手をまわしたものは
 *   ・後手の石から見て、先手の手と同じ形で接している（＝ルール上は置ける）
 *   ・先手の手と重なっていなければ、まだ空いている
 * となる。つまり真似が破れるのは、先手が
 * 「自分自身を180度まわしたものと重なる手」を打ったときだけ。
 *
 * ここでは、その手が何通りあるかを数える。いちばん大事なのは
 * 「最初の1手」で、ここで破れるなら後手は真似を始めることすらできない。
 */
static void cmd_mirror(int n, int maxcell)
{
    Pos p;
    int i, overlap = 0, notclosed = 0, f_all = 0, f_break = 0;
    gen_pieces(maxcell);
    setup_board(n, maxcell);
    pos_init(&p, maxcell);
    printf("盤 %d×%d  %dマスまでのピース  置きかた %d通り\n", n, n, maxcell, NPL);
    printf("スタート地点 (%d,%d) と (%d,%d)  180度まわすと入れかわる: %s\n",
           START[0] / N + 1, START[0] % N + 1, START[1] / N + 1, START[1] % N + 1,
           rot180(BIT(START[0])) == BIT(START[1]) ? "はい" : "いいえ");
    for (i = 0; i < NPL; i++) {
        u64 m = rot180(PL[i].occ);
        int j, found = 0;
        if (PL[i].occ & m) overlap++;
        for (j = 0; j < NPL; j++) if (PL[j].occ == m) { found = 1; break; }
        if (!found) notclosed++;
        if (legal(&p, 0, &PL[i], 0)) { f_all++; if (PL[i].occ & m) f_break++; }
    }
    printf("まわした形が置きかたの一覧に無いもの %d通り（0ならルールは点対称）\n", notclosed);
    printf("自分を180度まわしたものと重なる置きかた %d / %d通り\n", overlap, NPL);
    printf("先手の最初の1手 %d通り、うち真似を破れる手 %d通り\n", f_all, f_break);
    if (f_break == 0)
        printf("→ 後手は最初から真似できる\n");
    else
        printf("→ 先手は1手目から真似をふりきれる\n");
}

/* 後手がひたすら真似をしたとき、先手は最後まで真似をふりきれないのか。
 *
 * 1手目だけ見ても足りない。先手は途中まで素直に打って、あとから
 * 「自分自身を180度まわしたものと重なる手」に飛び込めるかもしれない。
 * そこで、後手は必ず真似をする、という前提で先手の手だけを全部たどり、
 * 一度でもそういう手が打てるかを調べる。
 * 打てなければ、後手は真似だけで必ず引き分けにできる＝読み切りの答えも引き分け。
 */
static int MIR_BREAK_PLY = -1;
static u64 MIR_NODES = 0;
static u64 *MIR_SEEN = NULL;
static u64 MIR_MASK = 0;

static int mirror_dfs(Pos *p, int ply)
{
    int i, mv[4096]; char tk[4096];
    int m;
    u64 key;
    MIR_NODES++;
    key = p->own[0] * 0x9E3779B97F4A7C15ULL ^ ((u64)p->rem[0] << 7) ^ ((u64)p->first[0] << 3);
    key ^= key >> 29; key *= 0xBF58476D1CE4E5B9ULL; key ^= key >> 32;
    if (MIR_SEEN[key & MIR_MASK] == (key | 1)) return 0;
    MIR_SEEN[key & MIR_MASK] = key | 1;

    m = gen_moves(p, 0, mv, tk, 4096);
    for (i = 0; i < m; i++) {
        u64 occ = PL[mv[i]].occ;
        if (occ & rot180(occ)) {
            if (MIR_BREAK_PLY < 0 || ply < MIR_BREAK_PLY) MIR_BREAK_PLY = ply;
            return 1;
        }
    }
    for (i = 0; i < m; i++) {
        const Place *pl = &PL[mv[i]];
        u64 occ = pl->occ, mir = rot180(occ);
        int sf0 = p->first[0], sf1 = p->first[1], r;
        p->own[0] |= occ;  p->rem[0] &= ~(1u << pl->piece); p->score[0] += pl->size; p->first[0] = 0;
        p->own[1] |= mir;  p->rem[1] &= ~(1u << pl->piece); p->score[1] += pl->size; p->first[1] = 0;
        r = mirror_dfs(p, ply + 2);
        p->own[0] &= ~occ; p->rem[0] |= (1u << pl->piece);  p->score[0] -= pl->size; p->first[0] = sf0;
        p->own[1] &= ~mir; p->rem[1] |= (1u << pl->piece);  p->score[1] -= pl->size; p->first[1] = sf1;
        if (r) return 1;
    }
    return 0;
}

static void cmd_mirrorplay(int n, int maxcell)
{
    Pos p;
    int broke;
    double t0;
    gen_pieces(maxcell);
    setup_board(n, maxcell);
    pos_init(&p, maxcell);
    MIR_MASK = (1ULL << 24) - 1;
    free(MIR_SEEN);
    MIR_SEEN = (u64 *)calloc((size_t)MIR_MASK + 1, sizeof(u64));
    MIR_BREAK_PLY = -1; MIR_NODES = 0;
    t0 = now();
    broke = mirror_dfs(&p, 1);
    printf("盤 %d×%d  %dマスまでのピース  後手はひたすら真似をする\n", n, n, maxcell);
    printf("調べた局面 %llu  かかった時間 %.2f秒\n", MIR_NODES, now() - t0);
    if (broke)
        printf("先手は %d手目に真似をふりきれる → 真似だけでは引き分けを保証できない\n", MIR_BREAK_PLY);
    else
        printf("先手は最後まで真似をふりきれない → 後手は真似だけで必ず引き分けにできる\n");
}

/* 読み切った手順をたどる */
static void cmd_pv(int n, int maxcell)
{
    Pos p;
    int who = 0, ply = 0, v0;
    gen_pieces(maxcell);
    setup_board(n, maxcell);
    alloc_tt();
    pos_init(&p, maxcell);
    NODES = 0; CAPPED = 0;
    v0 = negamax(&p, 0, -30000, 30000);
    printf("盤 %d×%d  %dマスまでのピース%s\n", n, n, maxcell,
           USE_TOKEN ? "  つけたしあり" : "");
    printf("結果 %s  マス数の差 %+d\n", verdict(v0), v0);
    while (!(p.passed[0] && p.passed[1]) && ply < 100) {
        int mv[4096]; char tk[4096];
        int m = gen_moves(&p, who, mv, tk, 4096);
        int i, bi = -1, best = -30000;
        if (!m) { p.passed[who] = 1; printf("  %d手目 %s パス\n", ++ply, who ? "後手" : "先手"); who ^= 1; continue; }
        p.passed[who] = 0;
        for (i = 0; i < m; i++) {
            const Place *pl = &PL[mv[i]];
            int sf = p.first[who], st = p.token[who], v;
            p.own[who] |= pl->occ; p.rem[who] &= ~(1u << pl->piece);
            p.score[who] += pl->size; p.first[who] = 0;
            if (tk[i]) p.token[who] = 0;
            v = -negamax(&p, who ^ 1, -30000, 30000);
            p.own[who] &= ~pl->occ; p.rem[who] |= (1u << pl->piece);
            p.score[who] -= pl->size; p.first[who] = sf; p.token[who] = st;
            if (v > best) { best = v; bi = i; }
        }
        {
            const Place *pl = &PL[mv[bi]];
            int lo = __builtin_ctzll(pl->occ);
            p.own[who] |= pl->occ; p.rem[who] &= ~(1u << pl->piece);
            p.score[who] += pl->size; p.first[who] = 0;
            if (tk[bi]) p.token[who] = 0;
            printf("  %d手目 %s %s(%dマス) 左上(%d,%d)%s\n", ++ply, who ? "後手" : "先手",
                   FREE_NAME[pl->piece], pl->size, lo / N + 1, lo % N + 1,
                   tk[bi] ? " ＊つけたし" : "");
        }
        who ^= 1;
    }
    printf("先手 %dマス / 後手 %dマス  差 %+d\n", p.score[0], p.score[1], p.score[0] - p.score[1]);
    show_board(&p);
}

/* ゲーム画面との突き合わせ用。
 * 盤の様子をそのまま渡すと、その人が置ける手の数を答える。
 *   ./blokus legalcount n maxcell token who first rem0 rem1 "....0.1.."
 */
static void cmd_legalcount(int n, int maxcell, int tok, int who, int fst,
                           unsigned rem0, unsigned rem1, const char *board)
{
    Pos p;
    int mv[4096]; char tk[4096];
    int i, m;
    gen_pieces(maxcell);
    USE_TOKEN = tok ? 1 : 0;
    setup_board(n, maxcell);
    memset(&p, 0, sizeof p);
    p.rem[0] = rem0; p.rem[1] = rem1;
    p.first[0] = p.first[1] = 0;
    p.first[who] = fst;
    p.token[0] = p.token[1] = tok ? 1 : 0;
    for (i = 0; i < n * n && board[i]; i++) {
        if (board[i] == '0') { p.own[0] |= BIT(i); p.score[0]++; }
        else if (board[i] == '1') { p.own[1] |= BIT(i); p.score[1]++; }
    }
    m = gen_moves(&p, who, mv, tk, 4096);
    printf("%d\n", m);
}

/* ───────────────────────── 検算 ───────────────────────── */

static int CHK_OK = 0, CHK_NG = 0;
static void chk(const char *name, int cond, const char *detail)
{
    if (cond) { printf("[OK] %s\n", name); CHK_OK++; }
    else { printf("[NG] %s  %s\n", name, detail ? detail : ""); CHK_NG++; }
}

/* ルールどおりかを、ビットを使わない素朴なやりかたで確かめる */
static int slow_legal(const Pos *p, int who, const Place *pl)
{
    int r, c, k, touch = 0;
    int occ[64], mine[64], all[64];
    memset(occ, 0, sizeof occ); memset(mine, 0, sizeof mine); memset(all, 0, sizeof all);
    for (k = 0; k < CELLS; k++) {
        if (pl->occ >> k & 1) occ[k] = 1;
        if (p->own[who] >> k & 1) mine[k] = 1;
        if ((p->own[0] | p->own[1]) >> k & 1) all[k] = 1;
    }
    if (!(p->rem[who] >> pl->piece & 1)) return 0;
    for (k = 0; k < CELLS; k++) if (occ[k] && all[k]) return 0;
    if (p->first[who]) {
        for (k = 0; k < CELLS; k++) if (occ[k] && k == START[who]) return 1;
        return 0;
    }
    for (r = 0; r < N; r++) for (c = 0; c < N; c++) {
        if (!occ[r * N + c]) continue;
        if (r > 0        && mine[(r - 1) * N + c]) return 0;
        if (r < N - 1    && mine[(r + 1) * N + c]) return 0;
        if (c > 0        && mine[r * N + c - 1])   return 0;
        if (c < N - 1    && mine[r * N + c + 1])   return 0;
        if (r > 0     && c > 0     && mine[(r - 1) * N + c - 1]) touch = 1;
        if (r > 0     && c < N - 1 && mine[(r - 1) * N + c + 1]) touch = 1;
        if (r < N - 1 && c > 0     && mine[(r + 1) * N + c - 1]) touch = 1;
        if (r < N - 1 && c < N - 1 && mine[(r + 1) * N + c + 1]) touch = 1;
    }
    return touch;
}

/* 置換表も枝刈りも使わない、素朴な読み */
static int plain(Pos *p, int who)
{
    int mv[4096]; char tk[4096];
    int m, i, best;
    NODES++;
    if (p->passed[0] && p->passed[1])
        return (who == 0) ? (p->score[0] - p->score[1]) : (p->score[1] - p->score[0]);
    m = gen_moves(p, who, mv, tk, 4096);
    if (m == 0) {
        int sv = p->passed[who];
        p->passed[who] = 1;
        best = -plain(p, who ^ 1);
        p->passed[who] = sv;
        return best;
    }
    best = -30000;
    for (i = 0; i < m; i++) {
        const Place *pl = &PL[mv[i]];
        int sf = p->first[who], st = p->token[who], v;
        p->own[who] |= pl->occ; p->rem[who] &= ~(1u << pl->piece);
        p->score[who] += pl->size; p->first[who] = 0;
        if (tk[i]) p->token[who] = 0;
        v = -plain(p, who ^ 1);
        p->own[who] &= ~pl->occ; p->rem[who] |= (1u << pl->piece);
        p->score[who] -= pl->size; p->first[who] = sf; p->token[who] = st;
        if (v > best) best = v;
    }
    return best;
}

static void cmd_check(void)
{
    int i, s;
    char buf[256];
    printf("=== 検算 ===\n");

    /* [1] 裏返し・回転を同じとみなしたピースの数（よく知られた数と合うか） */
    {
        static const int KNOWN[6] = { 0, 1, 1, 2, 5, 12 };
        int cnt[6]; int ok = 1;
        gen_pieces(5);
        memset(cnt, 0, sizeof cnt);
        for (i = 0; i < NFREE; i++) cnt[FREE_SIZE[i]]++;
        for (s = 1; s <= 5; s++) if (cnt[s] != KNOWN[s]) ok = 0;
        snprintf(buf, sizeof buf, "%d %d %d %d %d", cnt[1], cnt[2], cnt[3], cnt[4], cnt[5]);
        chk("[1] ピースの種類 1,1,2,5,12（ポリオミノの既知の数）", ok && NFREE == 21, buf);
    }

    /* [2] 向きちがいを別々に数えた数 */
    {
        static const int KNOWN[6] = { 0, 1, 2, 6, 19, 63 };
        int cnt[6]; int ok = 1;
        memset(cnt, 0, sizeof cnt);
        for (i = 0; i < NFIX; i++) cnt[FIXP[i].n]++;
        for (s = 1; s <= 5; s++) if (cnt[s] != KNOWN[s]) ok = 0;
        snprintf(buf, sizeof buf, "%d %d %d %d %d  合計%d", cnt[1], cnt[2], cnt[3], cnt[4], cnt[5], NFIX);
        chk("[2] 向きの数 1,2,6,19,63（固定ポリオミノの既知の数）", ok && NFIX == 91, buf);
    }

    /* [3] マスの合計が89 */
    {
        int tot = 0;
        for (i = 0; i < NFREE; i++) tot += FREE_SIZE[i];
        snprintf(buf, sizeof buf, "%d", tot);
        chk("[3] 21ピースのマスの合計が89", tot == 89, buf);
    }

    /* [4] どのピースも、8通りの変換で自分の仲間に戻る */
    {
        int ok = 1;
        for (i = 0; i < NFIX && ok; i++) {
            int t;
            for (t = 0; t < 8; t++) {
                Fix g; int j;
                transform(&FIXP[i], t, &g);
                j = find_fix(&g);
                if (j < 0 || FIXP[j].free_id != FIXP[i].free_id) { ok = 0; break; }
            }
        }
        chk("[4] 回転・裏返ししても同じピースのままになる", ok, NULL);
    }

    /* [5] 向きの数は 1,2,4,8 のどれか */
    {
        int ok = 1;
        for (i = 0; i < NFREE; i++)
            if (FREE_NORI[i] != 1 && FREE_NORI[i] != 2 && FREE_NORI[i] != 4 && FREE_NORI[i] != 8) ok = 0;
        chk("[5] どのピースの向きの数も 1・2・4・8 のどれか", ok, NULL);
    }

    /* [6] 置きかたの数が、手で数えた式と合うか */
    {
        int n = 6, ok = 1;
        long long expect = 0;
        gen_pieces(4);
        setup_board(n, 4);
        for (i = 0; i < NFIX; i++) {
            if (FIXP[i].n > 4) continue;
            if (FIXP[i].h > n || FIXP[i].w > n) continue;
            expect += (long long)(n - FIXP[i].h + 1) * (n - FIXP[i].w + 1);
        }
        ok = (expect == NPL);
        snprintf(buf, sizeof buf, "式 %lld / 作った数 %d", expect, NPL);
        chk("[6] 6×6に4マスまでのピースを置く場所の数が式と一致", ok, buf);
    }

    /* [7] 置きかたの occ / edge / diag が食い違っていないか */
    {
        int ok = 1;
        for (i = 0; i < NPL; i++) {
            if (PL[i].occ & PL[i].edge) ok = 0;
            if (PL[i].occ & PL[i].diag) ok = 0;
            if (PL[i].edge & PL[i].diag) ok = 0;
            if (__builtin_popcountll(PL[i].occ) != PL[i].size) ok = 0;
        }
        chk("[7] 置きかたの「埋まるマス・辺のとなり・かどのとなり」が重なっていない", ok, NULL);
    }

    /* [8] ルール判定を、ビットを使わない素朴なやりかたと突き合わせる */
    {
        Pos p;
        int trial, diff = 0, tried = 0;
        unsigned seed = 12345;
        gen_pieces(4);
        setup_board(6, 4);
        for (trial = 0; trial < 4000; trial++) {
            int k, who;
            pos_init(&p, 4);
            /* ランダムに何手か進める */
            for (k = 0; k < 6; k++) {
                int mv[4096]; char tk[4096]; int m;
                who = k & 1;
                m = gen_moves(&p, who, mv, tk, 4096);
                if (!m) break;
                seed = seed * 1103515245u + 12345u;
                {
                    const Place *pl = &PL[mv[(seed >> 16) % m]];
                    p.own[who] |= pl->occ; p.rem[who] &= ~(1u << pl->piece);
                    p.score[who] += pl->size; p.first[who] = 0;
                }
            }
            for (who = 0; who < 2; who++)
                for (i = 0; i < NPL; i += 7) {
                    int a = legal(&p, who, &PL[i], 0), b = slow_legal(&p, who, &PL[i]);
                    tried++;
                    if (a != b) diff++;
                }
        }
        snprintf(buf, sizeof buf, "くらべた %d / ちがい %d", tried, diff);
        chk("[8] ルール判定が素朴なやりかたと一致", diff == 0, buf);
        printf("     （%s）\n", buf);
    }

    /* [9] 枝刈りありの答えが、素朴な読みと一致するか（4×4・3マスまで） */
    {
        Pos p; int a, b; u64 na, nb;
        gen_pieces(3); setup_board(4, 3); alloc_tt();
        pos_init(&p, 3); NODES = 0; CAPPED = 0;
        a = negamax(&p, 0, -30000, 30000); na = NODES;
        pos_init(&p, 3); NODES = 0;
        b = plain(&p, 0); nb = NODES;
        snprintf(buf, sizeof buf, "枝刈りあり %+d (%llu局面) / 素朴 %+d (%llu局面)", a, na, b, nb);
        chk("[9] 4×4・3マスまで 枝刈りありと素朴な読みが一致", a == b, buf);
        printf("     （%s）\n", buf);
    }

    /* [10] 同じく 5×5・3マスまで */
    {
        Pos p; int a, b; u64 na, nb;
        gen_pieces(3); setup_board(5, 3); alloc_tt();
        pos_init(&p, 3); NODES = 0; CAPPED = 0;
        a = negamax(&p, 0, -30000, 30000); na = NODES;
        pos_init(&p, 3); NODES = 0;
        b = plain(&p, 0); nb = NODES;
        snprintf(buf, sizeof buf, "枝刈りあり %+d (%llu局面) / 素朴 %+d (%llu局面)", a, na, b, nb);
        chk("[10] 5×5・3マスまで 枝刈りありと素朴な読みが一致", a == b, buf);
        printf("     （%s）\n", buf);
    }

    /* [11] 置換表の大きさを変えても答えが変わらない */
    {
        Pos p; int a, b;
        gen_pieces(4); setup_board(5, 4);
        setenv("BLK_TT", "14", 1); alloc_tt();
        pos_init(&p, 4); NODES = 0; CAPPED = 0; a = negamax(&p, 0, -30000, 30000);
        setenv("BLK_TT", "22", 1); alloc_tt();
        pos_init(&p, 4); NODES = 0; CAPPED = 0; b = negamax(&p, 0, -30000, 30000);
        snprintf(buf, sizeof buf, "小さい表 %+d / 大きい表 %+d", a, b);
        chk("[11] 置換表の大きさを変えても答えが同じ", a == b, buf);
    }

    /* [12] ローカルルール「つけたし」を入れても、置ける手は減らない */
    {
        Pos p;
        int trial, bad = 0;
        unsigned seed = 999;
        gen_pieces(4); setup_board(6, 4);
        for (trial = 0; trial < 2000; trial++) {
            int mv1[4096], mv2[4096]; char tk1[4096], tk2[4096];
            int m1, m2, k, who;
            USE_TOKEN = 0; pos_init(&p, 4);
            for (k = 0; k < 5; k++) {
                int mv[4096]; char tk[4096]; int m;
                who = k & 1;
                m = gen_moves(&p, who, mv, tk, 4096);
                if (!m) break;
                seed = seed * 1103515245u + 12345u;
                {
                    const Place *pl = &PL[mv[(seed >> 16) % m]];
                    p.own[who] |= pl->occ; p.rem[who] &= ~(1u << pl->piece);
                    p.score[who] += pl->size; p.first[who] = 0;
                }
            }
            for (who = 0; who < 2; who++) {
                USE_TOKEN = 0; p.token[0] = p.token[1] = 0;
                m1 = gen_moves(&p, who, mv1, tk1, 4096);
                USE_TOKEN = 1; p.token[0] = p.token[1] = 1;
                m2 = gen_moves(&p, who, mv2, tk2, 4096);
                if (m2 < m1) bad++;
            }
        }
        USE_TOKEN = 0;
        snprintf(buf, sizeof buf, "減ったのは %d回", bad);
        chk("[12] つけたしありのほうが置ける手が多い（減らない）", bad == 0, buf);
    }

    /* [13] つけたしありの答えは、なしの答えより先手に不利にならない…とは限らないので
            「どちらでも読み切れて、値が範囲に収まる」ことだけを確かめる */
    {
        Pos p; int a, b;
        gen_pieces(3);
        USE_TOKEN = 0; setup_board(5, 3); alloc_tt();
        pos_init(&p, 3); NODES = 0; CAPPED = 0; a = negamax(&p, 0, -30000, 30000);
        USE_TOKEN = 1; setup_board(5, 3); alloc_tt();
        pos_init(&p, 3); NODES = 0; CAPPED = 0; b = negamax(&p, 0, -30000, 30000);
        USE_TOKEN = 0;
        snprintf(buf, sizeof buf, "ふつう %+d / つけたしあり %+d", a, b);
        chk("[13] つけたしありでも読み切れて、差がマスの数を超えない",
            a >= -25 && a <= 25 && b >= -25 && b <= 25, buf);
        printf("     （%s）\n", buf);
    }

    /* [14] 最初の1個はスタート地点を踏まなければならない */
    {
        Pos p; int ok = 1;
        gen_pieces(5); setup_board(6, 5);
        pos_init(&p, 5);
        for (i = 0; i < NPL; i++) {
            int a = legal(&p, 0, &PL[i], 0);
            int b = (PL[i].occ & BIT(START[0])) != 0;
            if (a != b) { ok = 0; break; }
        }
        chk("[14] 最初の1個はスタート地点を踏むものだけ置ける", ok, NULL);
    }

    /* [15] 2個目からは、自分と辺でくっつく置きかたが必ず弾かれる */
    {
        Pos p; int ok = 1, checked = 0;
        gen_pieces(4); setup_board(6, 4);
        pos_init(&p, 4);
        /* 先手が1個置いた状態を作る */
        for (i = 0; i < NPL; i++) if (legal(&p, 0, &PL[i], 0) && PL[i].size == 4) break;
        p.own[0] |= PL[i].occ; p.rem[0] &= ~(1u << PL[i].piece);
        p.score[0] += PL[i].size; p.first[0] = 0;
        for (i = 0; i < NPL; i++) {
            if (!(PL[i].edge & p.own[0])) continue;
            checked++;
            if (legal(&p, 0, &PL[i], 0)) { ok = 0; break; }
        }
        snprintf(buf, sizeof buf, "辺でくっつく置きかた %d通りを確認", checked);
        chk("[15] 自分と辺でくっつく置きかたは置けない", ok && checked > 0, buf);
    }

    /* [16] 終わった局面では、どちらも置く手が無い */
    {
        Pos p; int trial, bad = 0; unsigned seed = 4242;
        gen_pieces(4); setup_board(5, 4);
        for (trial = 0; trial < 500; trial++) {
            int who = 0, guard = 0;
            pos_init(&p, 4);
            while (!(p.passed[0] && p.passed[1]) && guard++ < 200) {
                int mv[4096]; char tk[4096];
                int m = gen_moves(&p, who, mv, tk, 4096);
                if (!m) { p.passed[who] = 1; who ^= 1; continue; }
                p.passed[who] = 0;
                seed = seed * 1103515245u + 12345u;
                {
                    const Place *pl = &PL[mv[(seed >> 16) % m]];
                    p.own[who] |= pl->occ; p.rem[who] &= ~(1u << pl->piece);
                    p.score[who] += pl->size; p.first[who] = 0;
                }
                who ^= 1;
            }
            {
                int mv[4096]; char tk[4096];
                if (gen_moves(&p, 0, mv, tk, 4096) || gen_moves(&p, 1, mv, tk, 4096)) bad++;
            }
            if (p.score[0] + p.score[1] != __builtin_popcountll(p.own[0] | p.own[1])) bad++;
        }
        snprintf(buf, sizeof buf, "おかしかった局 %d", bad);
        chk("[16] 終わった局面ではどちらも置けず、点とマスの数が合う", bad == 0, buf);
    }

    /* [17] 通り名と形が合っているか。表を書き写すときのまちがいを拾う。 */
    {
        /* 各ピースの形を、正規化した座標でそのまま書く。
           ここが唯一の「手で書いた形」なので、ここだけ目で確かめればよい。 */
        struct { const char *nm; int n; signed char rc[10]; } W[] = {
            { "I",  5, { 0,0, 1,0, 2,0, 3,0, 4,0 } },
            { "L",  5, { 0,0, 0,1, 1,1, 2,1, 3,1 } },
            { "Y",  5, { 0,1, 1,0, 1,1, 2,1, 3,1 } },
            { "P",  5, { 0,0, 0,1, 1,0, 1,1, 2,1 } },
            { "U",  5, { 0,0, 0,1, 1,1, 2,0, 2,1 } },
            { "V",  5, { 0,0, 0,1, 0,2, 1,2, 2,2 } },
            { "T",  5, { 0,0, 0,1, 0,2, 1,1, 2,1 } },
            { "N",  5, { 0,0, 1,0, 1,1, 2,1, 3,1 } },
            { "F",  5, { 0,0, 0,1, 1,1, 1,2, 2,1 } },
            { "W",  5, { 0,0, 0,1, 1,1, 1,2, 2,2 } },
            { "Z",  5, { 0,0, 0,1, 1,1, 2,1, 2,2 } },
            { "X",  5, { 0,1, 1,0, 1,1, 1,2, 2,1 } },
            { "I4", 4, { 0,0, 1,0, 2,0, 3,0 } },
            { "L4", 4, { 0,0, 0,1, 1,1, 2,1 } },
            { "T4", 4, { 0,1, 1,0, 1,1, 2,1 } },
            { "O4", 4, { 0,0, 0,1, 1,0, 1,1 } },
            { "S4", 4, { 0,0, 1,0, 1,1, 2,1 } },
            { "I3", 3, { 0,0, 1,0, 2,0 } },
            { "L3", 3, { 0,0, 0,1, 1,1 } },
            { "2",  2, { 0,0, 1,0 } },
            { "1",  1, { 0,0 } },
        };
        int bad = 0, k;
        gen_pieces(5);
        for (k = 0; k < (int)(sizeof W / sizeof W[0]); k++) {
            int fi = -1, hit = 0, t;
            Fix want;
            for (i = 0; i < NFREE; i++) if (!strcmp(FREE_NAME[i], W[k].nm)) { fi = i; break; }
            if (fi < 0) { bad++; continue; }
            want.n = W[k].n;
            for (i = 0; i < W[k].n; i++) { want.r[i] = W[k].rc[i * 2]; want.c[i] = W[k].rc[i * 2 + 1]; }
            normalize(want.r, want.c, want.n, &want.h, &want.w);
            /* 回転・裏返しのどれかで一致すればよい */
            for (i = 0; i < NFIX; i++) {
                if (FIXP[i].free_id != fi) continue;
                for (t = 0; t < 8; t++) {
                    Fix g; transform(&FIXP[i], t, &g);
                    if (shape_cmp(&g, &want) == 0) { hit = 1; break; }
                }
                if (hit) break;
            }
            if (!hit) { printf("     %s が合わない\n", W[k].nm); bad++; }
        }
        snprintf(buf, sizeof buf, "合わなかった名前 %d個 / 21個", bad);
        chk("[17] ピースの通り名（I・L・Y…）と形が一致", bad == 0, buf);
    }

    printf("\n");
    if (CHK_NG == 0) printf("全項目通った（%d項目）\n", CHK_OK);
    else printf("通らなかった項目が %d 個ある（全 %d 項目）\n", CHK_NG, CHK_OK + CHK_NG);
}

/* ───────────────────────── main ───────────────────────── */

int main(int argc, char **argv)
{
    const char *cmd = argc > 1 ? argv[1] : "help";
    init_zobrist();

    if (!strcmp(cmd, "pieces")) {
        cmd_pieces(argc > 2 ? atoi(argv[2]) : 5, argc > 3);
    } else if (!strcmp(cmd, "place")) {
        cmd_place(argc > 2 ? atoi(argv[2]) : 14, argc > 3 ? atoi(argv[3]) : 5);
    } else if (!strcmp(cmd, "firstcount")) {
        cmd_firstcount(argc > 2 ? atoi(argv[2]) : 14, argc > 3 ? atoi(argv[3]) : 5);
    } else if (!strcmp(cmd, "solve")) {
        USE_TOKEN = argc > 4 ? atoi(argv[4]) : 0;
        cmd_solve(argc > 2 ? atoi(argv[2]) : 5, argc > 3 ? atoi(argv[3]) : 5);
    } else if (!strcmp(cmd, "first")) {
        USE_TOKEN = argc > 4 ? atoi(argv[4]) : 0;
        cmd_first(argc > 2 ? atoi(argv[2]) : 5, argc > 3 ? atoi(argv[3]) : 3);
    } else if (!strcmp(cmd, "bothstart")) {
        cmd_bothstart(argc > 2 ? atoi(argv[2]) : 5);
    } else if (!strcmp(cmd, "startpos")) {
        cmd_startpos(argc > 2 ? atoi(argv[2]) : 14);
    } else if (!strcmp(cmd, "firstpiece")) {
        USE_TOKEN = argc > 4 ? atoi(argv[4]) : 0;
        cmd_firstpiece(argc > 2 ? atoi(argv[2]) : 5, argc > 3 ? atoi(argv[3]) : 5);
    } else if (!strcmp(cmd, "tokencmp")) {
        cmd_tokencmp(argc > 2 ? atoi(argv[2]) : 5, argc > 3 ? atoi(argv[3]) : 5);
    } else if (!strcmp(cmd, "legalcount")) {
        if (argc < 10) { fprintf(stderr, "引数が足りない\n"); return 2; }
        cmd_legalcount(atoi(argv[2]), atoi(argv[3]), atoi(argv[4]), atoi(argv[5]),
                       atoi(argv[6]), (unsigned)strtoul(argv[7], NULL, 10),
                       (unsigned)strtoul(argv[8], NULL, 10), argv[9]);
    } else if (!strcmp(cmd, "mirrorplay")) {
        cmd_mirrorplay(argc > 2 ? atoi(argv[2]) : 6, argc > 3 ? atoi(argv[3]) : 4);
    } else if (!strcmp(cmd, "mirror")) {
        cmd_mirror(argc > 2 ? atoi(argv[2]) : 5, argc > 3 ? atoi(argv[3]) : 5);
    } else if (!strcmp(cmd, "pv")) {
        USE_TOKEN = argc > 4 ? atoi(argv[4]) : 0;
        cmd_pv(argc > 2 ? atoi(argv[2]) : 5, argc > 3 ? atoi(argv[3]) : 5);
    } else if (!strcmp(cmd, "sweep")) {
        cmd_sweep();
    } else if (!strcmp(cmd, "check")) {
        cmd_check();
        return CHK_NG ? 1 : 0;
    } else {
        printf("使いかた:\n");
        printf("  ./blokus pieces [maxcell] [v]     ピースを作って数える\n");
        printf("  ./blokus place n [maxcell]        盤に置ける場所の数\n");
        printf("  ./blokus firstcount n [maxcell]   最初の1個の置きかたの数\n");
        printf("  ./blokus solve n [maxcell] [tok]  読み切る\n");
        printf("  ./blokus first n [maxcell] [tok]  最初の1手を全部ためす\n");
        printf("  ./blokus mirror n [maxcell]       後手の「真似っこ」が通じるか調べる\n");
        printf("  ./blokus pv n [maxcell] [tok]     読み切った手順をたどる\n");
        printf("  ./blokus sweep                    どこまで読み切れるか測る\n");
        printf("  ./blokus startpos n               スタート地点（ゲームとの照合用）\n");
        printf("  ./blokus bothstart n              両方のスタート地点を踏めるピース\n");
        printf("  ./blokus firstpiece n [mc] [tok] 最初のピースごとの最善\n");
        printf("  ./blokus tokencmp n [maxcell]     つけたしの有無をくらべる\n");
        printf("  ./blokus mirror n [maxcell]       真似っこが1手目で破れるか\n");
        printf("  ./blokus mirrorplay n [maxcell]   真似っこが最後まで通るか\n");
        printf("  ./blokus pv n [maxcell] [tok]     読み切った手順をたどる\n");
        printf("  ./blokus check                    検算\n");
        printf("環境変数 BLK_TT で置換表の大きさ（2の何乗か）\n");
    }
    return 0;
}
