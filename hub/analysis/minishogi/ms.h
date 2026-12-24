/* 5五将棋（ミニ将棋）。先手=0 は下から上へ、後手=1 は上から下へ。
 * マスは 0..24（左上から右へ）。駒は 1歩 2銀 3金 4角 5飛 6王、成ると +8、後手の駒は +16。
 * 成れるのは相手の1段目だけ（入るとき・動くとき）。手は from | to<<5 | 成<<10、打つ手は from=25+種類。 */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#include <math.h>
typedef uint64_t u64;
enum { P = 1, S, GD, BI, RO, KI };
#define TY(p) ((p) & 7)
#define PR(p) ((p) & 8)
#define SD(p) ((p) >> 4)
typedef struct { uint8_t b[25]; int8_t h[2][6]; int8_t k[2]; int8_t t; u64 key; int sc; } Pos;   /* sc: 先手から見た駒の点 */
static u64 ZB[32][25], ZH[2][6][3], ZT;
static u64 rs = 88172645463325252ULL;
static inline u64 rnd(void) { rs ^= rs << 13; rs ^= rs >> 7; rs ^= rs << 17; return rs; }
static inline int rn(int n) { return (int)(((rnd() >> 32) * (u64)n) >> 32); }
static const int DR[8] = { -1, -1, -1, 0, 0, 1, 1, 1 }, DC[8] = { -1, 0, 1, -1, 1, -1, 0, 1 };   /* 先手から見た8方向 */
static int8_t RAY[25][8][5];
/* 1歩ずつ動ける向き（先手） */
static int STEP[16]; static int SLIDE[16];
static int VAL[16] = { 0, 100, 420, 520, 620, 820, 0, 0, 0, 480, 500, 0, 950, 1250, 0, 0 };
static int VH[6] = { 0, 130, 470, 570, 700, 930 };
static void init(void) {
  for (int s = 0; s < 25; s++) for (int d = 0; d < 8; d++) { int r = s / 5, c = s % 5, n = 0; for (;;) { r += DR[d]; c += DC[d]; if (r < 0 || r > 4 || c < 0 || c > 4) break; RAY[s][d][n++] = r * 5 + c; } RAY[s][d][n] = -1; }
  int gold = 1 | 2 | 4 | 8 | 16 | 64;
  STEP[P] = 2; STEP[S] = 1 | 2 | 4 | 32 | 128; STEP[GD] = gold; STEP[KI] = 255; STEP[P | 8] = STEP[S | 8] = gold;
  STEP[BI | 8] = 2 | 8 | 16 | 64; STEP[RO | 8] = 1 | 4 | 32 | 128;
  SLIDE[BI] = SLIDE[BI | 8] = 1 | 4 | 32 | 128; SLIDE[RO] = SLIDE[RO | 8] = 2 | 8 | 16 | 64;
  u64 o = rs; rs = 0x1234567890abcdefULL; for (int i = 0; i < 32; i++) for (int j = 0; j < 25; j++) ZB[i][j] = rnd();
  for (int i = 0; i < 2; i++) for (int j = 0; j < 6; j++) for (int k = 0; k < 3; k++) ZH[i][j][k] = k ? rnd() : 0; ZT = rnd(); rs = o;
}
static void refresh(Pos *p) {
  p->key = p->t ? ZT : 0; p->sc = 0;
  for (int s = 0; s < 25; s++) if (p->b[s]) { int x = p->b[s]; p->key ^= ZB[x][s]; p->sc += SD(x) ? -VAL[x & 15] : VAL[x & 15]; if (TY(x) == KI) p->k[SD(x)] = s; }
  for (int c = 0; c < 2; c++) for (int i = 1; i < 6; i++) { p->key ^= ZH[c][i][p->h[c][i]]; p->sc += (c ? -1 : 1) * VH[i] * p->h[c][i]; }
}
static void start(Pos *p) {
  memset(p, 0, sizeof *p);
  static const int top[5] = { RO, BI, S, GD, KI };
  for (int i = 0; i < 5; i++) { p->b[i] = top[i] | 16; p->b[24 - i] = top[i]; }
  p->b[9] = P | 16; p->b[15] = P; refresh(p);
}
/* マス s に、side の駒が利いているか */
static int att(const Pos *p, int s, int side) {
  for (int d = 0; d < 8; d++) {
    int bitn = side ? 1 << d : 1 << (7 - d);   /* s から d の向きに居る駒は、逆向きに動ければ届く */
    for (int i = 0, q; (q = RAY[s][d][i]) >= 0; i++) {
      int x = p->b[q]; if (!x) continue;
      if (SD(x) == side) { int t = x & 15; if (SLIDE[t] & bitn) return 1; if (i == 0 && (STEP[t] & bitn)) return 1; }
      break;
    }
  }
  return 0;
}
static inline int incheck(const Pos *p) { return att(p, p->k[p->t], p->t ^ 1); }
static void mk(Pos *p, int m) {
  int f = m & 31, t = (m >> 5) & 31, c = p->t;
#define PUT(x, s) (p->b[s] = (x), p->key ^= ZB[x][s], p->sc += SD(x) ? -VAL[(x) & 15] : VAL[(x) & 15])
#define DEL(s) do { int _x = p->b[s]; p->key ^= ZB[_x][s]; p->sc -= SD(_x) ? -VAL[_x & 15] : VAL[_x & 15]; p->b[s] = 0; } while (0)
  if (f >= 25) { int k = f - 25; p->key ^= ZH[c][k][p->h[c][k]]; p->h[c][k]--; p->key ^= ZH[c][k][p->h[c][k]]; p->sc -= (c ? -1 : 1) * VH[k]; PUT(k | c << 4, t); }
  else {
    int x = p->b[f], y = p->b[t]; DEL(f);
    if (y) { DEL(t); int k = TY(y); p->key ^= ZH[c][k][p->h[c][k]]; p->h[c][k]++; p->key ^= ZH[c][k][p->h[c][k]]; p->sc += (c ? -1 : 1) * VH[k]; }
    if (m >> 10) x |= 8;
    PUT(x, t); if (TY(x) == KI) p->k[c] = t;
  }
  p->t ^= 1; p->key ^= ZT;
}
/* 王手放置をふくむ手。cap=1 なら取る手と成る手だけ */
static int pseudo(const Pos *p, int *o, int cap) {
  int n = 0, c = p->t, last = c ? 4 : 0;
  for (int s = 0; s < 25; s++) {
    int x = p->b[s]; if (!x || SD(x) != c) continue; int t = x & 15;
    for (int d = 0; d < 8; d++) {
      int bd = c ? 1 << (7 - d) : 1 << d, sl = SLIDE[t] & bd; if (!sl && !(STEP[t] & bd)) continue;
      for (int i = 0, q; (q = RAY[s][d][i]) >= 0; i++) {
        int y = p->b[q]; if (y && SD(y) == c) break;
        int can = !PR(t) && t != GD && t != KI && (q / 5 == last || s / 5 == last);
        if (!cap || y || can) {
          if (can) o[n++] = s | q << 5 | 1 << 10;
          if (!(t == P && q / 5 == last) && (!cap || y)) o[n++] = s | q << 5;
        }
        if (y || !sl) break;
      }
    }
  }
  if (!cap) for (int k = 1; k < 6; k++) if (p->h[c][k]) for (int q = 0; q < 25; q++) if (!p->b[q]) {
    if (k == P) { if (q / 5 == last) continue; int ni = 0; for (int r = 0; r < 5; r++) if (p->b[r * 5 + q % 5] == (P | c << 4)) ni = 1; if (ni) continue; }
    o[n++] = (25 + k) | q << 5;
  }
  return n;
}
static int legal(const Pos *p, int *o);
static int ok(const Pos *p, int m) {
  Pos q = *p; mk(&q, m); if (att(&q, q.k[p->t], q.t)) return 0;
  if ((m & 31) == 25 + P && incheck(&q)) { int l[256]; int n = pseudo(&q, l, 0); for (int i = 0; i < n; i++) { Pos r = q; mk(&r, l[i]); if (!att(&r, r.k[q.t], r.t)) return 1; } return 0; }   /* 打ち歩詰め */
  return 1;
}
static int legal(const Pos *p, int *o) { int l[256], n = pseudo(p, l, 0), k = 0; for (int i = 0; i < n; i++) if (ok(p, l[i])) o[k++] = l[i]; return k; }
static u64 perft(const Pos *p, int d) { int l[256], n = legal(p, l); if (d == 1) return n; u64 s = 0; for (int i = 0; i < n; i++) { Pos q = *p; mk(&q, l[i]); s += perft(&q, d - 1); } return s; }

