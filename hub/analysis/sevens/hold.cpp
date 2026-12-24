// 止める回数・基準・時期を変えて、CPU3人と戦わせる（自分が先頭）。  ./hold 局数 [CPUが読むときの局数]
#include "sev.hpp"
struct A { double r = 0, r2 = 0, w = 0, b = 0, h = 0, l = 0; long n = 0; };
int main(int c, char **a) {
  init(); int N0 = atoi(a[1]), N1 = c > 2 ? atoi(a[2]) : N0; Pol E{EVAL, 3, 9};
  struct M { std::string n; Pol p; }; std::vector<M> me; auto ev = [](double r, int h, double th, int lo = 0, int hi = 99) { Pol p{EVAL, r, h}; p.th = th; p.lo = lo; p.hi = hi; return p; };
  me.push_back({"でたらめ", {RANDOM}}); me.push_back({"端に近い札から（よわい）", {FAR_}}); me.push_back({"ふつう", {FUTSU}}); me.push_back({"つよい", {TSUYOI}});
  for (int h = 0; h < 4; h++) me.push_back({"列の枚数で選ぶ・止めは" + std::to_string(h) + "回まで", ev(3, h, .01)});
  for (double t : {1.01, 2.01, 3.01, 4.01}) me.push_back({"3回まで・相手の得が" + std::to_string((int)t) + "より大きいとき", ev(3, 3, t)});
  for (double r : {1., 2., 5.}) me.push_back({"3回まで・自分の札を" + std::to_string((int)r) + "倍に数える", ev(r, 3, .01)});
  me.push_back({"3回まで・手札7枚以上のときだけ", ev(3, 3, .01, 7, 99)}); me.push_back({"3回まで・手札6枚以下のときだけ", ev(3, 3, .01, 0, 6)});
  me.push_back({"かんたんな決まり（先に自分の札なし・相手2枚以上なら止める）", ev(10, 3, 1.01)}); me.push_back({"かんたんな決まり・手札7枚以上のときだけ", ev(10, 3, 1.01, 7, 99)}); me.push_back({"かんたんな決まり・手札6枚以下のときだけ", ev(10, 3, 1.01, 0, 6)});
  me.push_back({"論文の評価値法", {EVAL, 0, 9}});
  struct O { std::string n; Pol p; int N; }; std::vector<O> op = {{"よわい", {FAR_}, N0}, {"ふつう", {FUTSU}, N1}, {"つよい", {TSUYOI}, N1}, {"列の枚数で選び3回止める", ev(3, 3, .01), N0}};
  const int CH = 16; std::vector<A> z(op.size() * me.size()); std::mutex mu;
  par(z.size() * CH, [&](int k) { int o = k / CH / me.size(), i = k / CH % me.size(); G g(1000 + k % CH + 100 * o); A t; for (int q = 0; q < op[o].N / CH; q++) { Pol w[4] = {me[i].p, op[o].p, op[o].p, op[o].p}; St s; deal(s, 4, g); Res r = play(s, w, g); t.n++; t.r += r.rank[0]; t.r2 += r.rank[0] * r.rank[0]; t.w += r.rank[0] == 1; t.b += s.bs[0]; t.h += r.held[0]; t.l += r.rank[0] == 4; } std::lock_guard<std::mutex> L(mu); A &x = z[k / CH]; x.n += t.n; x.r += t.r; x.r2 += t.r2; x.w += t.w; x.b += t.b; x.h += t.h; x.l += t.l; });
  for (size_t o = 0; o < op.size(); o++) { printf("== 相手: %s 3人\n", op[o].n.c_str()); for (size_t i = 0; i < me.size(); i++) { A &x = z[o * me.size() + i]; double m = x.r / x.n; printf("%s ｜%ld局 平均順位 %.3f 標準誤差 %.3f 1位 %.1f 4位 %.1f 失格 %.1f 止めた数 %.2f\n", me[i].n.c_str(), x.n, m, std::sqrt((x.r2 / x.n - m * m) / x.n), 100 * x.w / x.n, 100 * x.l / x.n, 100 * x.b / x.n, x.h / x.n); } }
}
