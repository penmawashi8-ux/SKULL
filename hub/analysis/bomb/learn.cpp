// 1ラウンドの打ち方を、自分どうしの対戦で学ぶ（MCCFR、外部サンプリング）。 learn 人数 秒 種 > 表
// 1ラウンドのもうけは「優勝の見込み」の増え方。見込みは 枚数・勝ち点・次に始める人の重みの比で見つもる
#define LIB
#include "duel.cpp"  // 2人になったあとの見込みは、厳密に解いた値を使う
#include "bm.hpp"
#include <chrono>
const double CUT = 2e-6;  // これより使わない目印は捨てる
int me;
const double LOSS[5] = {0, 1.0, .85, .75, .6}; bool SIMPLE = false;
double CARD[7][5], WIN[7], LEAD[7];  // 残り人数ごとの、枚数・勝ち点・始める人の重み（fit.cpp の出力 out_value.txt）
double hope(const G& g, int who, int dw, int dc) {
  int al = 0, sd = -1, idx[2] = {}; for (int i = 0; i < g.n; i++) if (!g.out[i]) { int w = g.w[i] + (i == who ? dw : 0), c = g.own(i) - (i == who ? dc : 0); if (w == 2) return i == me ? 1 : 0; if (c) { if (al < 2) idx[al] = i; al++; } }
  if (al == 1) return idx[0] == me; for (int i = 0; i < g.n && sd < 0; i++) { int q = (who + i) % g.n; if (!g.out[q] && g.own(q) - (q == who ? dc : 0) > 0) sd = q; }
  if (al == 2) { St t; for (int k = 0; k < 2; k++) t.n[k] = g.own(idx[k]) - (idx[k] == who ? dc : 0), t.w[k] = g.w[idx[k]] + (idx[k] == who ? dw : 0); t.s = sd == idx[1]; double v = mean(t); return me == idx[0] ? v : me == idx[1] ? 1 - v : 0; }
  double s = 0, m = 0; for (int i = 0; i < g.n; i++) if (!g.out[i]) { int w = g.w[i] + (i == who ? dw : 0), c = g.own(i) - (i == who ? dc : 0); double x = CARD[al][c] * (w ? WIN[al] : 1) * (i == sd ? LEAD[al] : 1); s += x; if (i == me) m = x; } return m / s; }
struct N { float r[NA] = {}, s[NA] = {}; }; unordered_map<uint64_t, N> T; double wt = 1; 
int nx(const G& g, int p, int mode) { for (int i = 1; i <= g.n; i++) { int q = (p + i) % g.n; if (g.out[q]) continue; if (mode == 0 && !g.hand(q)) continue; if (mode == 1 && g.fold[q]) continue; return q; } return -1; }
double leaf(const G& g) { int p = g.who, left[6]; memcpy(left, g.c, sizeof left); bool bomb = false; for (int k = 0; k < g.bid && !bomb; k++) { int q = left[p] ? p : flipOrder(g, p, left); bomb = g.st[q][--left[q]]; } if (SIMPLE) { int al = 0; for (int i = 0; i < g.n; i++) al += !g.out[i]; double v = bomb ? -LOSS[g.own(p)] : 1; return p == me ? v : -v / (al - 1); } return hope(g, p, !bomb, bomb); }
double rec(const G& g, int p, bool bidding) {
  if (bidding && g.who >= 0 && (g.bid >= g.tot() || p == g.who)) return leaf(g);
  bool open = true, l[NA]; for (int i = 0; i < g.n; i++) if (!g.out[i] && !g.c[i]) open = false; int L = legal(g, p, bidding, open, l);
  auto go = [&](int a) { G h = g; if (a < 2) { h.st[p][h.c[p]++] = a; (a ? h.b : h.f)[p]--; int q = nx(h, p, 0); return q < 0 ? rec(h, nx(h, g.n - 1, 2), true) : rec(h, q, false); } if (a == 2) { h.fold[p] = true; return rec(h, nx(h, p, 1), true); } h.bid += a - 2; h.who = p; h.bade[p] = true; return rec(h, nx(h, p, 1), true); };
  if (L == 1) for (int a = 0; a < NA; a++) if (l[a]) return go(a);
  uint64_t k = key(g, p, bidding); double st[NA], s = 0; { N& x = T[k]; for (int a = 0; a < NA; a++) s += st[a] = l[a] ? max(0.f, x.r[a]) : 0; } for (int a = 0; a < NA; a++) st[a] = s > 0 ? st[a] / s : l[a] ? 1.0 / L : 0;
  if (p != me) { { N& x = T[k]; for (int a = 0; a < NA; a++) x.s[a] += wt * st[a]; } double u = U(); int c = -1; for (int a = 0; a < NA; a++) if (l[a]) { c = a; if ((u -= st[a]) < 0) break; } return go(c); }
  double q[NA], v = 0; for (int a = 0; a < NA; a++) if (l[a]) v += st[a] * (q[a] = go(a)); N& x = T[k]; for (int a = 0; a < NA; a++) if (l[a]) x.r[a] = max(0.0, x.r[a] + q[a] - v); return v; }
int main(int c, char** v) {
  int n = atoi(v[1]); double sec = atof(v[2]); rng.seed(atoi(v[3])); SIMPLE = c > 4; table(2000); { FILE* h = fopen("out_value.txt", "r"); for (int a = 3; a < 7; a++) { CARD[a][0] = 0; if (fscanf(h, "%*s %lf %lf %lf %lf %lf %lf", &CARD[a][1], &CARD[a][2], &CARD[a][3], &CARD[a][4], &WIN[a], &LEAD[a]) != 6) return 1; } fclose(h); } auto t0 = chrono::steady_clock::now(); long it = 0; T.reserve(1 << 20);
  for (;; it++) { if (it % 1000 == 0 && chrono::duration<double>(chrono::steady_clock::now() - t0).count() > sec) break; G g; memset(&g, 0, sizeof g); g.n = n; g.who = -1; bool full = U() < .5; for (int i = 0; i < n; i++) { int h = full ? 4 : 1 + R(4); g.B[i] = g.b[i] = U() < h / 4.0; g.F[i] = g.f[i] = h - g.b[i]; g.w[i] = U() < (full ? .25 : .35); } wt = 1 + it * 1e-6; int s = R(n); for (me = 0; me < n; me++) rec(g, s, false); }
  int kept = 0; double tot = 0; for (auto& [k, x] : T) { double s = 0; for (float y : x.s) s += y; tot += s; } for (auto& [k, x] : T) { double s = 0; for (float y : x.s) s += y; if (s < tot * CUT) continue; kept++; printf("%lu %.1f", k, 1e6 * s / tot); for (float y : x.s) printf(" %d", int(1000 * y / s + .5)); puts(""); }
  fprintf(stderr, "%d人 くり返し %ld 目印 %zu 残した %d\n", n, it, T.size(), kept);
}
