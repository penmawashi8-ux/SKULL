// ページワンのルールと打ちかた。CPU は Card/page-one/src/lib/cpuAI.ts の写し。
// 札の番号: マーク*13 + 強さ(0=2 … 11=K, 12=A)、52=ジョーカー
#pragma once
#include <bits/stdc++.h>
#include <thread>
#include <mutex>
using namespace std; typedef uint64_t U;
struct G { U s; G(U x) { s = x; s = n(); s ^= n() << 1; n(); s = n(); } U n() { U z = (s += 0x9E3779B97F4A7C15ull); z = (z ^ z >> 30) * 0xBF58476D1CE4E5B9ull; z = (z ^ z >> 27) * 0x94D049BB133111EBull; return z ^ z >> 31; } int r(int k) { return (U)(uint32_t)n() * k >> 32; } };
const int JK = 52; const U J1 = 1ull << JK, SM = 8191; inline U sm(int s) { return SM << 13 * s; } inline int pc(U x) { return __builtin_popcountll(x); } inline int lo(U x) { return __builtin_ctzll(x); } inline int hi(U x) { return 63 - __builtin_clzll(x); }
struct Rule { int n = 4, deal = 4; bool ban = false, one = false; int jk = 1; } RU; // ban: ジョーカー上がり禁止  one: 出せないとき1枚だけ引いて、だめならパス
struct St {
  int n, turn, lead, cnt, suit, bestc, bestp; U h[4]; uint8_t pile[53]; int np; U dis, tr; // tr: いまの場に出た札
  uint8_t vd[4]; // vd: そのマークを1枚も持っていないと、みんなに分かっている（ビット）
  int win, tricks, dr[4];
  void shuf(U m, G &g) { np = 0; while (m) { int c = lo(m); m &= m - 1; int j = g.r(np + 1); pile[np] = pile[j]; pile[j] = c; np++; } }
  void init(G &g, int ld) { n = RU.n; U all = (1ull << 52) - 1; if (RU.jk) all |= J1; shuf(all, g); dis = tr = 0; for (int p = 0; p < 4; p++) { h[p] = 0; vd[p] = 0; dr[p] = 0; } for (int i = 0; i < RU.deal; i++) for (int p = 0; p < n; p++) h[p] |= 1ull << pile[--np]; lead = turn = ld; cnt = 0; suit = -1; bestc = -1; bestp = -1; win = -1; tricks = 0; }
  U legal(int p) const { return cnt == 0 ? h[p] : h[p] & (sm(suit) | J1); }
  int draw(int p, G &g) { if (!np) { if (!dis) return -1; shuf(dis, g); dis = 0; } int c = pile[--np]; h[p] |= 1ull << c; dr[p]++; return c; }
  // 手番の人が出せるようになるまで引く。戻り値: 出せるか
  bool need(G &g) { int p = turn; if (legal(p)) return true; int k = 0; while (!legal(p)) { if (RU.one && k == 1) break; if (draw(p, g) < 0) break; k++; } if (k > 1 || !legal(p)) vd[p] = 0; vd[p] |= 1 << suit; return legal(p) != 0; }
  void after(G &g) { // 次の人へ、または場の決着
    if (cnt < n) { turn = (turn + 1) % n; return; }
    dis |= tr; tr = 0; tricks++; int w = bestp < 0 ? lead : bestp; for (int p = 0; p < n; p++) if (!h[p]) { if (RU.ban) { draw(p, g); draw(p, g); vd[p] = 0; } }
    lead = turn = w; cnt = 0; suit = -1; bestc = -1; bestp = -1; }
  void play(int c, int decl, G &g) { int p = turn; h[p] ^= 1ull << c; tr |= 1ull << c;
    if (!cnt) suit = c == JK ? decl : c / 13;
    if (c == JK) { if (bestc != 99) bestc = 99, bestp = p; } else if (bestc < c % 13) bestc = c % 13, bestp = p;
    cnt++; if (!h[p] && !(RU.ban && c == JK)) { win = p; return; } after(g); }
  void pass(G &g) { cnt++; after(g); }
};
struct Mv { int c, s; };
enum { CPU, PAR, MC, RND };
struct Pol { int k = CPU;
  // 親: 0 いちばん強い 1 いちばん弱い 2 いちばん多いマークの強い札 3 いちばん多いマークの弱い札 4 いちばん少ないマークの強い札 5 弱い札 6 点数  7 「自分の枚数＋引いた人の数×d」がいちばん多いマークの強い札
  int ld = 6; int jl = 0;      // jl: 親で、手札がこの枚数以下ならジョーカーを出す
  int fo = 0;                  // 追う: 0 勝てるいちばん弱い札 1 いつも弱い札 2 勝てるならいちばん強い札 3 いちばん強い札
  int jf = 0;                  // 同じマークがあっても、手札がこの枚数以下ならジョーカーで勝ちに行く
  int hold = 99;               // A・K は手札がこの枚数以下のときだけ勝負に使う（ほかに出せる札があるとき）
  bool vo = true;              // 相手が持っていないマークをねらう
  double a = 1, b = .6, d = .35, e = 2; // 点数の重み
  int two = 0;                 // 親で残り2枚: 0 点数のまま 1 強い札 2 弱い札
  int nd = 0, base = 1, cut = 8; };
