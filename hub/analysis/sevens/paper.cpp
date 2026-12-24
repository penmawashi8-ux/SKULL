// 石川・藤田 (2018) の表A·1を、同じルールで打ち直す。  ./paper 局数 モンテカルロの回数
#include "sev.hpp"
int main(int c, char **a) {
  init(); int N = atoi(a[1]), M = atoi(a[2]); Pol R{RANDOM}, L{FAR_}, E{EVAL, 0, 9}, MR{MCRANDOM, 0, 9, 0, M}, ML{MCFAR, 0, 9, 0, M};
  struct J { const char *n; Pol x, y; double pp[6]; int n0; }; std::vector<J> js = {{"乱択 対 ルール", R, L, {.94, 1.02, .93, 1.07, .97, 1.08}, N}, {"乱択 対 評価値", R, E, {.83, 1.06, .79, 1.21, .78, 1.67}, N}, {"ルール 対 評価値", L, E, {.84, 1.05, .82, 1.18, .81, 1.57}, N}, {"乱択 対 乱択MC", R, MR, {.72, 1.09, .75, 1.25, .81, 1.58}, N / 20}, {"ルール 対 ルールMC", L, ML, {.79, 1.07, .79, 1.21, .83, 1.51}, N / 20}, {"評価値 対 乱択MC", E, MR, {1.18, .94, 1.08, .92, 1.03, .91}, N / 20}, {"評価値 対 ルールMC", E, ML, {1.09, .97, 1.06, .94, 1.03, .92}, N / 20}};
  for (int cn = 0; cn < 2; cn++) { CONNECT = cn; printf("== 失格の札に%s\n", cn ? "つなげられる" : "つなげられない"); std::vector<std::string> out(js.size() * 3);
    par(js.size() * 3, [&](int k) { J &j = js[k / 3]; int m = k % 3 + 1; G g(k * 97 + cn); double sx = 0, sy = 0; for (int i = 0; i < j.n0; i++) { int o[4] = {0, 1, 2, 3}; for (int q = 3; q > 0; q--) std::swap(o[q], o[g() % (q + 1)]); Pol w[4]; for (int q = 0; q < 4; q++) w[o[q]] = q < m ? j.x : j.y; St s; deal(s, 4, g); Res r = play(s, w, g); for (int q = 0; q < 4; q++) { double v = (4 - r.rank[o[q]]) * 2. / 3; (q < m ? sx : sy) += v; } }
      char b[300]; snprintf(b, 300, "%s %d:%d ｜%d局 計算 %.2f : %.2f 論文 %.2f : %.2f", j.n, m, 4 - m, j.n0, sx / j.n0 / m, sy / j.n0 / (4 - m), j.pp[(m - 1) * 2], j.pp[(m - 1) * 2 + 1]); out[k] = b; });
    for (auto &x : out) puts(x.c_str()); }
}
