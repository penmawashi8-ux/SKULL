/*
 * ヘックス（Hex）を読み切る。
 *
 * 盤は n×n のひし形。マス (r,c) は 0 <= r,c < n。番号は i = r*n + c。
 * となりは 6 方向：(r,c-1) (r,c+1) (r-1,c) (r-1,c+1) (r+1,c-1) (r+1,c)。
 *
 *   先手（赤）は 上の辺 (r=0) と 下の辺 (r=n-1) をつなげば勝ち。
 *   後手（青）は 左の辺 (c=0) と 右の辺 (c=n-1) をつなげば勝ち。
 *
 * ヘックスには引き分けが無い。盤が埋まれば必ずどちらか一方だけが
 * つながっている（この性質そのものを検算[4][5]で確かめている）。
 *
 * ローカルルール「かべ」：マス1つが壁になり、どちらも使えない。
 *
 * 盤は 64 ビットに入れるので n <= 8。
 *
 * 使いかた:
 *   ./hex check                 検算（全項目）
 *   ./hex board n [wall]        盤を数える
 *   ./hex solve n [wall]        空の盤を読み切る（勝ち負けだけ）
 *   ./hex deep  n [wall]        読み切る（何手で決まるかまで）
 *   ./hex first n [wall]        最初の1手を全部ためす
 *   ./hex walls n               かべの位置を総当たり
 *   ./hex swap  n               スワップ（パイルール）ありで読み切る
 *   ./hex pv    n [wall]        勝ち筋を1つたどる（最短とはかぎらない）
 *   ./hex short n [wall]        いちばん短い決着をたどる（小さい盤だけ）
 *   ./hex best  n [moves]       その局面の最善手
 *   ./hex tune  n [wall]        枝刈りを1つずつ外して効き目を測る
 *   ./hex cmp   n [wall]        枝刈りなしの素朴な読みと突き合わせ
 *   ./hex replay n wall moves   手順を並べて盤を出す（crosscheck 用）
 *
 * 環境変数 HEX_TT で置換表の大きさ（2 の何乗か）。既定 24。
 */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#include <stdarg.h>
#include <time.h>
#include <setjmp.h>

typedef uint64_t u64;

/* ---------------- 盤の形 ---------------- */

static int N;            /* 一辺のマス数 */
static int CELLS;        /* N*N */
static u64 BOARD;        /* 置けるマス全部（かべを含む） */
static u64 COL0, COLN;   /* 左端の列・右端の列 */
static u64 ROW0, ROWN;   /* 上の辺・下の辺 */
static u64 WALL;         /* かべ（どちらも使えない） */
static int WALLCELL;     /* かべのマス番号。-1 なら無し */
static u64 NBR[64];      /* マスごとのとなり */

static void setup(int n, int wall)
{
    N = n;
    CELLS = n * n;
    BOARD = (CELLS == 64) ? ~0ULL : ((1ULL << CELLS) - 1);
    COL0 = COLN = ROW0 = ROWN = 0;
    for (int r = 0; r < n; r++) {
        COL0 |= 1ULL << (r * n);
        COLN |= 1ULL << (r * n + n - 1);
    }
    for (int c = 0; c < n; c++) {
        ROW0 |= 1ULL << c;
        ROWN |= 1ULL << ((n - 1) * n + c);
    }
    WALLCELL = wall;
    WALL = (wall >= 0) ? (1ULL << wall) : 0;

    static const int dr[6] = { 0, 0, -1, -1, 1, 1 };
    static const int dc[6] = { -1, 1, 0, 1, -1, 0 };
    for (int i = 0; i < 64; i++) NBR[i] = 0;
    for (int r = 0; r < n; r++)
        for (int c = 0; c < n; c++) {
            u64 m = 0;
            for (int d = 0; d < 6; d++) {
                int rr = r + dr[d], cc = c + dc[d];
                if (rr < 0 || rr >= n || cc < 0 || cc >= n) continue;
                m |= 1ULL << (rr * n + cc);
            }
            NBR[r * n + c] = m;
        }
}

/* 180度回して同じ盤になる：(r,c) -> (n-1-r, n-1-c)。
 * 先手の上下・後手の左右がどちらもそのまま入れ替わるので、
 * この回転で勝ち負けは変わらない。 */
static int ROT[64];
static void setup_rot(void)
{
    for (int r = 0; r < N; r++)
        for (int c = 0; c < N; c++)
            ROT[r * N + c] = (N - 1 - r) * N + (N - 1 - c);
}
static u64 rot_mask(u64 m)
{
    u64 o = 0;
    while (m) {
        int i = __builtin_ctzll(m);
        m &= m - 1;
        o |= 1ULL << ROT[i];
    }
    return o;
}

/* ---------------- 連結（union-find・取り消しつき） ---------------- */

/* 0..CELLS-1 がマス、CELLS+0..3 が 上・下・左・右 の仮想ノード */
#define VTOP (CELLS + 0)
#define VBOT (CELLS + 1)
#define VLEF (CELLS + 2)
#define VRIG (CELLS + 3)

static int uf_par[68], uf_sz[68];
/* 取り消し用。1手で最大6回つなぐので、64マスなら 64*7 で足りる。
 * ここを小さくすると書きつぶして暴走する（実際に一度やった）。 */
static int uf_log[512], uf_top;   /* 親を書き換えた子の根を積む */

static void uf_init(void)
{
    for (int i = 0; i < CELLS + 4; i++) { uf_par[i] = i; uf_sz[i] = 1; }
    uf_top = 0;
}
static int uf_find(int x) { while (uf_par[x] != x) x = uf_par[x]; return x; }
static void uf_union(int a, int b)
{
    a = uf_find(a); b = uf_find(b);
    if (a == b) return;
    if (uf_top >= (int)(sizeof uf_log / sizeof *uf_log)) {
        fprintf(stderr, "uf_log があふれた\n"); exit(1);
    }
    if (uf_sz[a] < uf_sz[b]) { int t = a; a = b; b = t; }
    uf_par[b] = a; uf_sz[a] += uf_sz[b];
    uf_log[uf_top++] = b;
}
static void uf_rollback(int mark)
{
    while (uf_top > mark) {
        int b = uf_log[--uf_top];
        int a = uf_par[b];
        uf_sz[a] -= uf_sz[b];
        uf_par[b] = b;
    }
}

/* ---------------- 局面 ---------------- */

typedef struct {
    u64 s[2];   /* 先手・後手の石 */
    u64 r[2];   /* 同じ盤を180度回したもの。置換表の鍵を毎回作り直さずに済む */
    int moves;  /* 置いた石の数 */
} Pos;

static void pos_init(Pos *p) { p->s[0] = p->s[1] = p->r[0] = p->r[1] = 0; p->moves = 0; }

static u64 empties(const Pos *p) { return BOARD & ~(p->s[0] | p->s[1] | WALL); }

/* 素朴な勝ち判定（ビットを塗りつぶす）。検算と、union-find を使わない
 * ところで使う。 */
static int connected(u64 stones, u64 from, u64 to)
{
    u64 seen = stones & from;
    if (!seen) return 0;
    for (;;) {
        u64 l = (seen & ~COL0) >> 1;
        u64 r = (seen & ~COLN) << 1;
        u64 nx = (l | r | (seen >> N) | (seen << N) | (r >> N) | (l << N)) & stones;
        nx |= seen;
        if (nx == seen) break;
        seen = nx;
    }
    return (seen & to) != 0;
}
static int won_plain(const Pos *p, int who)
{
    return who == 0 ? connected(p->s[0], ROW0, ROWN)
                    : connected(p->s[1], COL0, COLN);
}

/* ---------------- 仮想連結（ブリッジの鎖） ----------------
 *
 * 「ブリッジ」は、自分の石のかたまり2つが、空きマス2つを共有している形。
 * 相手がその空きの片方に入っても、もう片方に打てば必ずつながる。だから
 * この2マスは「もう自分のもの」として扱ってよい。
 *
 * ブリッジを、使う空きマスが重ならないように数珠つなぎにして、自分の
 * 辺から辺まで届いていれば、相手が何をしてもつながる＝もう勝ちである。
 * 相手は1手に1か所しか割り込めず、こちらはそのつど同じブリッジの
 * 相方に打って受けられるので、同時に全部のブリッジを保てる。
 *
 * ここで見つかるのは「確実に勝ち」の形だけ（見落としはあっても、
 * 勝っていないのに勝ちと言うことはない）。見落としたぶんは、ふつうに
 * 読み進めれば出てくる。検算[15]で、この判定が出たら本当に勝ちである
 * ことを総当たりで確かめている。 */

