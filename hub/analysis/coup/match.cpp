// 謀略: 人間の席（席0）の打ちかたを変えて、勝つ割合をくらべる。 match 回数
#include "cp.hpp"
#include <vector>
#include <string>
#include <future>
#include <atomic>
int M = 200000;
struct R { double w; int stuck; double turns; };
R run(Pol me, Pol op, int n, int seed) { rng.seed(seed); const Pol* q[6]; for (int i = 0; i < 6; i++) q[i] = i ? &op : &me; long w = 0, t = 0; int st = 0; for (int g = 0; g < M; g++) { Game G; G.deal(n, q); int k = 0, x = G.play(&k); w += x == 0; st += x < 0; t += k; } return {100.0 * w / M, st, double(t) / M}; }
int main(int c, char** v) {
  if (c > 1) M = atoi(v[1]);
  struct Job { string name; Pol me, op; int n; }; vector<Job> J; Pol cpu; cpu.site = 1; Pol old; old.site = 2; Pol h; h.theta = 0.1; char b[80];
  for (int n = 3; n <= 6; n++) { J.push_back({"直す前のCPUどうし", old, old, n}); J.push_back({"今のCPUどうし", cpu, cpu, n}); }
  for (int n : {2, 3, 4, 6}) for (int L : {0, 25, 50, 75, 100}) { Pol x = h; x.tax = L / 100.0; sprintf(b, "CPU相手 将軍のうそ %d", L); J.push_back({b, x, cpu, n}); }
  for (int n : {2, 3, 4, 6}) for (int ch : {1, 2, 3, 4, 6, 8, 10, 15, 20, 30}) for (int L : {0, 50, 100}) { Pol op = h; op.tax = 0.3; op.chal = ch / 100.0; Pol x = h; x.tax = L / 100.0; sprintf(b, "疑う割合 %d 将軍のうそ %d", ch, L); J.push_back({b, x, op, n}); }
  for (int n : {2, 3, 4, 6}) { auto add = [&](const char* s, auto f) { Pol x = h; f(x); J.push_back({string("一つ変える ") + s, x, cpu, n}); };
    add("刺客のうそ半分", [](Pol& x) { x.ass = 0.5; }); add("海賊のうそ半分", [](Pol& x) { x.stl = 0.5; }); add("将軍のうそ半分", [](Pol& x) { x.tax = 0.5; });
    add("暗殺を女王のうそで止める", [](Pol& x) { x.bAss = 1; }); add("強奪をうそで止める", [](Pol& x) { x.bStl = 1; }); add("援助をうそで止める", [](Pol& x) { x.bFa = 1; });
    add("確実なときだけ疑う", [](Pol& x) { x.theta = 0; }); add("ぜったい疑わない", [](Pol& x) { x.theta = -1; }); add("いつも1割疑う", [](Pol& x) { x.chal = 0.1; }); add("いつも3割疑う", [](Pol& x) { x.chal = 0.3; });
    add("ぜんぶうそ", [](Pol& x) { x.ass = x.tax = x.stl = x.bAss = x.bStl = x.bFa = 1; }); }
  vector<R> r(J.size()); atomic<int> k{0}; vector<future<void>> f; for (int t = 0; t < 4; t++) f.push_back(async(launch::async, [&] { for (int i; (i = k++) < (int)J.size();) r[i] = run(J[i].me, J[i].op, J[i].n, 100 + J[i].n); })); for (auto& x : f) x.get();
  for (size_t i = 0; i < J.size(); i++) printf("%d人 %s = %.2f 終わらず %d 手番 %.1f\n", J[i].n, J[i].name.c_str(), r[i].w, r[i].stuck, r[i].turns);
}
