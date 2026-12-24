/* 花札「こいこい」の解析。
 * 札は 0..47。月 = c/4（0=1月）。月の中の並びは下の KIND の順。
 * ルールは README.md。ゲーム本体（public/play/koikoi/engine.js）とは別に書いてあり、
 * replay で同じ手順を流して突き合わせる。 */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#include <math.h>
typedef uint64_t u64;
#define B(c) (1ULL << (c))
#define PC __builtin_popcountll
#define CTZ __builtin_ctzll

/* H=光 T=タネ S=短冊 K=カス */
static const char KIND[49] =
  "HSKK" "TSKK" "HSKK" "TSKK" "TSKK" "TSKK" "TSKK" "HTKK" "TSKK" "TSKK" "HTSK" "HKKK";
static u64 HI, TA, TN, KA, AKA, AO, ISC, HI4, RAIN, MOON, CURT, CUP;
static int SAKE = 1, KOI2 = 1, SEVEN2 = 1;

static void init_masks(void) {
  for (int c = 0; c < 48; c++) {
    if (KIND[c] == 'H') HI |= B(c);
    if (KIND[c] == 'T') TA |= B(c);
    if (KIND[c] == 'S') TN |= B(c);
    if (KIND[c] == 'K') KA |= B(c);
  }
  AKA = B(1) | B(5) | B(9);          /* 松・梅・桜の短冊 */
  AO = B(21) | B(33) | B(37);        /* 牡丹・菊・紅葉 */
  ISC = B(24) | B(36) | B(20);       /* 猪・鹿・蝶 */
  RAIN = B(40); HI4 = HI & ~RAIN; MOON = B(28); CURT = B(8); CUP = B(32);
}

static uint64_t rs = 88172645463325252ULL;
static inline uint64_t rnd(void) { rs ^= rs << 13; rs ^= rs >> 7; rs ^= rs << 17; return rs; }
static inline int rn(int n) { return (int)(((rnd() >> 32) * (uint64_t)n) >> 32); }

enum { Y_GOKO, Y_SHIKO, Y_AME, Y_SANKO, Y_ISC, Y_AKA, Y_AO, Y_HANA, Y_TSUKI, Y_TANE, Y_TAN, Y_KASU, NY };
static const char *YN[NY] = { "五光", "四光", "雨四光", "三光", "猪鹿蝶", "赤短", "青短", "花見で一杯", "月見で一杯", "タネ", "タン", "カス" };

static int yaku(u64 g, int *p) {
  int q[NY] = {0};
  int h = PC(g & HI), h4 = PC(g & HI4);
  if (h == 5) q[Y_GOKO] = 10;
  else if (h4 == 4) q[Y_SHIKO] = 8;
  else if (h == 4) q[Y_AME] = 7;
  else if (h4 == 3) q[Y_SANKO] = 5;
  if ((g & ISC) == ISC) q[Y_ISC] = 5;
  if ((g & AKA) == AKA) q[Y_AKA] = 5;
  if ((g & AO) == AO) q[Y_AO] = 5;
  if (SAKE && (g & CUP)) { if (g & CURT) q[Y_HANA] = 5; if (g & MOON) q[Y_TSUKI] = 5; }
  int t = PC(g & TA), s = PC(g & TN), k = PC(g & KA);
  if (t >= 5) q[Y_TANE] = t - 4;
  if (s >= 5) q[Y_TAN] = s - 4;
  if (k >= 10) q[Y_KASU] = k - 9;
  int r = 0; for (int i = 0; i < NY; i++) r += q[i];
  if (p) memcpy(p, q, sizeof q);
  return r;
}
static inline int raw(u64 g) {
  int r = 0, h = PC(g & HI);
  if (h >= 3) { int h4 = PC(g & HI4); r = h == 5 ? 10 : h4 == 4 ? 8 : h == 4 ? 7 : h4 == 3 ? 5 : 0; }
  if ((g & ISC) == ISC) r += 5;
  if ((g & AKA) == AKA) r += 5;
  if ((g & AO) == AO) r += 5;
  if (SAKE && (g & CUP)) { if (g & CURT) r += 5; if (g & MOON) r += 5; }
  int t = PC(g & TA), s = PC(g & TN), k = PC(g & KA);
  if (t >= 5) r += t - 4;
  if (s >= 5) r += s - 4;
  if (k >= 10) r += k - 9;
  return r;
}
static inline int payoff(int r, int oppkoi) {
  int p = r; if (SEVEN2 && r >= 7) p *= 2; if (KOI2 && oppkoi) p *= 2; return p;
}