#define VCMAX 36
static int vc_cnt;
static u64 vc_nb[VCMAX];     /* ノードごとの「となりの空きマス」 */
static int vc_src, vc_dst;
static u64 vc_same[VCMAX];   /* 直につながっている相手（carrier なし） */

static long vc_steps;
static int vc_dfs(int at, u64 used, u64 seen)
{
    if (at == vc_dst) return 1;
    if (++vc_steps > 4000) return 0;   /* 深追いしない。見落とすだけ */
    /* 直結のノードへ */
    u64 d = vc_same[at] & ~seen;
    while (d) {
        int j = __builtin_ctzll(d); d &= d - 1;
        if (vc_dfs(j, used, seen | (1ULL << j))) return 1;
    }
    for (int j = 0; j < vc_cnt; j++) {
        if ((seen >> j) & 1) continue;
        u64 common = vc_nb[at] & vc_nb[j] & ~used;
        if (__builtin_popcountll(common) < 2) continue;
        /* 2マスだけ押さえる。どの2マスでもよいので、小さいほうから取る */
        u64 take = common & (-(int64_t)common);
        u64 rest = common & ~take;
        take |= rest & (-(int64_t)rest);
        if (vc_dfs(j, used | take, seen | (1ULL << j))) return 1;
    }
    return 0;
}

/* who がもう勝っている（仮想連結が端から端まで届いている）なら 1 */
static int vc_win(const Pos *p, int who)
{
    u64 mine = p->s[who];
    u64 emp = empties(p);
    u64 src = (who == 0) ? ROW0 : COL0;
    u64 dst = (who == 0) ? ROWN : COLN;

    /* 自分の石をかたまりに分ける */
    vc_cnt = 0;
    u64 rem = mine;
    u64 gmask[VCMAX];
    while (rem && vc_cnt < VCMAX - 2) {
        int st = __builtin_ctzll(rem);
        u64 grp = 1ULL << st, frontier = grp;
        while (frontier) {
            u64 nx = 0;
            u64 f = frontier;
            while (f) { int i = __builtin_ctzll(f); f &= f - 1; nx |= NBR[i]; }
            nx &= mine & ~grp;
            grp |= nx; frontier = nx;
        }
        gmask[vc_cnt] = grp;
        rem &= ~grp;
        vc_cnt++;
    }
    if (rem) return 0;   /* かたまりが多すぎる。あきらめて 0（見落とすだけ） */

    int ngrp = vc_cnt;
    vc_src = ngrp; vc_dst = ngrp + 1;
    vc_cnt = ngrp + 2;

    for (int g = 0; g < ngrp; g++) {
        u64 nb = 0, m = gmask[g];
        while (m) { int i = __builtin_ctzll(m); m &= m - 1; nb |= NBR[i]; }
        vc_nb[g] = nb & emp;
        vc_same[g] = 0;
    }
    vc_nb[vc_src] = src & emp;
    vc_nb[vc_dst] = dst & emp;
    vc_same[vc_src] = vc_same[vc_dst] = 0;

    /* 石が辺にふれていれば、その辺と直結 */
    for (int g = 0; g < ngrp; g++) {
        if (gmask[g] & src) { vc_same[g] |= 1ULL << vc_src; vc_same[vc_src] |= 1ULL << g; }
        if (gmask[g] & dst) { vc_same[g] |= 1ULL << vc_dst; vc_same[vc_dst] |= 1ULL << g; }
    }
    vc_steps = 0;
    return vc_dfs(vc_src, 0, 1ULL << vc_src);
}

/* ---------------- 置換表 ---------------- */

static int TTBITS = 24;
static u64 TTMASK;
static u64 *tt_a, *tt_b;      /* 盤そのもの（正規化ずみ） */
static int8_t *tt_v;          /* 0 = 空, 1 = 負け, 2 = 引き分け, 3 = 勝ち */
static int8_t *tt_m;          /* よかった手 */

static void tt_alloc(void)
{
    const char *e = getenv("HEX_TT");
    if (e) { int v = atoi(e); if (v >= 10 && v <= 30) TTBITS = v; }
    size_t n = (size_t)1 << TTBITS;
    TTMASK = n - 1;
    tt_a = calloc(n, sizeof(u64));
    tt_b = calloc(n, sizeof(u64));
    tt_v = calloc(n, 1);
    tt_m = calloc(n, 1);
    if (!tt_a || !tt_b || !tt_v || !tt_m) { fprintf(stderr, "置換表が確保できない\n"); exit(1); }
    printf("置換表 2^%d\n", TTBITS);
}
static void tt_clear(void)
{
    size_t n = (size_t)1 << TTBITS;
    memset(tt_a, 0, n * sizeof(u64));
    memset(tt_b, 0, n * sizeof(u64));
    memset(tt_v, 0, n);
    memset(tt_m, 0, n);
}
static u64 mix(u64 x)
{
    x ^= x >> 33; x *= 0xff51afd7ed558ccdULL;
    x ^= x >> 33; x *= 0xc4ceb9fe1a85ec53ULL;
    x ^= x >> 33;
    return x;
}

/* 盤を 180 度回した形とくらべて、小さいほうを代表にする。
 * 回した盤は Pos が持ち歩いているので、ここはビットを数え直さない。 */
static void canon(const Pos *p, u64 *ca, u64 *cb)
{
    if (p->r[0] < p->s[0] || (p->r[0] == p->s[0] && p->r[1] < p->s[1])) { *ca = p->r[0]; *cb = p->r[1]; }
    else { *ca = p->s[0]; *cb = p->s[1]; }
}

/* ---------------- 読み（勝ち負けだけ） ---------------- */
static long long NODES;
static int USE_TT = 1;
static int USE_VC = 1;    /* 仮想連結の打ち切り */
static long long NODE_CAP = 0;   /* 0 なら上限なし。超えたら打ち切る（tune 用） */
static jmp_buf CAP_JMP;
static int USE_DYN = 1;   /* 手の並べ替え */
static int ORDER[64];
static int ORDER_RANK[64];

/* ---------------- 手の並べ替え（つなぐのに要る石の数） ----------------
 *
 * 「あと何個置けばつながるか」を、空きマス=1・自分の石=0・相手の石=通れない、
 * として幅優先で測る。両方の辺からの距離を足すと、そのマスが
 * 「最短の道すじに乗っているか」が分かる。自分にとっても相手にとっても
 * 要のマスから先に読むと、枝刈りがよく効く。
 * 並べ替えは答えを変えない（どのマスも読み落とさない）。 */


static void dists(u64 mine, u64 blocked, u64 seed, int *out)
{
    /* 0-1 幅優先。自分の石を通るのは 0 歩、空きマスは 1 歩 */
    for (int i = 0; i < CELLS; i++) out[i] = 99;
    int q[256], qh = 0, qt = 0;
    u64 start = seed & ~blocked;
    u64 m = start;
    while (m) {
        int i = __builtin_ctzll(m); m &= m - 1;
        out[i] = ((mine >> i) & 1) ? 0 : 1;
        q[qt++] = i;
    }
    /* 歩数が小さい順に処理する。値域が狭いので単純な繰り返しで足りる */
    for (int pass = 0; pass < 2 * CELLS && qh < qt; pass++) {
        int changed = 0;
        for (int k = 0; k < qt; k++) {
            int i = q[k];
            u64 nb = NBR[i] & ~blocked;
            while (nb) {
                int j = __builtin_ctzll(nb); nb &= nb - 1;
                int w = ((mine >> j) & 1) ? 0 : 1;
                if (out[i] + w < out[j]) {
                    if (out[j] == 99) q[qt++] = j;
                    out[j] = out[i] + w;
                    changed = 1;
                }
            }
        }
        qh = qt;
        if (!changed) break;
    }
}

static int DYN[64], DYNN;

