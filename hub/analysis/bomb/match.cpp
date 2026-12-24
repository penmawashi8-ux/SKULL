// 1人だけ打ち方を変えたときの優勝率。 match 表のファイル 試合数
#include "bm.hpp"
// 強気: いつもりんごを置き、宣言できるようになったら全部の枚数を言う
struct All : Pol { int place(const G& g, int p, bool open) override { return open ? g.tot() : g.f[p] ? -1 : -2; } int bid(const G& g, int p) override { return g.bpos(p) ? (g.who < 0 ? 1 : 0) : g.tot(); } int flip(const G& g, int p, const int* l) override { return flipOrder(g, p, l); } };
int main(int c, char** v) { Tab T = load(v[1]); long M = atol(v[2]); const char* N[5] = {"かんたん", "ふつう", "前のむずかしい", "新しいむずかしい", "強気"};
  for (int b : {1, 2, 3}) for (int a = 0; a < 5; a++) { printf("%s 相手は%s:", N[a], N[b]); for (int n = 2; n <= 6; n++) { future<double> f[4]; for (int t = 0; t < 4; t++) f[t] = async(launch::async, [=, &T] { rng.seed(100 * n + t); Old o[3] = {0, 1, 2}; Tbl w(&T), w2(&T); All al; Pol* P[5] = {o, o + 1, o + 2, &w, &al}; return rate(*P[a], b == 3 ? (Pol&)w2 : *P[b], n, M / 4); }); double s = 0; for (auto& x : f) s += x.get(); printf(" %d人 %.2f", n, 25 * s); } puts(""); }
  // crosscheck.sh と同じ条件（強気な人がいつも最初の席で、最初に始める）
  for (int b : {1, 3}) for (int n = 2; n <= 6; n++) { rng.seed(n); Old o(1); Tbl t(&T); All al; Pol* P[6]; for (auto& x : P) x = b == 1 ? (Pol*)&o : &t; P[0] = &al; int w = 0; for (long i = 0; i < M; i++) w += play(n, P, 0) == 0; printf("照合 %s %d人 強気の優勝 %.2f\n", b == 1 ? "normal" : "hard", n, 100.0 * w / M); }
}
