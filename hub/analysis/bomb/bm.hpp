// BOMB の進行（元: bomb-game/src/store/gameStore.ts の CPU対戦）と、CPUの打ち方
#pragma once
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <cmath>
#include <vector>
#include <array>
#include <random>
#include <future>
#include <algorithm>
#include <string>
#include <map>
using namespace std;
static thread_local mt19937_64 rng(1);
inline double U() { return (rng() >> 11) * 0x1p-53; }
inline int R(int n) { return int(U() * n); }
struct G { int n, f[6], b[6], F[6], B[6], w[6]; bool out[6]; int st[6][4], c[6]; int bid, who; bool fold[6], bade[6]; int tot() const { int t = 0; for (int i = 0; i < n; i++) t += c[i]; return t; } int hand(int p) const { return f[p] + b[p]; } int own(int p) const { return F[p] + B[p]; } int bpos(int p) const { for (int i = 0; i < c[p]; i++) if (st[p][i]) return i + 1; return 0; } };
// 打ち方。place: 札を置く段。-1りんご -2爆弾 n宣言（open=宣言してよいか）。bid: 0降りる n宣言。flip: めくる相手
struct Pol { virtual int place(const G&, int p, bool open) = 0; virtual int bid(const G&, int p) = 0; virtual int flip(const G&, int p, const int* left) = 0; virtual ~Pol() {} };
inline int smallest(const G& g, int p, const int* left) { int b = -1; for (int i = 0; i < g.n; i++) if (i != p && left[i] && (b < 0 || left[i] < left[b])) b = i; return b; }
// 元のCPU。0=かんたん 1=ふつう 2=むずかしい
struct Old : Pol { int d; Old(int d) : d(d) {}
  int place(const G& g, int p, bool open) override { if (open && U() < (d == 2 ? .5 : d == 1 ? .35 : .2)) return 1; if (!g.b[p]) return -1; if (!g.f[p]) return -2; if (d == 0) return U() < .4 ? -2 : -1; if (d == 1) return U() < .25 ? -2 : -1; if (g.f[p] >= 2 && U() < .75) return -1; if (g.hand(p) >= 3 && U() < .2) return -2; return -1; }
  int bid(const G& g, int p) override { int T = g.tot(), cur = g.bid; if (cur >= T) return 0; if (g.who < 0) return cur + 1; if (d == 0) { if (U() < .6) return 0; int a = cur + 1 + R(2); return a > T ? 0 : a; } int s = g.c[p] - (g.bpos(p) > 0), o = T - g.c[p]; if (d == 1) { if (s + int(o * .4) <= cur || U() < .35) return 0; return cur + 1; } int m = s + int(o * .6); return m <= cur ? 0 : min({cur + 1 + R(2), m, T}); }
  int flip(const G& g, int p, const int* left) override { if (d) return smallest(g, p, left); int s = 0; for (int i = 0; i < g.n; i++) if (i != p) s += left[i]; int k = R(s); for (int i = 0; i < g.n; i++) if (i != p) { if (k < left[i]) return i; k -= left[i]; } return -1; } };
// 学習した表で打つCPU（learn.cpp が作る）。表の目印は、その人に見えていることだけから作る
#include <unordered_map>
const int NA = 7;  // 0=りんご 1=爆弾 2=降りる 3..6=今の宣言+1..+4
inline uint64_t key(const G& g, int p, bool bidding) {
  int al = 0, lf = 0, mw = 0; for (int i = 0; i < g.n; i++) if (!g.out[i]) al++, mw = max(mw, i == p ? 0 : g.w[i]), lf += i != p && !g.fold[i];
  int T = g.tot(); uint64_t k = bidding; auto put = [&](int v, int m) { k = k * m + min(v, m - 1); };
  bool duo = al == 2; int oc = 0; if (duo) for (int i = 0; i < g.n; i++) if (i != p && !g.out[i]) oc = g.own(i);  // 勝ち点と相手の残り枚数は、2人のときだけ見る
  put(al, 7); put(duo ? g.w[p] : 0, 2); put(duo ? mw : 0, 2); put(oc, 5);
  put(g.F[p] + g.B[p], 5); put(g.f[p], 4); put(g.b[p], 2); put(g.c[p], 5); put(g.bpos(p), 5); put(T, 25); if (bidding) { put(g.bid, 13); put(g.who < 0 ? 0 : g.c[g.who], 5); put(lf, 6); put(g.bade[p], 2); } return k; }