static void order_dyn(const Pos *p, int me)
{
    u64 emp = empties(p);
    u64 mine = p->s[me], theirs = p->s[1 - me];
    u64 bl_me = theirs | WALL, bl_op = mine | WALL;
    u64 srcA = (me == 0) ? ROW0 : COL0, dstA = (me == 0) ? ROWN : COLN;
    u64 srcB = (me == 0) ? COL0 : ROW0, dstB = (me == 0) ? COLN : ROWN;

    static int a1[64], a2[64], b1[64], b2[64];
    dists(mine, bl_me, srcA, a1);
    dists(mine, bl_me, dstA, a2);
    dists(theirs, bl_op, srcB, b1);
    dists(theirs, bl_op, dstB, b2);

    int sc[64];
    DYNN = 0;
    for (int i = 0; i < CELLS; i++) {
        if (!((emp >> i) & 1)) continue;
        int mi = (a1[i] >= 99 || a2[i] >= 99) ? 60 : a1[i] + a2[i];
        int op = (b1[i] >= 99 || b2[i] >= 99) ? 60 : b1[i] + b2[i];
        /* 重みは 4辺・5辺の盤で何通りか試して決めた（3:1:2）。
         * 並べ替えなので、変えても答えは変わらない。速さだけが変わる。 */
        sc[DYNN] = (mi * 3 + op * 1) * 16 + ORDER_RANK[i] * 2;
        DYN[DYNN] = i;
        DYNN++;
    }
    for (int i = 1; i < DYNN; i++) {
        int k = DYN[i], v = sc[i], j = i - 1;
        while (j >= 0 && sc[j] > v) { sc[j + 1] = sc[j]; DYN[j + 1] = DYN[j]; j--; }
        sc[j + 1] = v; DYN[j + 1] = k;
    }
}



/* まん中に近い順。ヘックスはまん中と短い対角線が強いので、
 * そこから読むと枝刈りがよく効く。 */
static void setup_order(void)
{
    double best[64];
    for (int i = 0; i < CELLS; i++) {
        int r = i / N, c = i % N;
        double dr = r - (N - 1) / 2.0, dc = c - (N - 1) / 2.0;
        /* 短い対角線（r+c = n-1）に近いほど小さく */
        double diag = (r + c) - (N - 1);
        best[i] = dr * dr + dc * dc + 0.75 * diag * diag;
        ORDER[i] = i;
    }
    for (int i = 1; i < CELLS; i++) {
        int k = ORDER[i]; double v = best[k]; int j = i - 1;
        while (j >= 0 && best[ORDER[j]] > v) { ORDER[j + 1] = ORDER[j]; j--; }
        ORDER[j + 1] = k;
    }
    for (int i = 0; i < CELLS; i++) ORDER_RANK[ORDER[i]] = i;
}

/* いま置いた who が勝ったか（union-find 版） */
static int uf_won(int who)
{
    return who == 0 ? (uf_find(VTOP) == uf_find(VBOT))
                    : (uf_find(VLEF) == uf_find(VRIG));
}

/* マス i に who を置く。union-find も更新する。戻り値は取り消し用のしるし */
static int place(Pos *p, int i, int who)
{
    int mark = uf_top;
    p->s[who] |= 1ULL << i;
    p->r[who] |= 1ULL << ROT[i];
    p->moves++;
    u64 nb = NBR[i] & p->s[who];
    while (nb) { int j = __builtin_ctzll(nb); nb &= nb - 1; uf_union(i, j); }
    int r = i / N, c = i % N;
    if (who == 0) {
        if (r == 0) uf_union(i, VTOP);
        if (r == N - 1) uf_union(i, VBOT);
    } else {
        if (c == 0) uf_union(i, VLEF);
        if (c == N - 1) uf_union(i, VRIG);
    }
    return mark;
}
static void unplace(Pos *p, int i, int who, int mark)
{
    uf_rollback(mark);
    p->s[who] &= ~(1ULL << i);
    p->r[who] &= ~(1ULL << ROT[i]);
    p->moves--;
}

/* 手番（p->moves が偶数なら先手） */
static int side(const Pos *p) { return p->moves & 1; }

/* 手番が勝てるなら 1、負けるなら 0 */
static int PROGRESS = 0;
static double T0;

/* 手番から見た値。+1 勝ち / 0 引き分け / -1 負け。
 * かべが無ければ引き分けは起こらない（ヘックスの定理）ので、
 * そのときは実質 2 値の読みと同じ動きになる。 */
static int solve_tri(Pos *p)
{
    NODES++;
    if (PROGRESS && (NODES & 0xFFFFFF) == 0) {
        struct timespec ts; clock_gettime(CLOCK_MONOTONIC, &ts);
        fprintf(stderr, "  %lld局面 %.0f秒 (%.2fM/s) 石%d\n", NODES,
                ts.tv_sec + ts.tv_nsec*1e-9 - T0, NODES / 1e6 / (ts.tv_sec + ts.tv_nsec*1e-9 - T0), p->moves);
    }
    u64 emp = empties(p);
    int me = side(p);
    if (!emp) return 0;            /* 置くところが無い。誰もつながっていない＝引き分け */
    if (NODE_CAP && NODES > NODE_CAP) longjmp(CAP_JMP, 1);
    if (USE_VC && vc_win(p, me)) return 1;   /* 手番がもう勝っている */

    u64 ka = 0, kb = 0; size_t slot = 0;
    if (USE_TT) {
        canon(p, &ka, &kb);
        slot = mix(ka * 0x9e3779b97f4a7c15ULL ^ kb) & TTMASK;
        if (tt_v[slot] && tt_a[slot] == ka && tt_b[slot] == kb)
            return tt_v[slot] - 2;
    }
    int tried_first = -1;
    if (USE_TT && tt_a[slot] == ka && tt_b[slot] == kb) tried_first = tt_m[slot];

    int best = -1, bestmove = -1;
    if (tried_first >= 0 && ((emp >> tried_first) & 1)) {
        int mark = place(p, tried_first, me);
        int v = (uf_won(me) || (USE_VC && vc_win(p, me))) ? 1 : -solve_tri(p);
        unplace(p, tried_first, me, mark);
        if (v > best) { best = v; bestmove = tried_first; }
    }
    if (best < 1) {
        int lst[64], ln = 0;
        if (USE_DYN) {
            order_dyn(p, me);
            ln = DYNN;
            memcpy(lst, DYN, sizeof(int) * DYNN);
        } else {
            for (int k = 0; k < CELLS; k++)
                if ((emp >> ORDER[k]) & 1) lst[ln++] = ORDER[k];
        }
        for (int k = 0; k < ln; k++) {
            int i = lst[k];
            if (i == tried_first) continue;
            int mark = place(p, i, me);
            int v = (uf_won(me) || (USE_VC && vc_win(p, me))) ? 1 : -solve_tri(p);
            unplace(p, i, me, mark);
            if (v > best) { best = v; bestmove = i; }
            if (best == 1) break;
        }
    }
    if (USE_TT) {
        tt_a[slot] = ka; tt_b[slot] = kb;
        tt_v[slot] = (int8_t)(best + 2);
        tt_m[slot] = (int8_t)(bestmove >= 0 ? bestmove : 0);
    }
    return best;
}

/* ---------------- 読み（何手で決まるかまで） ---------------- */

/* 評価値：手番が勝つなら「残りマス数 + 1 - 勝つまでに置く石の数」。
 * 大きいほど早く決まる。負けるなら符号を反転した負の数で、
 * 0 に近いほど「長くねばれる」。引き分けは無いので 0 は出ない。 */

static u64 *dt_a, *dt_b;
static int8_t *dt_lo, *dt_hi, *dt_m;

static void dt_alloc(void)
{
    size_t n = (size_t)1 << TTBITS;
    dt_a = calloc(n, sizeof(u64));
    dt_b = calloc(n, sizeof(u64));
    dt_lo = malloc(n); dt_hi = malloc(n); dt_m = calloc(n, 1);
    if (!dt_a || !dt_b || !dt_lo || !dt_hi || !dt_m) { fprintf(stderr, "置換表が確保できない\n"); exit(1); }
    memset(dt_lo, -127, n); memset(dt_hi, 127, n);
}
static void dt_clear(void)
{
    size_t n = (size_t)1 << TTBITS;
    memset(dt_a, 0, n * sizeof(u64)); memset(dt_b, 0, n * sizeof(u64));
    memset(dt_lo, -127, n); memset(dt_hi, 127, n); memset(dt_m, 0, n);
}