typedef struct {
  u64 hand[2], cap[2], field;
  uint8_t st[24]; int sp;     /* 山札。st[sp..23] が残り */
  int turn; int base[2], koi[2];
} G;

static inline u64 mon(int c) { return 0xFULL << (c & ~3); }

/* ── ふつうの CPU の物差し ── 役ごとに「あと何枚か」を点数に直して足す */
static double W1 = .30, W2 = .10, W3 = .03, LAM = .4, PD = .55, SELF = .1;
static inline double prog(int miss) { return miss <= 0 ? 1 : miss == 1 ? W1 : miss == 2 ? W2 : miss == 3 ? W3 : 0; }
static inline double set3(u64 me, u64 op, u64 m) { return (op & m) ? 0 : 5 * prog(3 - PC(me & m)); }
static inline double cnt(int h, int o, int total, int need) {
  if (total - o < need) return 0;
  int m = need - h; if (m <= 0) return 1.0 - m;
  return m == 1 ? .5 : m == 2 ? .3 : m == 3 ? .17 : m == 4 ? .09 : m == 5 ? .05 : .05 - .008 * (m - 5);
}
static double ev(u64 me, u64 op) {
  double v = 0; int h4 = PC(me & HI4), o4 = PC(op & HI4);
  if (h4 >= 3) v += h4 == 4 ? ((me & RAIN) ? 10 : 8 + ((op & RAIN) ? 0 : .6)) : ((me & RAIN) ? 7 : 5) + (o4 ? 0 : 1.0) + ((me | op) & RAIN ? 0 : .7);
  else if (4 - o4 >= 3) v += 5 * prog(3 - h4) + ((me & RAIN) ? .3 : 0);
  v += set3(me, op, ISC) + set3(me, op, AKA) + set3(me, op, AO);
  if (SAKE && !(op & CUP)) {
    int c = (me & CUP) ? 1 : 0;
    if (!(op & CURT)) v += 5 * prog(2 - c - ((me & CURT) ? 1 : 0)) * ((c || (me & CURT)) ? 1 : 1);
    if (!(op & MOON)) v += 5 * prog(2 - c - ((me & MOON) ? 1 : 0));
  }
  v += cnt(PC(me & TA), PC(op & TA), 9, 5) + cnt(PC(me & TN), PC(op & TN), 10, 5) + cnt(PC(me & KA), PC(op & KA), 24, 10);
  return v;
}
/* 札 t をまとめて取ることの値打ち（自分がのびる＋相手のじゃま） */
static inline double gain(u64 me, u64 op, u64 t, double em, double eo) {
  return ev(me | t, op) - em + LAM * (eo - ev(op, me | t));
}

