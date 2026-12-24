// ぶたのしっぽ: 打ちかたをくらべる。 match 試合数（1試合=3ラウンド） / match read 試合数
#include "bt.hpp"
#include <future>
#include <atomic>
int main(int c, char** v) {
  bool rd = c > 1 && string(v[1]) == "read"; long M = atol(v[c - 1]); struct J { string s; int n; bool num; Pol me, op; bool same; }; vector<J> q; auto K = [](int k) { Pol p; p.kind = k; return p; };
  const char* CN[5] = {"", "弱い", "普通", "直す前の強い", "めくるだけ"}; Pol normal = K(NORMAL);
  if (rd) { for (int n : {3, 4, 6}) { Pol p = K(READ); p.sims = n == 6 ? 30 : 40; q.push_back({"読む", n, false, p, normal, false}); } }
  else {
    for (int n = 3; n <= 6; n++) { for (int k = 1; k <= 4; k++) q.push_back({string("全員") + CN[k], n, false, K(k), K(k), true}); q.push_back({"全員強い", n, false, best(), best(), true}); }
    auto add = [&](string s, Pol p) { for (int n = 3; n <= 6; n++) q.push_back({"対普通 " + s, n, false, p, normal, false}); };
    add("めくるだけ", K(FLIP)); for (int k = 1; k < 4; k++) add(CN[k], K(k));
    const char* SN[5] = {"でたらめなマーク", "輪に多いマーク", "輪に少ないマーク", "手札に多いマーク", "次の人を見る"}; for (int s = 0; s < 5; s++) { Pol p; p.suit = s; add(SN[s], p); }
    { Pol p; p.lead = true; add("1位ならめくる", p); } add("両方", best());
    for (int m : {3, 5, 8}) { Pol p; p.minPile = m; add("山" + to_string(m) + "枚から手札", p); }
    for (int n = 3; n <= 6; n++) for (int k = 0; k < 2; k++) q.push_back({k ? "数字も 両方" : "数字も 普通", n, true, k ? best() : normal, normal, false});
  }
  if (rd) { vector<J> r; for (auto& j : q) for (int t = 0; t < 4; t++) r.push_back(j); q = r; }
  struct O { double a[6] = {}, b[6] = {}, cards[6] = {}, one = 0, tri = 0, tri2 = 0, cs = 0; long hits = 0, turns = 0, end = 0; }; vector<O> o(q.size()); atomic<int> k{0}; vector<future<void>> F;
  for (int t = 0; t < 4; t++) F.push_back(async(launch::async, [&] { G g; for (int i; (i = k++) < (int)q.size();) { rng.seed(900 + i); int n = q[i].n; O& z = o[i];
      for (long a = 0; a < M; a++) { int seat = q[i].same ? 0 : a % n, tot[6] = {}; for (int r = 0; r < 3; r++) { g.init(n, q[i].num); while (g.nc) g.act(g.choose(g.cur == seat ? q[i].me : q[i].op)); int h[6]; for (int p = 0; p < n; p++) h[p] = g.hand[p].size(), tot[p] += h[p]; for (int p = 0; p < n; p++) z.a[p] += G::share(h, n, p), z.cards[p] += h[p]; z.one += G::share(h, n, seat); z.cs += h[seat]; z.hits += g.hits; z.turns += g.turns; z.end += g.pile.size(); } double x = G::share(tot, n, seat); z.tri += x; z.tri2 += x * x; for (int p = 0; p < n; p++) z.b[p] += G::share(tot, n, p); } } }));
  for (auto& x : F) x.get();
  int st = rd ? 4 : 1; for (int i = 0; i < (int)q.size(); i += st) { O s = o[i]; for (int j = 1; j < st; j++) { O& t = o[i + j]; s.one += t.one; s.tri += t.tri; s.tri2 += t.tri2; s.cs += t.cs; s.hits += t.hits; s.turns += t.turns; s.end += t.end; } double L = double(M) * st; printf("%s %d人 1ラウンド %.2f 3ラウンド %.2f 誤差 %.2f 枚数 %.2f 引き取り %.3f 手番 %.1f 残った山 %.2f", q[i].s.c_str(), q[i].n, 100 * s.one / L / 3, 100 * s.tri / L, 100 * sqrt((s.tri2 / L - s.tri / L * s.tri / L) / L), s.cs / L / 3, s.hits / L / 3, s.turns / L / 3, s.end / L / 3); if (q[i].same) { printf(" 席ごと"); for (int p = 0; p < q[i].n; p++) printf(" %.2f/%.2f", 100 * s.a[p] / L / 3, s.cards[p] / L / 3); } puts(""); }
}