static int solve_deep(Pos *p, int alpha, int beta)
{
    NODES++;
    u64 emp = empties(p);
    int me = side(p);
    int nfree = __builtin_popcountll(emp);
    if (!nfree) return 0;   /* 誰もつながらないまま埋まった＝引き分け */

    u64 ka, kb;
    canon(p, &ka, &kb);
    size_t slot = mix(ka * 0x9e3779b97f4a7c15ULL ^ kb) & TTMASK;
    int have = (dt_a[slot] == ka && dt_b[slot] == kb);
    int tried_first = have ? dt_m[slot] : -1;
    if (have) {
        if (dt_lo[slot] >= beta) return dt_lo[slot];
        if (dt_hi[slot] <= alpha) return dt_hi[slot];
        if (dt_lo[slot] > alpha) alpha = dt_lo[slot];
        if (dt_hi[slot] < beta) beta = dt_hi[slot];
        if (alpha >= beta) return alpha;
    }
    int a0 = alpha, b0 = beta;

    int best = -127, bestmove = -1;
    /* 1手で勝てるならそれがいちばん早い */
    if (tried_first >= 0 && ((emp >> tried_first) & 1)) {
        int mark = place(p, tried_first, me);
        int v = uf_won(me) ? nfree : -solve_deep(p, -beta, -alpha);
        unplace(p, tried_first, me, mark);
        if (v > best) { best = v; bestmove = tried_first; }
        if (best > alpha) alpha = best;
    }
    if (best < beta) {
        for (int k = 0; k < CELLS; k++) {
            int i = ORDER[k];
            if (i == tried_first) continue;
            if (!((emp >> i) & 1)) continue;
            int mark = place(p, i, me);
            int v = uf_won(me) ? nfree : -solve_deep(p, -beta, -alpha);
            unplace(p, i, me, mark);
            if (v > best) { best = v; bestmove = i; }
            if (best > alpha) alpha = best;
            if (alpha >= beta) break;
        }
    }
    dt_a[slot] = ka; dt_b[slot] = kb; dt_m[slot] = (int8_t)(bestmove >= 0 ? bestmove : 0);
    if (best <= a0) { dt_lo[slot] = -127; dt_hi[slot] = (int8_t)best; }
    else if (best >= b0) { dt_lo[slot] = (int8_t)best; dt_hi[slot] = 127; }
    else { dt_lo[slot] = dt_hi[slot] = (int8_t)best; }
    return best;
}

/* ---------------- 枝刈りなしの素朴な読み ---------------- */

static long long PLAIN_NODES;
/* 枝刈りも置換表もしない読み。+1 勝ち / 0 引き分け / -1 負け。 */
static int plain(Pos *p)
{
    PLAIN_NODES++;
    u64 emp = empties(p);
    int me = side(p);
    if (!emp) return 0;
    int best = -1;
    for (int i = 0; i < CELLS; i++) {
        if (!((emp >> i) & 1)) continue;
        p->s[me] |= 1ULL << i; p->moves++;
        int v = won_plain(p, me) ? 1 : -plain(p);
        p->s[me] &= ~(1ULL << i); p->moves--;
        if (v > best) best = v;
        if (best == 1) break;
    }
    return best;
}

/* ---------------- 表示 ---------------- */

/* 空の盤から見た結果の言いかた。手番は必ず先手なので、
 * +1 なら先手の勝ち、0 なら引き分け、-1 なら後手の勝ち。 */
static const char *verdict(int v) { return v > 0 ? "先手の勝ち" : v < 0 ? "後手の勝ち" : "引き分け"; }


static void show(const Pos *p)
{
    for (int r = 0; r < N; r++) {
        printf("%*s", r, "");
        for (int c = 0; c < N; c++) {
            int i = r * N + c;
            if ((WALL >> i) & 1) printf("# ");
            else if ((p->s[0] >> i) & 1) printf("R ");
            else if ((p->s[1] >> i) & 1) printf("B ");
            else printf(". ");
        }
        printf("\n");
    }
}
static void cellname(int i, char *buf)  /* buf は 16 バイト */
{
    snprintf(buf, 16, "%c%d", 'a' + (i % N), i / N + 1);
}

/* ---------------- 各コマンド ---------------- */

static double now(void)
{
    struct timespec ts; clock_gettime(CLOCK_MONOTONIC, &ts);
    return ts.tv_sec + ts.tv_nsec * 1e-9;
}

static void cmd_board(int n, int wall)
{
    /* 数えるだけなので、ビット盤（8辺まで）に収まらない大きさでも扱えるようにする。
     * 実際に遊べる 11×11 の形も、ここで数えて記事に載せている。 */
    if (n > 8) {
        int tot = 0, deg[7] = {0};
        for (int r = 0; r < n; r++)
            for (int c = 0; c < n; c++) {
                static const int DR[6] = {0, 0, -1, -1, 1, 1};
                static const int DC[6] = {-1, 1, 0, 1, -1, 0};
                int d = 0;
                for (int k = 0; k < 6; k++) {
                    int rr = r + DR[k], cc = c + DC[k];
                    if (rr >= 0 && rr < n && cc >= 0 && cc < n) d++;
                }
                deg[d]++; tot += d;
            }
        printf("盤 %d×%d  マス %d\n", n, n, n * n);
        printf("かべ なし\n");
        printf("使えるマス %d\n", n * n);
        printf("となりどうしの組 %d\n", tot / 2);
        for (int d = 0; d <= 6; d++) if (deg[d]) printf("  となりが%d個のマス %d\n", d, deg[d]);
        return;
    }
    setup(n, wall); setup_rot();
    printf("盤 %d×%d  マス %d\n", n, n, CELLS);
    if (wall >= 0) { char b[16]; cellname(wall, b); printf("かべ %s\n", b); }
    else printf("かべ なし\n");
    Pos p; pos_init(&p);
    show(&p);
    int tot = 0, deg[7] = {0};
    for (int i = 0; i < CELLS; i++) {
        if ((WALL >> i) & 1) continue;
        int d = __builtin_popcountll(NBR[i] & ~WALL);
        deg[d]++; tot += d;
    }
    printf("使えるマス %d\n", CELLS - (wall >= 0 ? 1 : 0));
    printf("となりどうしの組 %d\n", tot / 2);
    for (int d = 0; d <= 6; d++) if (deg[d]) printf("  となりが%d個のマス %d\n", d, deg[d]);
}

static void cmd_solve(int n, int wall)
{
    setup(n, wall); setup_rot(); setup_order();
    tt_alloc(); uf_init();
    Pos p; pos_init(&p);
    NODES = 0;
    PROGRESS = getenv("HEX_PROGRESS") != NULL;
    double t = now(); T0 = t;
    int w = solve_tri(&p);
    t = now() - t;
    printf("盤 %d×%d", n, n);
    if (wall >= 0) { char b[16]; cellname(wall, b); printf("  かべ %s", b); }
    printf("\n結果 %s\n", verdict(w));
    printf("調べた局面 %lld  かかった時間 %.2f秒\n", NODES, t);
}

static void cmd_deep(int n, int wall)
{
    setup(n, wall); setup_rot(); setup_order();
    const char *e = getenv("HEX_TT");
    if (e) { int v = atoi(e); if (v >= 10 && v <= 30) TTBITS = v; }
    TTMASK = ((u64)1 << TTBITS) - 1;
    printf("置換表 2^%d\n", TTBITS);
    dt_alloc(); uf_init();
    Pos p; pos_init(&p);
    NODES = 0;
    double t = now();
    int v = solve_deep(&p, -127, 127);
    t = now() - t;
    int nfree = CELLS - (wall >= 0 ? 1 : 0);
    printf("盤 %d×%d", n, n);
    if (wall >= 0) { char b[16]; cellname(wall, b); printf("  かべ %s", b); }
    printf("\n結果 %s  評価値 %d\n", verdict(v), v);
    if (v) printf("決まる手 %d手目\n", v > 0 ? nfree + 1 - v : nfree + 1 + v);
    else printf("決まる手 なし（盤が埋まる）\n");
    printf("調べた局面 %lld  かかった時間 %.2f秒\n", NODES, t);
}

static void cmd_first(int n, int wall)
{
    setup(n, wall); setup_rot(); setup_order();
    tt_alloc(); uf_init();
    printf("盤 %d×%d", n, n);
    if (wall >= 0) { char b[16]; cellname(wall, b); printf("  かべ %s", b); }
    printf("  最初の1手を全部ためす\n");
    int win = 0, draw = 0, lose = 0;
    long long tot = 0;
    double t = now();
    for (int i = 0; i < CELLS; i++) {
        if ((WALL >> i) & 1) continue;
        Pos p; pos_init(&p);
        tt_clear(); uf_init(); NODES = 0;
        int mark = place(&p, i, 0);
        int w = (uf_won(0) || vc_win(&p, 0)) ? 1 : -solve_tri(&p);
        unplace(&p, i, 0, mark);
        char b[16]; cellname(i, b);
        printf("%-4s %s  局面 %lld\n", b, verdict(w), NODES);
        tot += NODES;
        if (w > 0) win++; else if (w < 0) lose++; else draw++;
    }
    printf("勝てる手 %d / 引き分けの手 %d / 負ける手 %d  のべ局面 %lld  %.2f秒\n",
           win, draw, lose, tot, now() - t);
}