/* 手札から出す札と、合わせる場札を選ぶ。field に同じ月が 2 枚のときだけ *f に意味がある */
static int pickN(const G *g, int *f) {
  int p = g->turn; u64 me = g->cap[p], op = g->cap[p ^ 1], H = g->hand[p];
  double em = ev(me, op), eo = ev(op, me), best = -1e9; int bc = -1, bf = -1;
  u64 seen = me | op | g->field | H;
  for (u64 h = H; h; h &= h - 1) {
    int c = CTZ(h); u64 m = g->field & mon(c); double v; int ff = -1; int k = PC(m);
    if (k == 0) {
      int un = 4 - PC(seen & mon(c));
      double pd = un ? PD : 0, dg = 0;
      if (un) { u64 t = B(c); dg = gain(op, me, t, eo, em); }
      v = -.15 - pd * dg;
      u64 mate = H & mon(c) & ~B(c);
      if (mate) v += SELF * gain(me, op, B(c) | (mate & -mate), em, eo);
    } else if (k == 2) {
      int a = CTZ(m), b = CTZ(m & (m - 1));
      double va = gain(me, op, B(c) | B(a), em, eo), vb = gain(me, op, B(c) | B(b), em, eo);
      if (va >= vb) v = va, ff = a; else v = vb, ff = b;
    } else v = gain(me, op, B(c) | m, em, eo);
    if (v > best) best = v, bc = c, bf = ff;
  }
  *f = bf; return bc;
}
static int pickD(const G *g, int c) {   /* めくった札が 2 枚と合ったとき */
  int p = g->turn; u64 me = g->cap[p], op = g->cap[p ^ 1], m = g->field & mon(c);
  int a = CTZ(m), b = CTZ(m & (m - 1)); double em = ev(me, op), eo = ev(op, me);
  return gain(me, op, B(c) | B(a), em, eo) >= gain(me, op, B(c) | B(b), em, eo) ? a : b;
}
/* 相手 op が「あと1枚」で作れる役の数。じゃまされて作れないものは数えない */
static int reach1(u64 op, u64 me) {
  int n = 0, h4 = PC(op & HI4);
  if (h4 == 2 && PC(me & HI4) <= 1) n++;
  if (!(me & ISC) && PC(op & ISC) == 2) n++;
  if (!(me & AKA) && PC(op & AKA) == 2) n++;
  if (!(me & AO) && PC(op & AO) == 2) n++;
  if (SAKE && !(me & CUP)) {
    int c = (op & CUP) != 0;
    if (!(me & CURT) && c + ((op & CURT) != 0) == 1) n++;
    if (!(me & MOON) && c + ((op & MOON) != 0) == 1) n++;
  }
  if (PC(op & TA) == 4) n++;
  if (PC(op & TN) == 4) n++;
  if (PC(op & KA) == 9) n++;
  return n;
}
/* こいこいの決め方。KMIN 枚以上手札が残り、相手の危なさが KTH 以下で、点が KMAX 以下なら続ける */
static int KMIN = 1, KMAX = 6; static double KTH = 1.5;
static int koiN(const G *g, int kmin, double kth, int kmax) {
  int p = g->turn, r = raw(g->cap[p]);
  if (PC(g->hand[p]) < kmin || payoff(r, g->koi[p ^ 1]) > kmax) return 0;
  if (kth < 0) return reach1(g->cap[p ^ 1], g->cap[p]) <= (int)(-kth) - 1;   /* 人が使う目安 */
  return ev(g->cap[p ^ 1], g->cap[p]) <= kth;
}

static inline void put(G *g, int c, int f) {  /* 札 c を場に出す。合えば取る */
  u64 m = g->field & mon(c); int k = PC(m), p = g->turn;
  if (!k) { g->field |= B(c); return; }
  if (k == 2) m = B(f);
  g->field &= ~m; g->cap[p] |= m | B(c);
}

typedef struct { int kind; int kmin; double kth; int kmax; int nsim; } Pol;
/* kind 0: でたらめ 1: ふつう 2: 先読み（MC） */
static int mc_play(const G *g, const Pol *P, int *f);
static int mc_koi(const G *g, const Pol *P);
static int mc_draw(const G *g, int c, const Pol *P);

