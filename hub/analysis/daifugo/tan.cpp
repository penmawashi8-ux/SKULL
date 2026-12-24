// 単貧民（1枚出しだけ・手札公開・2人）。木谷・小野の判定（定理2）を総当たりで確かめ、判定を使って52枚の配りで最善手を調べる。  ./tan 配りの数
#include "dai.hpp"
#include <map>
typedef std::vector<int> V;   // 強さごとの枚数
static int mu_(const V &x, const V &y) { int k = 0, un = 0; for (size_t r = 0; r < x.size(); r++) { int m = std::min(x[r], un); k += m; un -= m; un += y[r]; } return k; }   // xの札で、より弱いyの札に勝つ組の最大数
static V drop(V v) { for (auto &c : v) if (c) { c--; break; } return v; }
static bool thm(const V &x, const V &y, int f) { V a = drop(y); a[f]++; return mu_(x, a) > mu_(y, drop(x)); }   // f: 場の札（0=空）。手番xが勝つか
static std::map<std::vector<int>, bool> me;
static int cnt(const V &v) { int s = 0; for (int c : v) s += c; return s; }
static bool win(const V &x, const V &y, int f) { std::vector<int> k(x); k.insert(k.end(), y.begin(), y.end()); k.push_back(f); auto it = me.find(k); if (it != me.end()) return it->second; bool r = false; for (size_t i = f + 1; i < x.size() && !r; i++) if (x[i]) { V t = x; t[i]--; r = !cnt(t) || !win(y, t, i); } if (!r && f) r = !win(y, x, 0); return me[k] = r; }
int main(int c, char **a) {
  long n = 0, bad = 0; const int Q = 6; std::vector<V> hs; std::function<void(V, int, int)> gen = [&](V v, int r, int left) { if (r == Q) { if (cnt(v)) hs.push_back(v); return; } for (int k = 0; k <= std::min(left, 2); k++) { V t = v; t[r] = k; gen(t, r + 1, left - k); } }; gen(V(Q, 0), 1, 5);
  for (auto &x : hs) for (auto &y : hs) for (int f = 0; f < Q; f++) { n++; bad += win(x, y, f) != thm(x, y, f); } printf("総当たりとの照合: %ld局面 ちがい %ld\n", n, bad);
  int N = atoi(a[1]); long w = 0, low = 0, high = 0, sec = 0, mus = 0, canp = 0, rl = 0, rh = 0; G g(5); long both = 0;
  for (int i = 0; i < N; i++) { int d[52]; for (int j = 0; j < 52; j++) d[j] = j % 13 + 1; for (int j = 51; j > 0; j--) std::swap(d[j], d[g() % (j + 1)]); V h[2] = {V(14, 0), V(14, 0)}; for (int j = 0; j < 26; j++) h[j & 1][d[j]]++; int f = 0, p = 0; bool first = true;
    while (true) { bool W = thm(h[p], h[1 - p], f); std::vector<int> good, leg; for (int r = f + 1; r < 14; r++) if (h[p][r]) { leg.push_back(r); V t = h[p]; t[r]--; if (!cnt(t) || !thm(h[1 - p], t, r)) good.push_back(r); } bool ps = f && !thm(h[1 - p], h[p], 0); if (W != (!good.empty() || ps)) { puts("矛盾"); return 1; }
      if (first) { w += W; first = false; } if (W && !f && leg.size() > 1) { sec++; low += good.front() == leg[0]; high += good.back() == leg.back(); }
      if (W && f && !leg.empty()) { canp++; if (good.empty()) mus++; else rl += good.front() == leg[0], rh += good.back() == leg.back(), both += ps; }
      int mv; if (W) mv = good.empty() ? -1 : good[g() % good.size()]; else { int k = g() % (leg.size() + (f ? 1 : 0)); mv = k < (int)leg.size() ? leg[k] : -1; } if (mv < 0) f = 0; else { h[p][mv]--; if (!cnt(h[p])) break; f = mv; } p = 1 - p; } }
  printf("13枚ずつ %d通り 先手の勝ち %.1f\n", N, 100. * w / N); printf("勝てる局面で親のとき %ld回 いちばん弱い札で勝てる %.1f いちばん強い札でも勝てる %.1f\n", sec, 100. * low / sec, 100. * high / sec); printf("勝てる局面で、出せる札があるとき %ld回 パスだけが正解 %ld回 いちばん弱い札を出して勝てる %.1f いちばん強い札を出して勝てる %.1f\n", canp, mus, 100. * rl / canp, 100. * rh / canp);
}
