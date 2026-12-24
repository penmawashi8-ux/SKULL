// すごろくの有利不利を数える。race 回数
#include "su.hpp"
#include <string>
#include <future>
#include <atomic>
#include <array>
int main(int c, char** v) {
  long M = c > 1 ? atol(v[1]) : 1000000; struct J { string s; int n, mask; bool d; }; vector<J> q; 
  for (int n = 2; n <= 4; n++) for (int d = 0; d < 2; d++) q.push_back({d ? "ドッスンあり" : "ドッスンなし", n, 31, d == 1});
  for (int n = 2; n <= 4; n++) q.push_back({"指示なし", n, 0, false});
  const char* N[5] = {"すすむ", "もどる", "1回休み", "もう1回", "ふりだし"}; for (int k = 0; k < 5; k++) q.push_back({string(N[k]) + "を抜く", 2, 31 & ~(1 << k), true});
  vector<string> out(q.size()); atomic<int> k{0}; vector<future<void>> f;
  for (int t = 0; t < 4; t++) f.push_back(async(launch::async, [&] { for (int i; (i = k++) < (int)q.size();) { rng.seed(500 + i); long w[4] = {}, rolls = 0, hits = 0, top = 0, last = 0, cnt = 0, anyReset = 0; vector<int> L; for (long g = 0; g < M; g++) { Board b = makeBoard(q[i].mask); Res r = play(b, q[i].n, q[i].d); w[r.win]++; rolls += r.rolls; hits += r.hits; anyReset += r.resets > 0; L.push_back(r.rolls); int hi = 0, lo = 99, nh = 0, nl = 0; for (int p = 0; p < q[i].n; p++) hi = max(hi, r.lead[p]), lo = min(lo, r.lead[p]); for (int p = 0; p < q[i].n; p++) nh += r.lead[p] == hi, nl += r.lead[p] == lo; if (nh == 1 && nl == 1) { cnt++; top += r.lead[r.win] == hi; last += r.lead[r.win] == lo; } }
      sort(L.begin(), L.end()); char b[400]; int z = sprintf(b, "%s %d人 席ごとの1位", q[i].s.c_str(), q[i].n); for (int p = 0; p < q[i].n; p++) z += sprintf(b + z, " %.3f", 100.0 * w[p] / M); sprintf(b + z, " 振った回数 %.2f 10%% %d 真ん中 %d 90%% %d ドッスン %.3f 中間の首位が勝つ %.2f 中間の最下位が勝つ %.2f ふりだしが出た %.2f", double(rolls) / M, L[M / 10], L[M / 2], L[M * 9 / 10], double(hits) / M, 100.0 * top / cnt, 100.0 * last / cnt, 100.0 * anyReset / M); out[i] = b; } }));
  for (auto& x : f) x.get(); for (auto& s : out) puts(s.c_str());
  // 2人で、だれかが初めて16マス目に着いたときの差ごとに、前にいる人が勝つ割合
  for (int d = 0; d < 2; d++) { array<long, 64> z{}; vector<future<array<long, 64>>> g; for (int t = 0; t < 4; t++) g.push_back(async(launch::async, [=] { rng.seed(7000 + 10 * d + t); array<long, 64> a{}; for (long i = 0; i < M / 2; i++) { Board b = makeBoard(); Res r = play(b, 2, d == 1); int k = abs(r.lead[0] - r.lead[1]); if (k) { a[2 * k]++; a[2 * k + 1] += r.lead[r.win] > r.lead[1 - r.win]; } } return a; })); for (auto& x : g) { auto a = x.get(); for (int i = 0; i < 64; i++) z[i] += a[i]; }
    int lo[5] = {1, 4, 7, 10, 13}; printf("差ごと %s", d ? "ドッスンあり" : "ドッスンなし"); for (int k = 0; k < 5; k++) { long a = 0, w = 0; for (int x = lo[k]; x < (k == 4 ? 32 : lo[k + 1]); x++) a += z[2 * x], w += z[2 * x + 1]; printf(" %d- %.2f(%ld)", lo[k], 100.0 * w / a, a); } puts(""); }
}
