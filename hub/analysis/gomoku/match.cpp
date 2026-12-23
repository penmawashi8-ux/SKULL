// ./match 局数 種   ./match 局数 種 先手 後手 星(0/3)   （crosscheck 用に1組だけ）
#include "play.hpp"
int main(int c, char **a) {
  init(); int N = atoi(a[1]), seed = atoi(a[2]);
  if (c > 5) { G g(seed); static VCF V; long w = 0, l = 0; for (int i = 0; i < N; i++) { R r = game(atoi(a[3]), atoi(a[4]), atoi(a[5]), g, V); w += r.w == 0; l += r.w == 1; } printf("%.6f %.6f\n", double(w) / N, double(l) / N); return 0; }
  struct J { int A, B, st; }; std::vector<J> js; for (int st : {0, 3}) for (auto p : std::vector<std::pair<int, int>>{{C1,C1},{C2,C2},{C3,C3},{READ,READ},{FAR_,C1},{FAR_,C2},{FAR_,C3},{ATT,C2},{ATT,C3},{C3,C2},{C2,C3},{READ,C1},{READ,C2},{READ,C3},{C3,READ},{AT9,C2},{AT7,C2},{AT5,C2},{AT3,C2},{AT0,C2},{AT9,C3},{AT7,C3},{AT5,C3},{AT3,C3},{AT0,C3},{AT3,C1},{AT3,AT3}}) js.push_back({p.first, p.second, st});
  for (auto p : std::vector<std::pair<int, int>>{{C3,NOSTAR},{NOSTAR,C3},{NOSTAR,NOSTAR},{READ,READNS},{READNS,READ},{READNS,READNS},{SAVE,READ},{READ,SAVE},{SAVE,SAVE}}) js.push_back({p.first, p.second, 3});
  std::vector<std::string> out(js.size()); std::atomic<size_t> nx{0}; std::vector<std::thread> th; int T = getenv("TH") ? atoi(getenv("TH")) : 4;
  for (int t = 0; t < T; t++) th.emplace_back([&] { VCF V; for (size_t k; (k = nx++) < js.size();) { J j = js[k]; G g(seed * 1000 + k); long w = 0, l = 0, len = 0, u0 = 0, u1 = 0; for (int i = 0; i < N; i++) { R r = game(j.A, j.B, j.st, g, V); w += r.w == 0; l += r.w == 1; len += r.len; u0 += r.used[0]; u1 += r.used[1]; } char s[500]; snprintf(s, 500, "星%d 先手 %s / 後手 %s ｜%d局 先手勝 %.1f 分 %.1f 後手勝 %.1f 平均 %.1f手 星を使った数 先手 %.2f 後手 %.2f", j.st, NM[j.A], NM[j.B], N, 100. * w / N, 100. * (N - w - l) / N, 100. * l / N, double(len) / N, double(u0) / N, double(u1) / N); out[k] = s; } });
  for (auto &t : th) t.join(); for (auto &s : out) puts(s.c_str());
}