static void cmd_walls(int n)
{
    setup(n, -1); setup_rot(); setup_order();
    tt_alloc();
    printf("盤 %d×%d  かべの位置を総当たり\n", n, n);
    {
        setup(n, -1); setup_rot(); setup_order();
        tt_clear(); uf_init(); NODES = 0;
        Pos p; pos_init(&p);
        int w = solve_tri(&p);
        printf("かべなし  %s  局面 %lld\n", verdict(w), NODES);
    }
    int flip = 0;
    for (int i = 0; i < n * n; i++) {
        setup(n, i); setup_rot(); setup_order();
        tt_clear(); uf_init(); NODES = 0;
        Pos p; pos_init(&p);
        int w = solve_tri(&p);
        char b[16]; cellname(i, b);
        printf("かべ %-4s %s  局面 %lld\n", b, verdict(w), NODES);
        if (w <= 0) flip++;
    }
    printf("かべで先手の勝ちでなくなった位置 %d / %d\n", flip, n * n);
}

/* スワップ（パイルール）。
 *
 * 先手が1手置いたあと、後手は「その石を自分のものにして相手に手番を返す」か
 * 「そのまま後手として続ける」かを選べる。
 *
 * ここが面白いところで、どちらを選んでも盤の形は同じになる。
 * ちがうのは「どちらがどの色か」だけ。石を i に置いた直後の局面を、
 * 手番（左右をつなぐ側）から見た値を W とすると：
 *   そのまま  … 後手が手番の側。先手から見た値は -W
 *   スワップ  … 先手が手番の側。先手から見た値は  W
 * 後手は小さいほうを選べるので、先手の取り分は -|W| にしかならない。
 * 引き分けのない盤（かべなし）では W は 0 にならないから、
 * 先手はどの初手を選んでも負ける。 */
static void cmd_swap(int n, int wall)
{
    setup(n, wall); setup_rot(); setup_order();
    tt_alloc();
    printf("盤 %d×%d", n, n);
    if (wall >= 0) { char b[16]; cellname(wall, b); printf("  かべ %s", b); }
    printf("  スワップあり\n");
    int good = 0, drawn = 0, swapped = 0;
    long long tot = 0;
    for (int i = 0; i < n * n; i++) {
        if ((WALL >> i) & 1) continue;
        tt_clear(); uf_init(); NODES = 0;
        Pos p; pos_init(&p);
        int mark = place(&p, i, 0);
        /* 置いた瞬間に先手がつながることはない（1石では届かない）が、念のため */
        int w = (uf_won(0) || vc_win(&p, 0)) ? -1 : solve_tri(&p);
        unplace(&p, i, 0, mark);
        tot += NODES;
        int keep = -w;     /* そのまま：先手から見た値 */
        int swap = w;      /* スワップ：先手から見た値 */
        int best = keep < swap ? keep : swap;
        char b[16]; cellname(i, b);
        printf("%-4s そのまま:%-10s スワップ:%-10s →後手の最善は %s で %s  局面 %lld\n", b,
               verdict(keep), verdict(swap),
               (swap <= keep) ? "スワップ" : "そのまま", verdict(best), NODES);
        if (best > 0) good++;
        else if (best == 0) drawn++;
        if (swap <= keep) swapped++;
    }
    printf("スワップありで先手が勝てる初手 %d / %d（引き分け %d）  後手がスワップを選ぶ初手 %d  のべ局面 %lld\n",
           good, n * n - (wall >= 0 ? 1 : 0), drawn, swapped, tot);
}

static int best_move(Pos *p)
{
    int me = side(p);
    u64 emp = empties(p);
    for (int k = 0; k < CELLS; k++) {
        int i = ORDER[k];
        if (!((emp >> i) & 1)) continue;
        int mark = place(p, i, me);
        int w = (uf_won(me) || vc_win(p, me)) ? 1 : -solve_tri(p);
        unplace(p, i, me, mark);
        if (w > 0) return i;
    }
    /* 負けているので、どれでも同じ。いちばん良い順の手を返す */
    for (int k = 0; k < CELLS; k++) { int i = ORDER[k]; if ((emp >> i) & 1) return i; }
    return -1;
}

static void cmd_pv(int n, int wall)
{
    setup(n, wall); setup_rot(); setup_order();
    tt_alloc(); uf_init();
    Pos p; pos_init(&p);
    NODES = 0;
    int w = solve_tri(&p);
    printf("盤 %d×%d", n, n);
    if (wall >= 0) { char b[16]; cellname(wall, b); printf("  かべ %s", b); }
    printf("\n空の盤 %s\n", verdict(w));
    printf("手順:");
    int winner = -1;
    for (;;) {
        u64 emp = empties(&p);
        if (!emp) break;
        int me = side(&p);
        int i = best_move(&p);
        if (i < 0) break;
        char b[16]; cellname(i, b);
        printf(" %s", b);
        place(&p, i, me);
        if (uf_won(me)) { winner = me; break; }
    }
    printf("\n");
    show(&p);
    if (winner < 0) printf("引き分け  %d手で盤が埋まった\n", p.moves);
    else printf("%s の勝ち  %d手目で決まった\n", winner == 0 ? "先手" : "後手", p.moves);
}

/* いちばん短い決着をたどる。solve_deep は仮想連結の近道を使わないので、
 * 手数まで正確に出る。そのぶん遅いので小さい盤だけ。 */
static void cmd_short(int n, int wall)
{
    setup(n, wall); setup_rot(); setup_order();
    const char *e = getenv("HEX_TT");
    if (e) { int v = atoi(e); if (v >= 10 && v <= 30) TTBITS = v; }
    TTMASK = ((u64)1 << TTBITS) - 1;
    printf("置換表 2^%d\n", TTBITS);
    dt_alloc(); uf_init();
    Pos p; pos_init(&p);
    NODES = 0;
    int v0 = solve_deep(&p, -127, 127);
    printf("盤 %d×%d", n, n);
    if (wall >= 0) { char b[16]; cellname(wall, b); printf("  かべ %s", b); }
    printf("\n空の盤 %s  評価値 %d\n", verdict(v0), v0);
    printf("手順:");
    int winner = -1;
    for (;;) {
        u64 emp = empties(&p);
        if (!emp) break;
        int me = side(&p);
        int nfree = __builtin_popcountll(emp);
        int bi = -1, bv = -127;
        for (int i = 0; i < CELLS; i++) {
            if (!((emp >> i) & 1)) continue;
            int mark = place(&p, i, me);
            int v = uf_won(me) ? nfree : -solve_deep(&p, -127, 127);
            unplace(&p, i, me, mark);
            if (v > bv) { bv = v; bi = i; }
        }
        if (bi < 0) break;
        char b[16]; cellname(bi, b);
        printf(" %s", b);
        place(&p, bi, me);
        if (uf_won(me)) { winner = me; break; }
    }
    printf("\n");
    show(&p);
    if (winner < 0) printf("引き分け  %d手で盤が埋まった\n", p.moves);
    else printf("%s の勝ち  %d手目で決まった  調べた局面 %lld\n",
                winner == 0 ? "先手" : "後手", p.moves, NODES);
}

/* 枝刈りを1つずつ外して、どれがどれだけ効いているかを測る。
 * どの組み合わせでも答えは同じでなければならない（答えも一緒に出して確かめる）。 */