inline int cnts(U h, int s) { return pc(h & sm(s)); }
inline int most(U h) { int b = 0; for (int s = 0; s < 4; s++) { static const int O[4] = {0, 1, 2, 3}; if (cnts(h, O[s]) > cnts(h, b)) b = O[s]; } return b; }
inline int strong(U x) { int b = -1; for (U m = x; m; m &= m - 1) { int c = lo(m); if (b < 0 || (c == JK ? 99 : c % 13) > (b == JK ? 99 : b % 13)) b = c; } return b; }
inline int weak(U x) { int b = -1; for (U m = x; m; m &= m - 1) { int c = lo(m); if (b < 0 || (c == JK ? 99 : c % 13) < (b == JK ? 99 : b % 13)) b = c; } return b; }
inline Pol osu() { Pol p; p.k = PAR; p.ld = 7; p.d = 1; p.jl = p.jf = 2; return p; } // おすすめ
inline Pol OSU = osu();
Mv mc(const St &s, const Pol &P, G &g);
inline int declare(const St &s, const Pol &P, U rest) { int p = s.turn; if (P.k == CPU || !P.vo) return most(rest); double bv = -1e9; int b = 0; for (int x = 0; x < 4; x++) { double v = (P.ld == 7 ? 1 : P.b) * cnts(rest, x); for (int q = 0; q < s.n; q++) if (q != p && s.vd[q] >> x & 1) v += P.d * (pc(s.h[q]) <= 2 ? 1.6 : 1); if (v > bv) bv = v, b = x; } return b; }
inline Mv choose(const St &s, const Pol &P, G &g) {
  int p = s.turn; U h = s.h[p], L = s.legal(p); int n = pc(h);
  if (P.k == MC) return mc(s, P, g);
  if (P.k == RND) { int k = g.r(pc(L)); while (k--) L &= L - 1; return {lo(L), g.r(4)}; }
  if (n == 1) return {lo(h), 0};
  if (!s.cnt) { // 親
    if (P.k == CPU) { int c = n == 2 && (h & ~J1) ? weak(h & ~J1) : strong(h); return {c, c == JK ? most(h ^ J1) : 0}; }
    U q = h & ~J1; if (h & J1 && (n <= P.jl || !q)) return {JK, declare(s, P, q)};
    if (n == 2 && P.two && !(h & J1)) return {P.two == 1 ? strong(q) : weak(q), 0};
    if (P.ld == 0) return {strong(q), 0}; if (P.ld == 1) return {weak(q), 0};
    if (P.ld < 6) { int b = -1; for (int x = 0; x < 4; x++) if (cnts(q, x)) { if (b < 0) { b = x; continue; } int u = cnts(q, x), v = cnts(q, b); int su = hi(q & sm(x)) % 13, sv = hi(q & sm(b)) % 13; if (P.ld < 4 ? (u > v || (u == v && su > sv)) : (u < v || (u == v && su > sv))) b = x; } U m = q & sm(b); return {P.ld % 2 ? lo(m) : hi(m), 0}; }
    if (P.ld == 7) { double bv = -1; int b = 0; for (int x = 0; x < 4; x++) if (cnts(q, x)) { double v = cnts(q, x); for (int o = 0; o < s.n; o++) if (o != p && P.vo) v += P.d * (s.vd[o] >> x & 1); v += (hi(q & sm(x)) % 13) / 100.; if (v > bv) bv = v, b = x; } return {hi(q & sm(b)), 0}; }
    double bv = -1e9; int bc = -1; for (U m = q; m; m &= m - 1) { int c = lo(m), x = c / 13; double v = P.a * pow((c % 13 + 1) / 13., P.e) + P.b * (cnts(q, x) - 1); if (P.vo) for (int o = 0; o < s.n; o++) if (o != p && s.vd[o] >> x & 1) v += P.d * (pc(s.h[o]) <= 2 ? 1.6 : 1); if (v > bv) bv = v, bc = c; } return {bc, 0}; }
  U m = L & ~J1; if (!m) return {JK, 0};
  if (P.k == CPU) { U w = 0; for (U t = m; t; t &= t - 1) if (lo(t) % 13 > s.bestc) w |= t & -t; return {w ? lo(w) : lo(m), 0}; }
  if (h & J1 && n <= P.jf && s.bestc < 99) { // ジョーカーなしでも最後に勝てるなら使わない
    if (!(s.cnt == s.n - 1 && hi(m) % 13 > s.bestc)) return {JK, 0}; }
  U w = 0; for (U t = m; t; t &= t - 1) if (lo(t) % 13 > s.bestc) w |= t & -t;
  if (n > P.hold) { U low = 0; for (U t = m; t; t &= t - 1) if (lo(t) % 13 < 11) low |= t & -t; if (low) { m = low; w &= low; } }
  if (P.fo == 1 || !w) return {P.fo == 3 ? hi(m) : lo(m), 0};
  if (P.fo == 0 || s.cnt == s.n - 1) return {lo(w), 0}; return {hi(w), 0}; }