/* 1手番。戻り値: 0=続く, それ以外=turn の人の得点 */
static int step(G *g, const Pol *P) {
  int p = g->turn, f = -1, c;
  const Pol *q = &P[p];
  if (q->kind == 0) {
    int n = rn(PC(g->hand[p])); u64 h = g->hand[p]; while (n--) h &= h - 1; c = CTZ(h);
    u64 m = g->field & mon(c); if (PC(m) == 2) f = rn(2) ? CTZ(m) : CTZ(m & (m - 1));
  } else if (q->kind == 2) c = mc_play(g, q, &f);
  else c = pickN(g, &f);
  g->hand[p] &= ~B(c); put(g, c, f);
  int d = g->st[g->sp++]; u64 m = g->field & mon(d); f = -1;
  if (PC(m) == 2) {
    if (q->kind == 0) f = rn(2) ? CTZ(m) : CTZ(m & (m - 1));
    else if (q->kind == 2) f = mc_draw(g, d, q);
    else f = pickD(g, d);
  }
  put(g, d, f);
  int r = raw(g->cap[p]);
  if (r > g->base[p]) {
    int go = 0;
    if (g->hand[p]) go = q->kind == 0 ? rn(2) : q->kind == 2 ? mc_koi(g, q) : koiN(g, q->kmin, q->kth, q->kmax);
    if (!go) return payoff(r, g->koi[p ^ 1]);
    g->koi[p] = 1; g->base[p] = r;
  }
  g->turn ^= 1; return 0;
}
/* 決着まで。0 番の人から見た点を返す（流れは 0） */
static int run(G *g, const Pol *P) {
  while (g->hand[g->turn]) { int p = g->turn, r = step(g, P); if (r) return p ? -r : r; }
  return 0;
}
static int four(u64 h) { for (int m = 0; m < 12; m++) if (((h >> (4 * m)) & 15) == 15) return 1; return 0; }
static int pairs4(u64 h) { int n = 0; for (int m = 0; m < 12; m++) if (PC((h >> (4 * m)) & 15) == 2) n++; return n == 4; }
static void shuffle(uint8_t *d, int n) { for (int i = n - 1; i > 0; i--) { int j = rn(i + 1); uint8_t t = d[i]; d[i] = d[j]; d[j] = t; } }
/* 配る。手役や場の 4 枚そろいは配り直す（本体では手役は 6 点で終わり） */
static void deal(G *g, int dealer) {
  uint8_t d[48];
  do {
    for (int i = 0; i < 48; i++) d[i] = i;
    shuffle(d, 48); memset(g, 0, sizeof *g);
    for (int i = 0; i < 8; i++) { g->hand[0] |= B(d[i]); g->hand[1] |= B(d[8 + i]); g->field |= B(d[16 + i]); }
  } while (four(g->field) || four(g->hand[0]) || four(g->hand[1]) || pairs4(g->hand[0]) || pairs4(g->hand[1]));
  memcpy(g->st, d + 24, 24); g->turn = dealer;
}