static void cmd_tune(int n, int wall)
{
    setup(n, wall); setup_rot(); setup_order();
    const char *e = getenv("HEX_TT");
    if (e) { int v = atoi(e); if (v >= 10 && v <= 30) TTBITS = v; }
    TTMASK = ((u64)1 << TTBITS) - 1;
    tt_alloc();
    { const char *c = getenv("HEX_CAP"); if (c) NODE_CAP = atoll(c); }
    printf("盤 %d×%d", n, n);
    if (wall >= 0) { char b[16]; cellname(wall, b); printf("  かべ %s", b); }
    printf("  置換表 2^%d", TTBITS);
    if (NODE_CAP) printf("  打ち切り %lld局面", NODE_CAP);
    printf("\n");
    struct { const char *name; int tt, vc, dyn; } cases[] = {
        { "ぜんぶ入り",             1, 1, 1 },
        { "仮想連結なし",           1, 0, 1 },
        { "並べ替えなし",           1, 1, 0 },
        { "置換表なし",             0, 1, 1 },
        { "仮想連結も並べ替えもなし", 1, 0, 0 },
        { "どれも無し",             0, 0, 0 },
    };
    int first = 2;
    for (size_t k = 0; k < sizeof(cases) / sizeof(cases[0]); k++) {
        USE_TT = cases[k].tt; USE_VC = cases[k].vc; USE_DYN = cases[k].dyn;
        tt_clear(); uf_init(); NODES = 0;
        clock_t t0 = clock();
        Pos p; pos_init(&p);
        int v, capped = 0;
        if (setjmp(CAP_JMP) == 0) v = solve_tri(&p);
        else { v = 2; capped = 1; }
        double sec = (double)(clock() - t0) / CLOCKS_PER_SEC;
        if (first == 2 && !capped) first = v;
        if (capped)
            printf("%-24s %14lld局面 %8.2f秒  上限で打ち切り\n", cases[k].name, NODES, sec);
        else
            printf("%-24s %14lld局面 %8.2f秒  %s%s\n", cases[k].name, NODES, sec,
                   verdict(v), v == first ? "" : "  ← 答えがちがう！");
    }
    USE_TT = USE_VC = USE_DYN = 1;
    NODE_CAP = 0;
}

static void cmd_cmp(int n, int wall)
{
    setup(n, wall); setup_rot(); setup_order();
    tt_alloc();
    Pos p;
    printf("盤 %d×%d", n, n);
    if (wall >= 0) { char b[16]; cellname(wall, b); printf("  かべ %s", b); }
    printf("\n");

    uf_init(); pos_init(&p); NODES = 0; USE_TT = 1;
    int a = solve_tri(&p);
    printf("置換表あり      %s  局面 %lld\n", verdict(a), NODES);

    uf_init(); pos_init(&p); NODES = 0; USE_TT = 0;
    int b2 = solve_tri(&p);
    printf("置換表なし      %s  局面 %lld\n", verdict(b2), NODES);
    USE_TT = 1;

    pos_init(&p); PLAIN_NODES = 0;
    int c = plain(&p);
    printf("素直なミニマックス  %s  局面 %lld\n", verdict(c), PLAIN_NODES);
    printf("3つとも一致 %s\n", (a == b2 && b2 == c) ? "はい" : "いいえ");
}

/* crosscheck 用。手順を並べて盤を機械が読める形で出す */
static void cmd_replay(int n, int wall, const char *moves)
{
    setup(n, wall); setup_rot();
    Pos p; pos_init(&p);
    printf("B %d %d %s\n", n, wall, moves);
    int who = 0, done = 0, winner = -1;
    const char *s = moves;
    while (*s && !done) {
        while (*s == ',') s++;
        if (!*s) break;
        int i = atoi(s);
        while (*s && *s != ',') s++;
        if (i < 0 || i >= CELLS) { printf("S bad\n"); return; }
        if (((p.s[0] | p.s[1] | WALL) >> i) & 1) { printf("S bad\n"); return; }
        p.s[who] |= 1ULL << i; p.moves++;
        if (won_plain(&p, who)) { winner = who; done = 1; }
        /* 1手ごとに盤と状態を出す。ゲーム画面と1手ずつ突き合わせるため */
        printf("P %d ", p.moves);
        for (int k = 0; k < CELLS; k++)
            printf("%d", ((WALL >> k) & 1) ? 3 : ((p.s[0] >> k) & 1) ? 1 : ((p.s[1] >> k) & 1) ? 2 : 0);
        {
            u64 emp = ~(p.s[0] | p.s[1] | WALL) & BOARD;
            printf(" %s\n", winner == 0 ? "win1" : winner == 1 ? "win2" : emp ? "go" : "full");
        }
        who ^= 1;
    }
    for (int r = 0; r < N; r++) {
        printf("R");
        for (int c = 0; c < N; c++) {
            int i = r * N + c;
            printf("%d", ((WALL >> i) & 1) ? 3 : ((p.s[0] >> i) & 1) ? 1 : ((p.s[1] >> i) & 1) ? 2 : 0);
        }
        printf("\n");
    }
    printf("S %s\n", winner < 0 ? "go" : winner == 0 ? "win1" : "win2");
}

/* その局面の最善手を全部出す（CPU の測定用） */
static void cmd_best(int n, const char *moves)
{
    setup(n, -1); setup_rot(); setup_order();
    tt_alloc(); uf_init();
    Pos p; pos_init(&p);
    int who = 0;
    if (moves && *moves) {
        const char *s = moves;
        while (*s) {
            while (*s == ',') s++;
            if (!*s) break;
            int i = atoi(s);
            while (*s && *s != ',') s++;
            place(&p, i, who);
            who ^= 1;
        }
    }
    int me = side(&p);
    u64 emp = empties(&p);
    printf("MOVES %d\n", p.moves);
    int nwin = 0;
    printf("WIN");
    for (int i = 0; i < CELLS; i++) {
        if (!((emp >> i) & 1)) continue;
        tt_clear();
        int mark = place(&p, i, me);
        int w = (uf_won(me) || vc_win(&p, me)) ? 1 : -solve_tri(&p);
        unplace(&p, i, me, mark);
        if (w > 0) { printf(" %d", i); nwin++; }
    }
    printf("\nNWIN %d\n", nwin);
}

/* ---------------- 検算 ---------------- */

static int ck_ok, ck_ng;
static void ck(int pass, const char *fmt, ...)
{
    va_list ap; va_start(ap, fmt);
    printf(pass ? "[OK] " : "[NG] " );
    vprintf(fmt, ap);
    printf("\n");
    va_end(ap);
    if (pass) ck_ok++; else ck_ng++;
}

static unsigned long rstate = 12345;
static unsigned long rnd(void) { rstate = rstate * 6364136223846793005ULL + 1442695040888963407ULL; return (rstate >> 33); }

