// 2人戦のつり合いの打ち方（duel.cpp）を、ゲームの進行（bm.hpp）で実際に戦わせる。 duelplay 反復 試合数 [表]
#define LIB
#include "duel.cpp"
#include "bm.hpp"
struct Duel : Pol { Round* tb[5][5][2][2][2] = {}; int cur = -1, start = 0; Round* r = nullptr; int k = 0; int seat0c = -1; const int* st; 
  Duel() { for (int a = 1; a < 5; a++) for (int b = 1; b < 5; b++) for (int w = 0; w < 2; w++) for (int z = 0; z < 2; z++) for (int s = 0; s < 2; s++) { auto* x = new Round({{a, b}, {w, z}, s}); x->solve(3000); tb[a][b][w][z][s] = x; } }
  int ty(const G& g, int p) { return g.bpos(p) ? 1 + g.bpos(p) : g.b[p]; }
  int choose(const G& g, int p, int id) { Node& x = r->n[id]; double o[16]; r->strat(x, ty(g, p), o, true); double u = U(); int c = -1; for (size_t a = 0; a < x.act.size(); a++) if (o[a] > 0) { c = a; if ((u -= o[a]) < 0) break; } cur = x.ch[c]; return x.act[c]; }
  int chain(const G& g) { int id = 0; while (r->n[id].c[0] != g.c[0] || r->n[id].c[1] != g.c[1]) id = r->n[id].ch[0]; return id; }
  int place(const G& g, int p, bool) override { if (g.c[p] == 0) { int s = g.c[1 - p] ? 1 - p : p; r = tb[g.own(0)][g.own(1)][g.w[0]][g.w[1]][s]; cur = -1; } int id = chain(g); int a = choose(g, p, id); if (a < 0) cur = -1; return a; }
  int bid(const G& g, int p) override { int id = cur; if (id < 0) id = chain(g); if (g.who >= 0) { Node& x = r->n[id]; size_t a = 0; while (x.act[a] != g.bid) a++; id = x.ch[a]; } return choose(g, p, id); }
  int flip(const G& g, int p, const int* l) override { return 1 - p; } };
struct All : Pol { int place(const G& g, int p, bool open) override { return open ? g.tot() : g.f[p] ? -1 : -2; } int bid(const G& g, int p) override { return g.bpos(p) ? (g.who < 0 ? 1 : 0) : g.tot(); } int flip(const G& g, int p, const int*) override { return 1 - p; } };
int main(int c, char** v) { table(atoi(v[1])); int M = atoi(v[2]); Duel d, e; Old o0(0), o1(1), o2(2); All al; Pol* P[2] = {&d, &e}; int w = 0; for (int i = 0; i < M; i++) w += play(2, P, 0) == 0; printf("つり合いどうし 始める人の優勝 %.2f 計算では %.2f\n", 100.0 * w / M, 100 * mean({{4, 4}, {0, 0}, 0}));
  auto T = [&](const char* n, Pol& x) { printf("つり合い 相手は%s 優勝 %.2f\n", n, 100 * rate(d, x, 2, M)); }; T("かんたん", o0); T("ふつう", o1); T("前のむずかしい", o2); T("強気", al); if (c > 3) { Tab t = load(v[3]); Tbl b(&t); T("新しいむずかしい", b); } }