inline void run(St &s, const Pol *P, G &g, int cut = 3000) { while (s.win < 0 && s.tricks < cut) { if (!s.need(g)) { s.pass(g); continue; } Mv m = choose(s, P[s.turn], g); s.play(m.c, m.s, g); } }
// 相手の手札を想像して、最後まで打ってみる。相手の手札は「持っていないと分かっているマーク」だけを守って配り直す
inline Mv mc(const St &s, const Pol &P, G &g) {
  int p = s.turn; U h = s.h[p], L = s.legal(p); if (pc(h) == 1) return {lo(h), 0}; vector<Mv> a; for (U m = L; m; m &= m - 1) { int c = lo(m); if (c == JK && !s.cnt) { for (int x = 0; x < 4; x++) a.push_back({c, x}); } else a.push_back({c, 0}); }
  if (a.size() == 1) return a[0]; vector<double> sc(a.size(), 0); Pol R[4]; for (auto &x : R) x = P.base == 1 ? OSU : Pol{CPU};
  U un = 0; for (int i = 0; i < s.np; i++) un |= 1ull << s.pile[i]; for (int q = 0; q < s.n; q++) if (q != p) un |= s.h[q];
  for (int d = 0; d < P.nd; d++) { St t0 = s; uint8_t v[53]; int k = 0; for (U m = un; m; m &= m - 1) { int c = lo(m), j = g.r(k + 1); v[k] = v[j]; v[j] = c; k++; }
    for (int q = 0; q < s.n; q++) if (q != p) { int need = pc(s.h[q]); t0.h[q] = 0; for (int i = 0; i < k && need; i++) { int c = v[i]; if (c == JK ? s.vd[q] != 0 && false : s.vd[q] >> (c / 13) & 1) continue; t0.h[q] |= 1ull << c; v[i] = v[--k]; i--; need--; } while (need && k) { t0.h[q] |= 1ull << v[--k]; need--; } }
    U rest = 0; for (int i = 0; i < k; i++) rest |= 1ull << v[i]; t0.shuf(rest, g); U sd = g.n();
    for (size_t i = 0; i < a.size(); i++) { St t = t0; G z(sd); t.play(a[i].c, a[i].s, z); run(t, R, z, s.tricks + P.cut); if (t.win >= 0) sc[i] += t.win == p; else { double x = 0, y = 0; for (int q = 0; q < t.n; q++) { double e = 1. / pow(pc(t.h[q]) + .5, 1.3); y += e; if (q == p) x = e; } sc[i] += x / y; } } }
  return a[max_element(sc.begin(), sc.end()) - sc.begin()]; }
struct Acc { double n = 0, w = 0, p = 0, p2 = 0, tr = 0, d = 0, un = 0; void add(const St &s, int me) { if (s.win < 0) { un++; return; } int o = 0; for (int q = 0; q < s.n; q++) o += pc(s.h[q]); double x = s.win == me ? o : -pc(s.h[me]); n++; w += s.win == me; p += x; p2 += x * x; tr += s.tricks + (s.cnt > 0); d += s.dr[me]; } void mg(const Acc &b) { n += b.n; w += b.w; p += b.p; p2 += b.p2; tr += b.tr; d += b.d; un += b.un; } double W() const { return 100 * w / n; } double se() const { double x = w / n; return 100 * sqrt(x * (1 - x) / n); } double M() const { return p / n; } double ms() const { return sqrt((p2 / n - M() * M()) / n); } };
template <class F> void par_(int n, F f) { int T = getenv("TH") ? atoi(getenv("TH")) : 4; atomic<int> i{0}; vector<thread> t; for (int k = 0; k < T; k++) t.emplace_back([&] { for (int j; (j = i++) < n;) f(j); }); for (auto &x : t) x.join(); }
// 自分は席0。親（最初に出す人）は毎回くじ引き
inline Acc match(Pol me, Pol o, long N, U sd = 1) { Acc z; mutex mu; par_(64, [&](int k) { G g(sd * 1000 + k); Acc t; Pol P[4] = {me, o, o, o}; for (long i = 0; i < N / 64; i++) { St s; s.init(g, g.r(RU.n)); run(s, P, g); t.add(s, 0); } lock_guard<mutex> l(mu); z.mg(t); }); return z; }