static void cmd_check(void)
{
    ck_ok = ck_ng = 0;
    int n;

    /* [1] となりの数 */
    {
        int bad = 0;
        for (n = 2; n <= 8; n++) {
            setup(n, -1);
            static const int dr[6] = { 0, 0, -1, -1, 1, 1 };
            static const int dc[6] = { -1, 1, 0, 1, -1, 0 };
            for (int r = 0; r < n; r++)
                for (int c = 0; c < n; c++) {
                    u64 m = 0;
                    for (int d = 0; d < 6; d++) {
                        int rr = r + dr[d], cc = c + dc[d];
                        if (rr < 0 || rr >= n || cc < 0 || cc >= n) continue;
                        m |= 1ULL << (rr * n + cc);
                    }
                    if (m != NBR[r * n + c]) bad++;
                    /* となりの関係は双方向 */
                    u64 mm = m;
                    while (mm) { int j = __builtin_ctzll(mm); mm &= mm - 1;
                                 if (!((NBR[j] >> (r * n + c)) & 1)) bad++; }
                }
        }
        ck(bad == 0, "[1] となりの決め方（2〜8辺・左右そろっている）  ちがい %d", bad);
    }

    /* [2] 四すみと辺のとなりの数 */
    {
        setup(5, -1);
        int d_a1 = __builtin_popcountll(NBR[0]);                 /* (0,0) 上の左はし */
        int d_e1 = __builtin_popcountll(NBR[4]);                 /* (0,4) 上の右はし */
        int d_a5 = __builtin_popcountll(NBR[20]);                /* (4,0) 下の左はし */
        int d_e5 = __builtin_popcountll(NBR[24]);                /* (4,4) 下の右はし */
        int d_edge = __builtin_popcountll(NBR[2]);               /* (0,2) 上の辺のとちゅう */
        int d_mid = __builtin_popcountll(NBR[12]);               /* まん中 */
        ck(d_a1 == 2 && d_e5 == 2 && d_e1 == 3 && d_a5 == 3 && d_edge == 4 && d_mid == 6,
           "[2] かどのとなりの数  向かい合うかど2個ずつ・残りのかど3個・辺4個・まん中6個  "
           "a1=%d e1=%d a5=%d e5=%d 辺=%d 中=%d", d_a1, d_e1, d_a5, d_e5, d_edge, d_mid);
    }

    /* [3] ビットで塗る勝ち判定が、素朴な幅優先と合う */
    {
        int bad = 0, cnt = 0;
        for (n = 3; n <= 6; n++) {
            setup(n, -1);
            for (int t = 0; t < 30000; t++) {
                u64 s = 0;
                for (int i = 0; i < n * n; i++) if (rnd() & 1) s |= 1ULL << i;
                /* 素朴に幅優先 */
                int seen[64] = {0}, stack[64], sp = 0, hit = 0;
                for (int c = 0; c < n; c++) if ((s >> c) & 1) { seen[c] = 1; stack[sp++] = c; }
                while (sp) {
                    int i = stack[--sp];
                    if (i / n == n - 1) hit = 1;
                    u64 m = NBR[i] & s;
                    while (m) { int j = __builtin_ctzll(m); m &= m - 1;
                                if (!seen[j]) { seen[j] = 1; stack[sp++] = j; } }
                }
                if (hit != connected(s, ROW0, ROWN)) bad++;
                cnt++;
            }
        }
        ck(bad == 0, "[3] 勝ち判定をビットと素朴な幅優先でくらべる  %d局面で差 %d", cnt, bad);
    }

    /* [4] ヘックスの定理：盤が埋まれば必ずどちらか一方だけが勝っている */
    {
        int both = 0, none = 0, cnt = 0;
        for (n = 2; n <= 8; n++) {
            setup(n, -1);
            for (int t = 0; t < 20000; t++) {
                Pos p; pos_init(&p);
                for (int i = 0; i < n * n; i++) {
                    int who = rnd() & 1;
                    p.s[who] |= 1ULL << i;
                }
                int a = won_plain(&p, 0), b = won_plain(&p, 1);
                if (a && b) both++;
                if (!a && !b) none++;
                cnt++;
            }
        }
        ck(both == 0 && none == 0,
           "[4] 埋まった盤は必ず片方だけが勝ち  %d局面  両方勝ち %d・両方負け %d", cnt, both, none);
    }

    /* [5] かべを入れると「両方負け」が起こりうる（引き分けの形が出る）。
     *     かべがどちらの石にもならないことの裏づけでもある。 */
    {
        setup(3, 4);   /* まん中をかべに */
        int none = 0, both = 0, cnt = 0;
        for (int t = 0; t < 20000; t++) {
            Pos p; pos_init(&p);
            for (int i = 0; i < 9; i++) {
                if (i == 4) continue;
                int who = rnd() & 1;
                p.s[who] |= 1ULL << i;
            }
            int a = won_plain(&p, 0), b = won_plain(&p, 1);
            if (a && b) both++;
            if (!a && !b) none++;
            cnt++;
            /* かべのマスはどちらの石にもなっていない */
            if (((p.s[0] | p.s[1]) >> 4) & 1) { both = -1; break; }
        }
        ck(both == 0 && none > 0,
           "[5] かべがあると引き分けも起こる・かべは誰の石でもない  %d局面  両方勝ち %d・両方負け %d",
           cnt, both, none);
    }

    /* [6] 180度回しても勝ち負けは変わらない */
    {
        int bad = 0, cnt = 0;
        for (n = 3; n <= 6; n++) {
            setup(n, -1); setup_rot();
            for (int t = 0; t < 20000; t++) {
                u64 s = 0;
                for (int i = 0; i < n * n; i++) if (rnd() & 1) s |= 1ULL << i;
                if (connected(s, ROW0, ROWN) != connected(rot_mask(s), ROW0, ROWN)) bad++;
                if (connected(s, COL0, COLN) != connected(rot_mask(s), COL0, COLN)) bad++;
                cnt++;
            }
        }
        ck(bad == 0, "[6] 180度回しても結果が同じ  %d局面で差 %d", cnt, bad);
    }

    /* [7] 置換表のあり・なしで同じ答え */
    {
        int bad = 0;
        for (n = 2; n <= 4; n++) {
            setup(n, -1); setup_rot(); setup_order();
            Pos p;
            uf_init(); pos_init(&p); USE_TT = 1; int a = solve_tri(&p);
            tt_clear();
            uf_init(); pos_init(&p); USE_TT = 0; int b = solve_tri(&p);
            USE_TT = 1; tt_clear();
            if (a != b) bad++;
        }
        ck(bad == 0, "[7] 置換表のあり・なしで同じ答え（2〜4辺）  差 %d", bad);
    }

    /* [8] 枝刈りなしの素朴な読みと一致（3辺・4辺） */
    {
        int bad = 0;
        long long pn3 = 0, pn4 = 0;
        for (n = 3; n <= 4; n++) {
            setup(n, -1); setup_rot(); setup_order();
            Pos p;
            uf_init(); pos_init(&p); int a = solve_tri(&p); tt_clear();
            pos_init(&p); PLAIN_NODES = 0; int b = plain(&p);
            if (n == 3) pn3 = PLAIN_NODES; else pn4 = PLAIN_NODES;
            if (a != b) bad++;
        }
        ck(bad == 0, "[8] 枝刈りなしの素朴な読みと一致  3辺 %lld局面・4辺 %lld局面", pn3, pn4);
    }

    /* [9] かべ入りでも素朴な読みと一致（3辺。引き分けが出る形） */
    {
        int bad = 0; long long pn = 0; char buf[64] = "";
        for (int w = 0; w < 9; w++) {
            setup(3, w); setup_rot(); setup_order();
            Pos p;
            uf_init(); pos_init(&p); int a = solve_tri(&p); tt_clear();
            pos_init(&p); PLAIN_NODES = 0; int b = plain(&p); pn += PLAIN_NODES;
            if (a != b) bad++;
            if (w == 4) sprintf(buf, "まん中にかべ=%s", verdict(a));
        }
        ck(bad == 0, "[9] かべ入り3辺の9通りが素朴な読みと一致  のべ %lld局面  %s", pn, buf);
    }

    /* [10] union-find の勝ち判定が、ビットで塗る判定と合う */
    {
        int bad = 0, cnt = 0;
        for (n = 3; n <= 6; n++) {
            setup(n, -1); setup_rot();
            for (int t = 0; t < 20000; t++) {
                Pos p; pos_init(&p);
                uf_init();
                int who = 0;
                for (int k = 0; k < n * n; k++) {
                    u64 emp = empties(&p);
                    if (!emp) break;
                    int cntf = __builtin_popcountll(emp);
                    int pick = rnd() % cntf;
                    int i = -1;
                    u64 m = emp;
                    for (int q = 0; q <= pick; q++) { i = __builtin_ctzll(m); m &= m - 1; }
                    place(&p, i, who);
                    if (uf_won(who) != won_plain(&p, who)) bad++;
                    if (uf_won(who)) break;
                    who ^= 1;
                }
                cnt++;
            }
        }
        ck(bad == 0, "[10] union-find とビット塗りの勝ち判定が一致  %d対局で差 %d", cnt, bad);
    }

    /* [11] union-find の取り消しがきちんと元に戻る */
    {
        int bad = 0;
        setup(5, -1); setup_rot();
        for (int t = 0; t < 2000; t++) {
            uf_init();
            Pos p; pos_init(&p);
            int before[68];
            int who = 0;
            for (int k = 0; k < 8; k++) {
                u64 emp = empties(&p);
                int cntf = __builtin_popcountll(emp);
                int pick = rnd() % cntf, i = -1; u64 m = emp;
                for (int q = 0; q <= pick; q++) { i = __builtin_ctzll(m); m &= m - 1; }
                place(&p, i, who);
                who ^= 1;
            }
            memcpy(before, uf_par, sizeof(before));
            /* さらに置いて、戻す */
            u64 emp = empties(&p);
            int i = __builtin_ctzll(emp);
            int mark = place(&p, i, who);
            unplace(&p, i, who, mark);
            if (memcmp(before, uf_par, sizeof(before)) != 0) bad++;
        }
        ck(bad == 0, "[11] union-find を取り消すと元どおりになる  差 %d", bad);
    }

    /* [12] 何手で決まるかまで読む版と、勝ち負けだけ読む版が一致 */
    {
        int bad = 0;
        for (n = 2; n <= 4; n++) {
            setup(n, -1); setup_rot(); setup_order();
            Pos p;
            uf_init(); pos_init(&p); int a = solve_tri(&p); tt_clear();
            dt_clear(); uf_init(); pos_init(&p);
            int v = solve_deep(&p, -127, 127);
            if ((v > 0) != (a > 0) || (v == 0) != (a == 0)) bad++;
        }
        ck(bad == 0, "[12] 勝ち負けだけ読む版と、手数まで読む版が一致（2〜4辺）  差 %d", bad);
    }

    /* [13] 1手で勝てる局面は評価値が最大になる */
    {
        setup(3, -1); setup_rot(); setup_order();
        dt_clear(); uf_init();
        Pos p; pos_init(&p);
        /* 先手が a1,a2 を持ち、a3 を置けば上下がつながる（3辺） */
        place(&p, 0, 0); place(&p, 1, 1);   /* 先手 (0,0), 後手 (0,1) */
        place(&p, 3, 0); place(&p, 2, 1);   /* 先手 (1,0), 後手 (0,2) */
        int nfree = __builtin_popcountll(empties(&p));
        int v = solve_deep(&p, -127, 127);
        ck(v == nfree, "[13] 1手で勝てる局面の評価値が最大  評価値 %d / 期待 %d", v, nfree);
    }

    /* [14] どの辺でも先手の勝ち（戦略盗みの結論と合う） */
    {
        int bad = 0;
        char buf[128] = "";
        for (n = 1; n <= 4; n++) {
            setup(n, -1); setup_rot(); setup_order();
            uf_init(); Pos p; pos_init(&p);
            int a = solve_tri(&p); tt_clear();
            if (a <= 0) bad++;
            sprintf(buf + strlen(buf), "%d辺=%s ", n, verdict(a));
        }
        ck(bad == 0, "[14] 1〜4辺はどれも先手の勝ち  %s", buf);
    }

    /* [15] 仮想連結の判定が出たら、本当にその人の勝ちである */
    {
        int bad = 0, fired = 0, tried = 0;
        for (n = 3; n <= 4; n++) {
            setup(n, -1); setup_rot(); setup_order();
            for (int t = 0; t < 4000; t++) {
                Pos p; pos_init(&p);
                uf_init();
                int who = 0, ok = 1;
                int nst = 2 + (int)(rnd() % (n * n - 4));
                for (int k = 0; k < nst; k++) {
                    u64 emp = empties(&p);
                    if (!emp) break;
                    int cf = __builtin_popcountll(emp), pick = rnd() % cf, i = -1; u64 m = emp;
                    for (int q = 0; q <= pick; q++) { i = __builtin_ctzll(m); m &= m - 1; }
                    place(&p, i, who);
                    if (uf_won(who)) { ok = 0; break; }
                    who ^= 1;
                }
                if (!ok) continue;
                tried++;
                for (int w2 = 0; w2 < 2; w2++) {
                    if (!vc_win(&p, w2)) continue;
                    fired++;
                    /* 本当に w2 が勝つか、手番をそろえて読み直す */
                    Pos q = p;
                    q.moves = (q.moves & ~1) | (w2 == 0 ? 1 : 0);  /* w2 の相手の番にして厳しくみる */
                    tt_clear(); uf_init();
                    /* union-find を組み直す */
                    for (int side2 = 0; side2 < 2; side2++) {
                        u64 m = q.s[side2];
                        while (m) { int i = __builtin_ctzll(m); m &= m - 1;
                                    u64 nb = NBR[i] & q.s[side2] & ((1ULL << i) - 1);
                                    while (nb) { int j = __builtin_ctzll(nb); nb &= nb - 1; uf_union(i, j); }
                                    int r = i / N, c = i % N;
                                    if (side2 == 0) { if (r == 0) uf_union(i, VTOP); if (r == N - 1) uf_union(i, VBOT); }
                                    else { if (c == 0) uf_union(i, VLEF); if (c == N - 1) uf_union(i, VRIG); } }
                    }
                    int v = solve_tri(&q);   /* 手番＝w2 の相手 */
                    if (v >= 0) bad++;       /* 相手が勝ちか引き分けなら、判定がまちがい */
                    tt_clear();
                }
            }
        }
        ck(bad == 0, "[15] 仮想連結で「勝ち」と出たら本当に勝ち  %d局面で %d回判定・まちがい %d",
           tried, fired, bad);
    }

    /* [16] とちゅうの局面を無作為に作って、素朴な読みと突き合わせる */
    {
        int bad = 0, cnt = 0, drew = 0;
        for (int round = 0; round < 4; round++) {
            n = (round & 1) ? 5 : 4;
            int wall = (round < 2) ? -1 : (n * n) / 2;   /* 後半はまん中にかべ */
            int keep = (n == 4) ? 9 : 18;   /* 残りマスを少なくして総当たりできるようにする */
            setup(n, wall); setup_rot(); setup_order();
            for (int t = 0; t < 400; t++) {
                Pos p; pos_init(&p);
                uf_init();
                int who = 0, ok = 1;
                for (int k = 0; k < keep; k++) {
                    u64 emp = empties(&p);
                    int cf = __builtin_popcountll(emp), pick = rnd() % cf, i = -1; u64 m = emp;
                    for (int q = 0; q <= pick; q++) { i = __builtin_ctzll(m); m &= m - 1; }
                    place(&p, i, who);
                    if (uf_won(who)) { ok = 0; break; }
                    who ^= 1;
                }
                if (!ok) continue;
                tt_clear();
                Pos q = p;
                int a = solve_tri(&q);
                tt_clear();
                Pos r = p;
                int b = plain(&r);
                if (a != b) bad++;
                if (a == 0) drew++;
                cnt++;
            }
        }
        ck(bad == 0, "[16] とちゅうの局面を素朴な読みと突き合わせ（かべあり・なし）  %d局面で差 %d（うち引き分け %d）",
           cnt, bad, drew);
    }

    printf("\n%s（%d項目）\n", ck_ng ? "通らなかった項目がある" : "全項目通った", ck_ok + ck_ng);
    if (ck_ng) exit(1);
}

