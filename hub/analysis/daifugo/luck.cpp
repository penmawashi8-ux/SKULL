// 同じ打ちかた4人で、配られた手札・席の運を見る。  ./luck 局数
#include "dai.hpp"
int main(int c, char **a) {
  int N = atoi(a[1]); struct O { const char *n; Pol p; }; O op[] = {{"ふつう", {L2}}, {"おすすめ", osusume()}}; std::mutex mu;
  for (auto &o : op) { Acc sg[7], eg[5], gr[14], seat[4], sz[2], b3[8]; par_(64, [&](int k) { G g(k + 11); Acc s_[7], e_[5], g_[14], t_[4], z_[2], b_[8]; Pol w[4] = {o.p, o.p, o.p, o.p}; for (int i = 0; i < N / 64; i++) { St s; deal(s, 4, g); St q = s; run(s, w, g); for (int p = 0; p < 4; p++) { int r = s.rank(p), gs = 0; for (int x = 0; x < 13; x++) gs += q.h[p][x] > 0; s_[std::min(6, q.h[p][R2] + q.h[p][JK])].add(r, 4); e_[q.h[p][R8]].add(r, 4); g_[gs].add(r, 4); t_[(p - q.cur + 4) % 4].add(r, 4); z_[q.n[p] - 13].add(r, 4); b_[std::min(7, q.h[p][0] + q.h[p][1] + q.h[p][2])].add(r, 4); } }
      std::lock_guard<std::mutex> L(mu); for (int i = 0; i < 7; i++) sg[i].mg(s_[i]); for (int i = 0; i < 5; i++) eg[i].mg(e_[i]); for (int i = 0; i < 14; i++) gr[i].mg(g_[i]); for (int i = 0; i < 4; i++) seat[i].mg(t_[i]); for (int i = 0; i < 2; i++) sz[i].mg(z_[i]); for (int i = 0; i < 8; i++) b3[i].mg(b_[i]); });
    printf("== %s 4人 %d局\n", o.n, N / 64 * 64); auto pr = [](const char *t, int i, Acc &x) { if (x.n > 2000) printf("%s %d ｜%ld 平均順位 %.3f 1位 %.1f 4位 %.1f\n", t, i, x.n, x.m(), 100 * x.w / x.n, 100 * x.l / x.n); };
    for (int i = 0; i < 7; i++) pr("2とジョーカーの枚数", i, sg[i]); for (int i = 0; i < 5; i++) pr("8の枚数", i, eg[i]); for (int i = 0; i < 14; i++) pr("数字の種類", i, gr[i]); for (int i = 0; i < 8; i++) pr("3・4・5の枚数", i, b3[i]); for (int i = 0; i < 4; i++) pr("最初の人から数えて", i, seat[i]); for (int i = 0; i < 2; i++) pr("手札の枚数", 13 + i, sz[i]); }
}