/* ── 先読み ── 見えない札をでたらめに配り直して、ふつう同士で最後まで打つ */
static void redeal(const G *g, G *s, int hidden_draw) {
  int p = g->turn, o = p ^ 1, n = 0; uint8_t u[48];
  u64 seen = g->hand[p] | g->cap[0] | g->cap[1] | g->field; if (hidden_draw >= 0) seen |= B(hidden_draw);
  for (int c = 0; c < 48; c++) if (!(seen & B(c))) u[n++] = c;
  shuffle(u, n); *s = *g; int k = PC(g->hand[o]); s->hand[o] = 0;
  for (int i = 0; i < k; i++) s->hand[o] |= B(u[i]);
  s->sp = 24 - (n - k); memcpy(s->st + s->sp, u + k, n - k);
}
static inline Pol inner(void) { Pol q = { 1, KMIN, KTH, KMAX, 0 }; return q; }
/* 札を出したあと（山からめくるところ）から最後まで */
static int finish(G *s, int c, int f, const Pol *in) {
  int p = s->turn; const Pol PP[2] = { *in, *in };
  if (c >= 0) { s->hand[p] &= ~B(c); put(s, c, f); }
  int d = s->st[s->sp++]; int ff = -1; if (PC(s->field & mon(d)) == 2) ff = pickD(s, d);
  put(s, d, ff);
  int r = raw(s->cap[p]);
  if (r > s->base[p]) {
    if (!s->hand[p] || !koiN(s, in->kmin, in->kth, in->kmax)) return payoff(r, s->koi[p ^ 1]);
    s->koi[p] = 1; s->base[p] = r;
  }
  s->turn ^= 1; int v = run(s, PP); return p ? -v : v;
}
static int mc_play(const G *g, const Pol *P, int *f) {
  int cc[16], ff[16], n = 0; double sum[16] = {0}; Pol in = inner();
  for (u64 h = g->hand[g->turn]; h; h &= h - 1) {
    int c = CTZ(h); u64 m = g->field & mon(c);
    if (PC(m) == 2) { cc[n] = c; ff[n++] = CTZ(m); cc[n] = c; ff[n++] = CTZ(m & (m - 1)); }
    else { cc[n] = c; ff[n++] = -1; }
  }
  if (n > 1) for (int i = 0; i < P->nsim; i++) {
    G s; redeal(g, &s, -1);
    for (int j = 0; j < n; j++) { G t = s; sum[j] += finish(&t, cc[j], ff[j], &in); }
  }
  int b = 0; for (int j = 1; j < n; j++) if (sum[j] > sum[b]) b = j;
  *f = ff[b]; return cc[b];
}
static int mc_draw(const G *g, int d, const Pol *P) {
  u64 m = g->field & mon(d); int a[2] = { CTZ(m), CTZ(m & (m - 1)) }; double sum[2] = {0}; Pol in = inner(); const Pol PP[2] = { in, in };
  int p = g->turn;
  for (int i = 0; i < P->nsim; i++) {
    G s; redeal(g, &s, d);
    for (int j = 0; j < 2; j++) {
      G t = s; put(&t, d, a[j]); int r = raw(t.cap[p]);
      if (r > t.base[p]) {
        if (!t.hand[p] || !koiN(&t, KMIN, KTH, KMAX)) { sum[j] += payoff(r, t.koi[p ^ 1]); continue; }
        t.koi[p] = 1; t.base[p] = r;
      }
      t.turn ^= 1; int v = run(&t, PP); sum[j] += p ? -v : v;
    }
  }
  return sum[0] >= sum[1] ? a[0] : a[1];
}
/* こいこいしたときの平均点 */
static double koi_ev(const G *g, int nsim) {
  int p = g->turn, r = raw(g->cap[p]); double s = 0; Pol in = inner(); const Pol PP[2] = { in, in };
  for (int i = 0; i < nsim; i++) {
    G t; redeal(g, &t, -1); t.koi[p] = 1; t.base[p] = r; t.turn ^= 1; int v = run(&t, PP); s += p ? -v : v;
  }
  return s / nsim;
}
static int mc_koi(const G *g, const Pol *P) {
  int p = g->turn; return koi_ev(g, P->nsim * 3) > payoff(raw(g->cap[p]), g->koi[p ^ 1]);
}

/* ── 対戦 ── 同じ配りで席を入れ替えて 2 回ずつ打つ */
typedef struct { double n, w, l, d, s, ss; } Res;
static Res match(Pol a, Pol b, int pairsN) {
  Res r = {0};
  for (int i = 0; i < pairsN; i++) {
    G g; deal(&g, i & 1); double sum = 0;
    for (int k = 0; k < 2; k++) {
      G t = g; if (k) { u64 h = t.hand[0]; t.hand[0] = t.hand[1]; t.hand[1] = h; t.turn ^= 1; }
      Pol P[2] = { a, b }; int v = run(&t, P);
      r.n++; if (v > 0) r.w++; else if (v < 0) r.l++; else r.d++; sum += v;
    }
    r.s += sum; r.ss += sum * sum;
  }
  return r;
}
static void show(const char *nm, Res r) {
  double m = r.s / r.n, np = r.n / 2, se = sqrt((r.ss / np - 4 * m * m) / np) / 2;
  printf("%-34s 局 %.0f 勝 %.2f%% 負 %.2f%% 流 %.2f%% 平均 %+.3f点 ±%.3f\n", nm, r.n, 100 * r.w / r.n, 100 * r.l / r.n, 100 * r.d / r.n, m, 1.96 * se);
  fflush(stdout);
}
#include "main.h"
