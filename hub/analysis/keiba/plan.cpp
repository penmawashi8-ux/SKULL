// 買いかたをくらべる。自分の購入でオッズが下がるところまで計算する。 plan レース数
#include "kb.hpp"
#include <future>
#include <atomic>
// 買う馬を選ぶ。-1 は見送り
int pick(const Race& r, int k) {
  int b = -1; double bs = -1e18; for (int i = 0; i < H; i++) { double v; const Horse& h = r.h[i]; switch (k) { case 0: v = r.win[i]; break; case 1: v = -r.win[i]; break; case 2: v = h.sty == 3 ? h.st * 1e7 - r.win[i] : -1e18; break; case 3: v = h.sty == 3 && h.st <= 3 ? h.st * 1e7 - r.win[i] : -1e18; break; case 4: v = U(); break; case 5: v = h.sty == 2 ? h.st * 1e7 - r.win[i] : -1e18; break; default: v = h.st * 1e7 + (h.sty == 3) * 5e6 - r.win[i]; } if (v > bs && v > -1e17) bs = v, b = i; } return b; }
double gain(Race& r, int i, bool show, double bet) {  // 払い戻し
  double t = bet; if (!show) { if (r.ord[0] != i) return 0; for (int w : r.win) t += w; return floor(bet * rnd1(max(1.0, rnd1(t * .8 / (r.win[i] + bet)))) / 10 + 1e-7) * 10; }
  if (r.ord[0] != i && r.ord[1] != i && r.ord[2] != i) return 0; int s = r.show[i]; r.show[i] += int(bet); double o = showOdds(r, i); r.show[i] = s; return floor(bet * o / 10 + 1e-7) * 10; }
int main(int c, char** v) {
  long M = atol(v[1]); const int K = 7; const char* N[K] = {"1番人気", "最低人気", "追い込みで★最多", "★3以下の追い込み", "でたらめ", "差しで★最多", "★最多"}; const int B[3] = {100, 1000, 10000};
  struct T { double n[7] = {}, hit[7][2] = {}, g[7][2][3] = {}, q[7][2] = {}; }; future<T> f[4];
  for (int t = 0; t < 4; t++) f[t] = async(launch::async, [=] { rng.seed(300 + t); T z; Race r; for (long i = 0; i < M / 4; i++) { entry(r); bots(r); run(r); for (int k = 0; k < K; k++) { int h = pick(r, k); if (h < 0) continue; z.n[k]++; for (int s = 0; s < 2; s++) for (int b = 0; b < 3; b++) { double g = gain(r, h, s, B[b]) / B[b]; z.g[k][s][b] += g; if (!b) z.hit[k][s] += g > 0, z.q[k][s] += g * g; } } } return z; });
  T z; for (auto& x : f) { T o = x.get(); for (int k = 0; k < K; k++) { z.n[k] += o.n[k]; for (int s = 0; s < 2; s++) { z.hit[k][s] += o.hit[k][s]; z.q[k][s] += o.q[k][s]; for (int b = 0; b < 3; b++) z.g[k][s][b] += o.g[k][s][b]; } } }
  for (int k = 0; k < K; k++) for (int s = 0; s < 2; s++) { double m = z.g[k][s][0] / z.n[k]; printf("%s %s 買えたレース %.1f 当たり %.2f 回収 100円 %.2f 千円 %.2f 1万円 %.2f 誤差 %.2f\n", N[k], s ? "複勝" : "単勝", 100 * z.n[k] / M, 100 * z.hit[k][s] / z.n[k], 100 * m, 100 * z.g[k][s][1] / z.n[k], 100 * z.g[k][s][2] / z.n[k], 100 * sqrt((z.q[k][s] / z.n[k] - m * m) / z.n[k])); }
  // 1万円から始めて、毎回その時の所持金の1割（100円単位、最低100円）を30レース買い続ける。100円未満になったら終わり
  long G = M / 30; for (int k : {0, 6, 2, 3, 1}) for (int s = 0; s < 2; s++) { future<vector<double>> a[4]; for (int t = 0; t < 4; t++) a[t] = async(launch::async, [=] { rng.seed(9000 + 10 * k + s + 100 * t); vector<double> o; Race r; for (long g = 0; g < G / 16; g++) { double m = 10000; for (int i = 0; i < 30 && m >= 100; i++) { entry(r); bots(r); run(r); int h = pick(r, k); if (h < 0) continue; double b = max(100.0, floor(m / 1000) * 100); m += gain(r, h, s, b) - b; } o.push_back(m); } return o; }); vector<double> o; for (auto& x : a) { auto y = x.get(); o.insert(o.end(), y.begin(), y.end()); } sort(o.begin(), o.end()); size_t L = o.size(); double up = 0; for (double x : o) up += x > 10000; printf("30レース %s %s 試行 %zu 真ん中 %.0f 下から1割 %.0f 上から1割 %.0f 増えた %.2f\n", N[k], s ? "複勝" : "単勝", L, o[L / 2], o[L / 10], o[L * 9 / 10], 100 * up / L); }
}