inline int legal(const G& g, int p, bool bidding, bool open, bool* l) { int T = g.tot(); for (int a = 0; a < NA; a++) l[a] = false; if (!bidding) l[0] = g.f[p], l[1] = g.b[p]; else l[2] = g.who >= 0; if (bidding || open) for (int a = 3; a < NA; a++) l[a] = g.bid + a - 2 <= T; int k = 0; for (int a = 0; a < NA; a++) k += l[a]; return k; }
// めくる順: 自分で宣言した人の山 → めくりかけの山 → 枚数の少ない山
inline int flipOrder(const G& g, int p, const int* left) { int b = -1; double bs = 1e9; for (int i = 0; i < g.n; i++) if (i != p && left[i]) { double v = (g.bade[i] ? 0 : 100) + (left[i] < g.c[i] ? 10 : 0) + left[i]; if (v < bs) bs = v, b = i; } return b; }
typedef unordered_map<uint64_t, array<float, NA>> Tab;
struct Tbl : Pol { const Tab* t; long miss = 0, all = 0; Tbl(const Tab* t) : t(t) {}
  int act(const G& g, int p, bool bidding, bool open) { bool l[NA]; legal(g, p, bidding, open, l); auto it = t->find(key(g, p, bidding)); all++; if (it == t->end()) { miss++; int s = g.bpos(p) ? g.c[p] - g.bpos(p) : g.c[p]; if (bidding) return g.who < 0 ? max(1, s) : g.bid < s + (g.bpos(p) ? 0 : 1) ? g.bid + 1 : 0; if (open && g.c[p] >= 2) return max(1, s); return l[0] ? -1 : -2; }
    double s = 0; for (int a = 0; a < NA; a++) if (l[a]) s += it->second[a]; double u = U() * s; int c = -1; for (int a = 0; a < NA; a++) if (l[a]) { c = a; if ((u -= it->second[a]) < 0) break; } return c == 0 ? -1 : c == 1 ? -2 : c == 2 ? 0 : g.bid + c - 2; }
  int place(const G& g, int p, bool open) override { return act(g, p, false, open); } int bid(const G& g, int p) override { return act(g, p, true, true); } int flip(const G& g, int p, const int* l) override { return flipOrder(g, p, l); } };
// 表のファイル（目印と割合）を読む
inline Tab load(const char* f) { Tab t; FILE* h = fopen(f, "r"); uint64_t k; while (fscanf(h, "%lu", &k) == 1) { auto& a = t[k]; for (float& x : a) if (fscanf(h, "%f", &x) != 1) exit(1); } fclose(h); return t; }
struct Log { double rounds = 0, fails = 0, tries[7] = {}, sucs[7] = {}, elim = 0, own = 0; };
// 1試合。勝った席を返す
template <class F> int playLog(int n, Pol** P, int start, Log* L, F onRound) {
  G g; memset(&g, 0, sizeof g); g.n = n; for (int i = 0; i < n; i++) g.F[i] = 3, g.B[i] = 1; int s = start;
  auto nxt = [&](int p, auto ok) { for (int i = 1; i <= n; i++) { int q = (p + i) % n; if (!g.out[q] && ok(q)) return q; } return -1; };
  while (true) { onRound(g, s);
    for (int i = 0; i < n; i++) g.f[i] = g.F[i], g.b[i] = g.B[i], g.c[i] = 0, g.fold[i] = g.bade[i] = false; g.bid = 0; g.who = -1; int p = s;
    while (true) { bool open = true; for (int i = 0; i < n; i++) if (!g.out[i] && !g.c[i]) open = false; int a = P[p]->place(g, p, open); if (a > 0) { g.bid = a; g.who = p; g.bade[p] = true; break; } g.st[p][g.c[p]++] = a == -2; (a == -2 ? g.b : g.f)[p]--; int q = nxt(p, [&](int x) { return g.hand(x) > 0; }); if (q < 0) { p = nxt(n - 1, [](int) { return true; }); break; } p = q; }
    if (g.who >= 0) p = nxt(p, [](int) { return true; }); int T = g.tot();
    while (g.bid < T) { if (g.who == p) break; int a = P[p]->bid(g, p); if (a > 0) { g.bid = a; g.who = p; g.bade[p] = true; } else g.fold[p] = true; p = nxt(p, [&](int x) { return !g.fold[x]; }); }
    p = g.who; int left[6]; memcpy(left, g.c, sizeof left); bool bomb = false, mine = false; for (int k = 0; k < g.bid && !bomb; k++) { int q = left[p] ? p : P[p]->flip(g, p, left); bomb = g.st[q][--left[q]]; mine = q == p; }
    if (L) { L->rounds++; L->fails += bomb; L->own += bomb && mine; L->tries[min(g.bid, 6)]++; L->sucs[min(g.bid, 6)] += !bomb; }
    s = p; if (!bomb) { if (++g.w[p] == 2) return p; continue; }
    if (R(g.own(p)) < g.B[p]) g.B[p]--; else g.F[p]--; if (!g.own(p)) { g.out[p] = true; if (L) L->elim++; int k = 0, l = -1; for (int i = 0; i < n; i++) if (!g.out[i]) k++, l = i; if (k == 1) return l; s = nxt(p, [](int) { return true; }); }
  }
}
inline int play(int n, Pol** P, int start, Log* L = nullptr) { return playLog(n, P, start, L, [](const G&, int) {}); }
// 1人だけ A、のこりは B のときの A の優勝率（席と最初の人は順にずらす）
inline double rate(Pol& A, Pol& B, int n, int M) { int w = 0; Pol* P[6]; for (int i = 0; i < M; i++) { int me = i % n; for (int k = 0; k < n; k++) P[k] = k == me ? &A : &B; w += play(n, P, (i / n) % n) == me; } return double(w) / M; }
