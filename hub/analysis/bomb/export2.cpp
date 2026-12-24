// 2人戦の厳密な打ち方（duel.cpp）を、CPUの表と同じ目印にまとめる。 export2 反復 > 表
#define LIB
#include "duel.cpp"
#include "bm.hpp"
int main(int c, char** v) { table(atoi(v[1])); map<uint64_t, array<double, NA>> out; double all = 0;
  for (int a = 1; a < 5; a++) for (int b = 1; b < 5; b++) for (int w = 0; w < 2; w++) for (int z = 0; z < 2; z++) for (int s = 0; s < 2; s++) { Round r({{a, b}, {w, z}, s}); r.solve(atoi(v[1])); struct Q { int id; Vec d[2]; bool bade[2]; }; vector<Q> q(1); q[0] = {}; for (int p = 0; p < 2; p++) memcpy(q[0].d[p], r.pri[p], sizeof(Vec));
    while (!q.empty()) { Q x = q.back(); q.pop_back(); Node& n = r.n[x.id]; if (n.kind == 2) continue; int p = n.p; double opp = 0, mine = 0; for (int i = 0; i < NT; i++) opp += x.d[1 - p][i], mine += x.d[p][i]; if (opp < 1e-7) continue; bool bidding = n.kind == 1; vector<Q> ch(n.ch.size(), x); for (size_t k = 0; k < ch.size(); k++) { ch[k].id = n.ch[k]; memset(ch[k].d[p], 0, sizeof(Vec)); if (n.act[k] > 0) ch[k].bade[p] = true; }
      for (int i = 0; i < NT; i++) { if (i > 1 + n.c[p] || (i == 0 && r.t.n[p] == 4)) continue; double st[16]; r.strat(n, i, st, true); double m = opp * max(x.d[p][i], 1e-6); G g; memset(&g, 0, sizeof g); g.n = 2; g.B[p] = i > 0; g.F[p] = r.t.n[p] - g.B[p]; g.F[1 - p] = r.t.n[1 - p]; g.w[0] = w; g.w[1] = z; g.c[0] = n.c[0]; g.c[1] = n.c[1]; if (i > 1) g.st[p][i - 2] = 1; g.b[p] = i == 1; g.f[p] = g.F[p] - g.c[p] + (i > 1); if (g.f[p] < 0) continue; g.bid = n.bid; g.who = bidding ? n.last : -1; g.bade[p] = x.bade[p]; auto& o = out[key(g, p, bidding)]; for (size_t k = 0; k < ch.size(); k++) { int A = n.act[k]; o[A == -1 ? 0 : A == -2 ? 1 : A == 0 ? 2 : min(6, A - n.bid + 2)] += m * st[k]; ch[k].d[p][r.nty(i, A, n.c[p])] += x.d[p][i] * st[k]; } all += m; }
      if (!bidding) { for (int i = 0; i < NT; i++) ch[0].d[p][i] += ch[1].d[p][i]; ch.erase(ch.begin() + 1); } for (auto& y : ch) q.push_back(y); } }
  for (auto& [k, o] : out) { double s = 0; for (double y : o) s += y; if (s <= 0) continue; printf("%lu %.1f", k, 1e6 * s / all); for (double y : o) printf(" %d", int(1000 * y / s + .5)); puts(""); }
}