/* ---------------- main ---------------- */

int main(int argc, char **argv)
{
    setvbuf(stdout, NULL, _IOLBF, 0);
    if (argc < 2) { printf("使いかたはソースの先頭を見てください\n"); return 1; }
    const char *cmd = argv[1];

    if (!strcmp(cmd, "check")) {
        TTBITS = 22; TTMASK = ((u64)1 << TTBITS) - 1;
        size_t sz = (size_t)1 << TTBITS;
        tt_a = calloc(sz, sizeof(u64)); tt_b = calloc(sz, sizeof(u64));
        tt_v = calloc(sz, 1); tt_m = calloc(sz, 1);
        dt_a = calloc(sz, sizeof(u64)); dt_b = calloc(sz, sizeof(u64));
        dt_lo = malloc(sz); dt_hi = malloc(sz); dt_m = calloc(sz, 1);
        memset(dt_lo, -127, sz); memset(dt_hi, 127, sz);
        cmd_check();
        return 0;
    }

    int n = (argc > 2) ? atoi(argv[2]) : 5;
    /* 読み切りは 64 ビットの盤に収まる 8 辺まで。数えるだけの board は大きくても通す。 */
    if (n < 1 || n > (!strcmp(cmd, "board") ? 40 : 8)) {
        printf("辺の長さは 1〜%d\n", !strcmp(cmd, "board") ? 40 : 8);
        return 1;
    }

    if (!strcmp(cmd, "replay")) {
        if (argc < 5) { printf("replay n wall moves\n"); return 1; }
        cmd_replay(n, atoi(argv[3]), argv[4]);
        return 0;
    }
    if (!strcmp(cmd, "best")) { cmd_best(n, argc > 3 ? argv[3] : ""); return 0; }
    if (!strcmp(cmd, "walls")) { cmd_walls(n); return 0; }
    if (!strcmp(cmd, "swap")) { cmd_swap(n, argc > 3 ? atoi(argv[3]) : -1); return 0; }

    int wall = -1;
    if (argc > 3) wall = atoi(argv[3]);
    if (wall >= n * n) { printf("かべの位置が盤の外\n"); return 1; }

    if (!strcmp(cmd, "board")) cmd_board(n, wall);
    else if (!strcmp(cmd, "solve")) cmd_solve(n, wall);
    else if (!strcmp(cmd, "deep")) cmd_deep(n, wall);
    else if (!strcmp(cmd, "first")) cmd_first(n, wall);
    else if (!strcmp(cmd, "pv")) cmd_pv(n, wall);
    else if (!strcmp(cmd, "short")) cmd_short(n, wall);
    else if (!strcmp(cmd, "tune")) cmd_tune(n, wall);
    else if (!strcmp(cmd, "cmp")) cmd_cmp(n, wall);
    else { printf("知らないコマンド %s\n", cmd); return 1; }
    return 0;
}
