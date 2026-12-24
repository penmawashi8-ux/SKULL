// 人気・強さ・脚質・オッズごとの、勝つ割合と返ってくる割合。 race レース数
#include "kb.hpp"
#include <future>
struct C { double n = 0, w = 0, s = 0, rw = 0, rs = 0, rw2 = 0, rs2 = 0; void add(bool a, bool b, double x, double y) { n++; w += a; s += b; rw += x; rs += y; rw2 += x * x; rs2 += y * y; } void operator+=(const C& o) { n += o.n; w += o.w; s += o.s; rw += o.rw; rs += o.rs; rw2 += o.rw2; rs2 += o.rs2; } };
struct T { C pop[8], spop[8], st[5], sty[4], cell[5][4], od[8]; C all; double fav = 0; };
const double OD[8] = {2, 3, 5, 8, 15, 30, 80, 1e9};
int main(int c, char** v) {
  long M = atol(v[1]); future<T> f[4];
  for (int t = 0; t < 4; t++) f[t] = async(launch::async, [=] { rng.seed(77 + t); T z; Race r; for (long i = 0; i < M / 4; i++) { entry(r); bots(r); run(r); int rk[H], sk[H]; for (int k = 0; k < H; k++) rk[k] = sk[k] = k; sort(rk, rk + H, [&](int a, int b) { return r.win[a] > r.win[b]; }); sort(sk, sk + H, [&](int a, int b) { return r.show[a] > r.show[b]; });
      double pw[H] = {}, ps[H] = {}; pw[r.ord[0]] = pay(r.wo[r.ord[0]]); for (int k = 0; k < 3; k++) ps[r.ord[k]] = pay(showOdds(r, r.ord[k]));
      auto A = [&](C& x, int k) { x.add(pw[k] > 0, ps[k] > 0, pw[k], ps[k]); };
      for (int k = 0; k < H; k++) { A(z.pop[k], rk[k]); A(z.spop[k], sk[k]); A(z.st[r.h[k].st - 1], k); A(z.sty[r.h[k].sty], k); A(z.cell[r.h[k].st - 1][r.h[k].sty], k); A(z.all, k); int o = 0; while (r.wo[k] >= OD[o]) o++; A(z.od[o], k); } } return z; });
  T z; for (auto& x : f) { T o = x.get(); for (int i = 0; i < 8; i++) z.pop[i] += o.pop[i], z.spop[i] += o.spop[i], z.od[i] += o.od[i]; for (int i = 0; i < 5; i++) { z.st[i] += o.st[i]; for (int j = 0; j < 4; j++) z.cell[i][j] += o.cell[i][j]; } for (int i = 0; i < 4; i++) z.sty[i] += o.sty[i]; z.all += o.all; }
  auto P = [](string s, const C& x) { double a = x.rw / x.n, b = x.rs / x.n; printf("%s 頭数 %.0f 1着 %.3f 3着内 %.3f 単勝回収 %.2f 誤差 %.2f 複勝回収 %.2f 誤差 %.2f\n", s.c_str(), x.n, 100 * x.w / x.n, 100 * x.s / x.n, a, sqrt((x.rw2 / x.n - a * a) / x.n), b, sqrt((x.rs2 / x.n - b * b) / x.n)); };
  const char* SN[4] = {"逃げ", "先行", "差し", "追い込み"}; P("全部", z.all); for (int i = 0; i < 8; i++) P("単勝人気" + to_string(i + 1), z.pop[i]); for (int i = 0; i < 8; i++) P("複勝人気" + to_string(i + 1), z.spop[i]); for (int i = 0; i < 8; i++) P("オッズ" + (i < 7 ? to_string(int(OD[i])) + "未満" : string("80以上")), z.od[i]); for (int i = 0; i < 5; i++) P("★" + to_string(i + 1), z.st[i]); for (int i = 0; i < 4; i++) P(SN[i], z.sty[i]); for (int i = 0; i < 5; i++) for (int j = 0; j < 4; j++) P("★" + to_string(i + 1) + SN[j], z.cell[i][j]);
}
