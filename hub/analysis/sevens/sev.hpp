// 7並べの盤と打ちかた。A-K連結なし・ジョーカーなし・パス3回（4回目で失格）。CPUは public/play/sevens/index.html の写し。
// 札 = 半列 h(0..7) * 6 + 7からの遠さ d(0..5)。半列は「♠の6〜A」「♠の8〜K」… の8本。
#pragma once
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <cmath>
#include <random>
#include <vector>
#include <string>
#include <thread>
#include <atomic>
#include <mutex>
#include <algorithm>
#include <functional>
typedef std::mt19937 G; typedef unsigned char u8;
constexpr int C = 48, H = 8, OUT = 9, DUMP = 8, MAXPASS = 3;
static int ID[C];   // ゲーム画面での札の番号（同点のとき、小さい順に選ぶCPUがいる）
static bool CONNECT = false;   // 失格した人の札に、つなげて置けるか（このサイトは置けない）
static void init() { for (int h = 0; h < H; h++) for (int d = 0; d < 6; d++) ID[h * 6 + d] = h / 2 * 13 + (h & 1 ? 7 + d : 5 - d); }
struct St {
  u8 own[C], fr[H], n[4], ps[4], bs[4], fin[4], bst[4]; int nf, nb, np;
  bool alive(int p) const { return !bs[p] && n[p]; }
  bool can(int c) const { return fr[c / 6] == c % 6; }   // 列の先頭か（失格の札が先頭なら、その列はもう進まない）
  void adv(int h) { while (fr[h] < 6 && (own[h * 6 + fr[h]] == OUT || (CONNECT && own[h * 6 + fr[h]] == DUMP))) fr[h]++; }
  void place(int p, int c) { own[c] = OUT; adv(c / 6); if (!--n[p]) fin[nf++] = p; }
  void pass(int p) { if (++ps[p] <= MAXPASS) return; bs[p] = 1; bst[nb++] = p; n[p] = 0; for (int c = 0; c < C; c++) if (own[c] == p) own[c] = DUMP; if (CONNECT) for (int h = 0; h < H; h++) adv(h); }
  int next(int p) const { for (int k = 1; k <= np; k++) { int q = (p + k) % np; if (alive(q)) return q; } return -1; }
  int rank(int p) const { for (int i = 0; i < nf; i++) if (fin[i] == p) return i + 1; for (int i = 0; i < nb; i++) if (bst[i] == p) return nf + nb - i; return np; }
  int legal(int p, int *o) const { int k = 0; for (int h = 0; h < H; h++) if (fr[h] < 6 && own[h * 6 + fr[h]] == p) o[k++] = h * 6 + fr[h]; return k; }
  // その札の先に残る枚数（自分の札・ほかの人の札）。失格の札があればそこまで
  void behind(int p, int c, int &me, int &ot) const { me = ot = 0; for (int d = c % 6 + 1; d < 6; d++) { int o = own[c / 6 * 6 + d]; if (o == DUMP && !CONNECT) break; if (o >= 4) continue; o == p ? me++ : ot++; } }
};
static void deal(St &s, int np, G &g) { memset(&s, 0, sizeof s); s.np = np; int dk[52]; for (int i = 0; i < 52; i++) dk[i] = i; for (int i = 51; i > 0; i--) std::swap(dk[i], dk[g() % (i + 1)]); for (int i = 0; i < 52; i++) if (dk[i] < C) { s.own[dk[i]] = i % np; s.n[i % np]++; } }
// 打ちかた。戻り値は札、-1 はパス
struct Pol { int kind; double r = 0; int hold = 0; double th = 0; int mc = 0; int lo = 0, hi = 99; };   // lo〜hi: 止めてよい手札の枚数。th: 相手の得がこれより大きければ止める   // hold: 自分から止めてよい回数
enum { RANDOM, FAR_, EVAL, FUTSU, TSUYOI, MCRANDOM, MCFAR, RULE };
static int greedy(const St &s, int p, bool holds, const int *ord) {   // CPUの読みの中の打ちかた
  int b = -1, bo = 0, bd = 0; int mv[H], k = s.legal(p, mv); if (ord) std::sort(mv, mv + k, [&](int a, int c) { return ord[a] < ord[c]; });
  for (int i = 0; i < k; i++) { int me, ot; s.behind(p, mv[i], me, ot); int o = ot - me, d = mv[i] % 6; if (b < 0 || o < bo || (o == bo && d > bd)) b = mv[i], bo = o, bd = d; }
  if (b >= 0 && holds && s.ps[p] < MAXPASS - 1 && s.n[p] > 4 && bo >= 2) return -1; return b;
}
static int mcpick(const St &s, int p, int lv, int roll, int fixed, G &g) {
  int mv[H + 1], k = s.legal(p, mv); if (!k) return -1; if (lv >= 3 && s.ps[p] < MAXPASS) mv[k++] = -1; if (k == 1) return mv[0];
  int pool[C], m = 0; for (int c = 0; c < C; c++) if (s.own[c] < 4 && s.own[c] != p) pool[m++] = c;
  int N = fixed ? fixed : std::max(12, std::min(60, (int)std::floor(240. / k + .5))); double sum[H + 1] = {0}; int ord[C];
  for (int c = 0; c < C; c++) ord[c] = ID[c];
  for (int z = 0; z < N; z++) {
    for (int i = m - 1; i > 0; i--) std::swap(pool[i], pool[g() % (i + 1)]); St w = s; int t = 0; for (int q = 0; q < s.np; q++) if (q != p) for (int i = 0; i < s.n[q]; i++) { ord[pool[t]] = t; w.own[pool[t++]] = q; }
    for (int a = 0; a < k; a++) { St x = w; if (mv[a] < 0) x.pass(p); else x.place(p, mv[a]); for (int q = p; (q = x.next(q)) >= 0;) { int c; if (roll == 0) c = greedy(x, q, lv >= 3, ord); else { int l[H], j = x.legal(q, l); if (!j) c = -1; else if (roll == 1) c = l[g() % j]; else { int bd = -1, cnt = 0; c = -1; for (int i = 0; i < j; i++) if (l[i] % 6 > bd) bd = l[i] % 6, c = l[i], cnt = 1; else if (l[i] % 6 == bd && g() % ++cnt == 0) c = l[i]; } } if (c < 0) x.pass(q); else x.place(q, c); } sum[a] += x.rank(p); }
  }
  // 画面では候補が手札の番号順に並び、同点なら先のものを選ぶ
  int b = -1; for (int a = 0; a < k; a++) if (mv[a] >= 0 && (b < 0 || sum[a] < sum[b] - 1e-9 || (std::fabs(sum[a] - sum[b]) < 1e-9 && ID[mv[a]] < ID[mv[b]]))) b = a;
  if (mv[k - 1] < 0 && sum[k - 1] <= sum[b] - .05 * N && sum[k - 1] < sum[b] - 1e-9) return -1; return mv[b];
}
// 論文（石川・藤田 2018）の評価値法。r は手札の残っている相手の人数。r×自分−相手 がいちばん大きい札。0より小さければ止める
static int evalpick(const St &s, int p, const Pol &w, G &g, int used) {
  int mv[H], k = s.legal(p, mv); if (!k) return -1; if (s.n[p] == 1) return mv[0]; double r = w.r; if (r <= 0) { r = 0; for (int q = 0; q < s.np; q++) r += q != p && s.alive(q); }
  bool can = s.ps[p] < MAXPASS && used < w.hold && s.n[p] >= w.lo && s.n[p] <= w.hi; int b = -1, cnt = 0; double bs = 0;
  if (can && w.th == 0) {   // すべての列を自分が止めていて、パスがいちばん多く残っていれば、パス
    bool all = true; for (int h = 0; h < H; h++) if (s.fr[h] < 6 && s.own[h * 6 + s.fr[h]] != p && s.own[h * 6 + s.fr[h]] < 4) all = false; for (int q = 0; q < s.np; q++) if (q != p && s.alive(q) && s.ps[q] <= s.ps[p]) all = false; if (all) return -1; }
  for (int i = 0; i < k; i++) { int me, ot; s.behind(p, mv[i], me, ot); double v = r * me - ot; if (b < 0 || v > bs + 1e-9) b = mv[i], bs = v, cnt = 1; else if (std::fabs(v - bs) < 1e-9 && g() % ++cnt == 0) b = mv[i]; }
  return can && bs < -w.th ? -1 : b;
}
static int pick(const St &s, int p, const Pol &w, G &g, int used) {
  int mv[H], k; switch (w.kind) {
    case RANDOM: k = s.legal(p, mv); return k ? mv[g() % k] : -1;
    case FAR_: { k = s.legal(p, mv); int b = -1; for (int i = 0; i < k; i++) if (b < 0 || mv[i] % 6 > b % 6 || (mv[i] % 6 == b % 6 && ID[mv[i]] < ID[b])) b = mv[i]; return b; }
    case EVAL: return evalpick(s, p, w, g, used);
    case FUTSU: return mcpick(s, p, 2, 0, 0, g); case TSUYOI: return mcpick(s, p, 3, 0, 0, g);
    case MCRANDOM: return mcpick(s, p, 3, 1, w.mc, g); case MCFAR: return mcpick(s, p, 3, 2, w.mc, g); } return -1;
}
struct Res { int rank[4], held[4], stuck[4], nf, nb; };   // held: 出せるのにパスした回数
static Res play(St &s, const Pol *w, G &g) { Res r; memset(&r, 0, sizeof r); int p = 0; if (!s.alive(0)) p = s.next(0); while (p >= 0) { int c = pick(s, p, w[p], g, r.held[p]); if (c < 0) { int mv[H]; if (s.legal(p, mv)) r.held[p]++; else r.stuck[p]++; s.pass(p); } else s.place(p, c); p = s.next(p); } for (int q = 0; q < s.np; q++) r.rank[q] = s.rank(q); r.nf = s.nf; r.nb = s.nb; return r; }
static int TH() { return getenv("TH") ? atoi(getenv("TH")) : 4; }
template <class F> static void par(int jobs, F f) { std::atomic<int> nx{0}; std::vector<std::thread> t; for (int i = 0; i < TH(); i++) t.emplace_back([&] { for (int k; (k = nx++) < jobs;) f(k); }); for (auto &x : t) x.join(); }