/* ── 探索 ── */
#define MATE 30000
typedef struct { u64 k; int16_t v; uint16_t m; int8_t d, f; } TT;
#define TTB 18
static TT *tt; static int his[2][1 << 11]; static u64 hist[1024]; static uint8_t hck[1024]; static int hn; static u64 nodes; static int REP = 1;   /* 1: 千日手は先手の負け 0: 引き分け */
static int kill1[64];
/* 玉のまわりの利きを足す、かんたんな形勢 */
static int WK = 22, WM = 0;
static int evalp(const Pos *p) {
  int v = p->sc;
  for (int c = 0; c < 2; c++) { int k = p->k[c], a = 0; for (int d = 0; d < 8; d++) { int q = RAY[k][d][0]; if (q >= 0 && att(p, q, c ^ 1)) a++; } v += (c ? 1 : -1) * WK * a * (a + 1) / 2; }
  return (p->t ? -v : v) + 20;
}
static int qs(const Pos *p, int al, int be, int d) {
  nodes++; int s = evalp(p); if (s >= be || d == 0) return s; if (s > al) al = s;
  int l[256], sc[256], n = pseudo(p, l, 1);
  for (int i = 0; i < n; i++) { int y = p->b[(l[i] >> 5) & 31]; sc[i] = (y ? VAL[y & 15] * 8 + 8000 : 0) - VAL[p->b[l[i] & 31] & 15] + (l[i] >> 10) * 3000; }
  for (int i = 0; i < n; i++) {
    int b = i; for (int j = i + 1; j < n; j++) if (sc[j] > sc[b]) b = j; int m = l[b]; l[b] = l[i]; sc[b] = sc[i];
    int y = p->b[(m >> 5) & 31]; if (y && TY(y) == KI) return MATE - 1;
    if (s + (y ? VAL[y & 15] + VH[TY(y)] : 0) + (m >> 10) * 700 + 150 < al) continue;
    Pos q = *p; mk(&q, m); if (att(&q, q.k[p->t], q.t)) continue;
    int v = -qs(&q, -be, -al, d - 1); if (v > al) { al = v; if (v >= be) return v; }
  }
  return al;
}
/* 同じ局面が前に出ていれば、そこで打ち切る（探索の中では2回目で判定） */
static int repval(const Pos *p) {
  for (int i = hn - 2; i >= 0; i -= 2) if (hist[i] == p->key) {
    int a = 1, b = 1; for (int j = i + 1; j <= hn; j++) { if ((hn - j) % 2 == 0) { if (!hck[j]) a = 0; } else if (!hck[j]) b = 0; }
    if (a) return MATE - 500;      /* 相手の王手の連続。手番側の勝ち */
    if (b) return -(MATE - 500);
    if (!REP) return 0; return p->t ? MATE - 600 : -(MATE - 600);
  }
  return -99999;
}
static int srch(const Pos *p, int d, int al, int be, int ply, int ext) {
  nodes++; hist[hn] = p->key; int ck = incheck(p); hck[hn] = ck;
  if (ply) { int r = repval(p); if (r != -99999) return r; }
  if (ck && ext < 6) d++, ext++;
  if (d <= 0) return qs(p, al, be, 6);
  TT *e = &tt[p->key >> (64 - TTB)]; int tm = 0;
  if (e->k == p->key) { tm = e->m; if (e->d >= d && ply) { int v = e->v; if (v > MATE - 200) v -= ply; else if (v < -MATE + 200) v += ply; if (e->f == 0 || (e->f == 1 && v >= be) || (e->f == 2 && v <= al)) return v; } }
  int l[256], sc[256], n = pseudo(p, l, 0), a0 = al, best = -MATE + ply, bm = 0, cnt = 0;
  for (int i = 0; i < n; i++) { int m = l[i], f = m & 31, y = p->b[(m >> 5) & 31]; sc[i] = m == tm ? 1 << 28 : y ? (1 << 26) + VAL[y & 15] * 8 - (f < 25 ? VAL[p->b[f] & 15] : 0) : (m >> 10) ? 1 << 25 : m == kill1[ply & 63] ? 1 << 24 : his[p->t][m & 2047]; }
  for (int i = 0; i < n; i++) {
    int b = i; for (int j = i + 1; j < n; j++) if (sc[j] > sc[b]) b = j; int m = l[b], ss = sc[b]; l[b] = l[i]; sc[b] = sc[i];
    if ((m & 31) == 25 + P) { if (!ok(p, m)) continue; }
    Pos q = *p; mk(&q, m); if (att(&q, q.k[p->t], q.t)) continue; cnt++;
    int v, r = (d >= 3 && cnt > 4 && ss < 1 << 24 && !ck) ? 1 + (cnt > 14) : 0; hn++;
    if (cnt == 1) v = -srch(&q, d - 1, -be, -al, ply + 1, ext);
    else { v = -srch(&q, d - 1 - r, -al - 1, -al, ply + 1, ext); if (v > al && (r || v < be)) v = -srch(&q, d - 1, -be, -al, ply + 1, ext); }
    hn--;
    if (v > best) { best = v; bm = m; if (v > al) { al = v; if (v >= be) { if (ss < 1 << 24) { kill1[ply & 63] = m; his[p->t][m & 2047] += d * d; if (his[p->t][m & 2047] > 1 << 20) for (int k = 0; k < 2048; k++) his[p->t][k] >>= 1; } break; } } }
  }
  int v = best; if (v > MATE - 200) v += ply; else if (v < -MATE + 200) v -= ply;
  /* 千日手がからんだ値は道すじで変わるので、置換表には入れない */
  if (abs(best) < MATE - 700 || abs(best) > MATE - 200) { e->k = p->key; e->v = v; e->m = bm; e->d = d; e->f = best >= be ? 1 : best <= a0 ? 2 : 0; }
  return best;
}
/* 深さ depth まで読んで手を返す。noise>0 なら根の手に少しゆらぎを入れる */
static int rootv;
static int think(const Pos *p, int depth, int noise) {
  int l[256], n = legal(p, l); if (!n) return 0; int bm = l[0];
  memset(his, 0, sizeof his);
  for (int d = 1; d <= depth; d++) {
    int al = -MATE, b = 0;
    for (int i = 0; i < n; i++) { int j = i; if (d > 1 && i == 0) for (int k = 0; k < n; k++) if (l[k] == bm) j = k; int t = l[i]; l[i] = l[j]; l[j] = t;
      Pos q = *p; mk(&q, l[i]); hist[hn] = p->key; hck[hn] = incheck(p); hn++;
      int v = -srch(&q, d - 1, -MATE, -(al - noise), 1, 0); hn--;
      if (noise && abs(v) < MATE - 700) v += rn(noise + 1); if (v > al || !b) al = v, b = l[i]; }
    bm = b; rootv = al; if (abs(al) > MATE - 200) break;
  }
  return bm;
}
/* 千日手（4回目）の判定。0:まだ 1:先手勝ち 2:後手勝ち 3:引き分け */
static int rep4(void) {
  int c = 0, f = -1; for (int i = 0; i <= hn; i++) if (hist[i] == hist[hn]) { if (++c == 1) f = i; }
  if (c < 4) return 0; int t = 0; (void)t;
  int a = 1, b = 1; for (int j = f + 1; j <= hn; j++) { if ((hn - j) % 2 == 0) { if (!hck[j]) a = 0; } else if (!hck[j]) b = 0; }
  int side = hn & 1;              /* いま指す番の人（0手目が先手） */
  if (a) return side ? 2 : 1; if (b) return side ? 1 : 2;
  return REP ? 2 : 3;
}
