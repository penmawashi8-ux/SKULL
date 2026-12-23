// 11×11で打ちかたどうしを戦わせる。CPUの3段階は public/play/gomoku/index.html の写し。
// ./match 局数 種   ./match 局数 種 先手 後手 星(0/3)   （crosscheck 用に1組だけ）
#include "gomo.hpp"
#include <thread>
#include <atomic>
#include <string>
typedef std::mt19937 G; static double u(G &g) { return std::uniform_real_distribution<>()(g); }
enum { C1, C2, C3, NOSTAR, FAR_, ATT, READ, READNS, SAVE, NP };
static const char *NM[] = {"よわい", "ふつう", "つよい", "つよい（星を気にしない）", "でたらめ（石のそば）", "守らずに攻めるだけ", "四の連続を読む", "四の連続を読む（星を気にしない）", "四の連続を読み、星は負けそうなときに使う"};
struct Bd { u8 b[NN]; };
static int run(const u8 *b, int i, int p, int d, int &open) { int r = i / S, c = i % S, n = 1; open = 0; for (int s = 1; s >= -1; s -= 2) { int a = r + DR[d] * s, e = c + DC[d] * s; while (a >= 0 && a < S && e >= 0 && e < S && b[a * S + e] == p + 1) { n++; a += DR[d] * s; e += DC[d] * s; } if (a >= 0 && a < S && e >= 0 && e < S && !b[a * S + e]) open++; } return n; }
static double ev(const u8 *b, int i, int p) { double t = 0; for (int d = 0; d < 4; d++) { int o, n = run(b, i, p, d, o); t += n >= 5 ? 1000000 : n == 4 ? (o == 2 ? 120000 : 12000) : n == 3 ? (o == 2 ? 6000 : 600) : n == 2 ? (o == 2 ? 120 : 15) : 2; } return t; }
struct Game { Pos P; bool star[NN]; int left; VCF *V; };
static int pick(int w, int p, Game &q, G &g) {
  Pos &P = q.P; static thread_local int cd[NN]; int n = 0;
  for (int i = 0; i < NN; i++) if (!P.b[i]) { int r = i / S, c = i % S; bool ok = false; for (int a = std::max(0, r - 2); a <= std::min(S - 1, r + 2) && !ok; a++) for (int e = std::max(0, c - 2); e <= std::min(S - 1, c + 2); e++) if (P.b[a * S + e]) { ok = true; break; } if (ok) cd[n++] = i; }
  if (!n) return NN / 2; if (w == FAR_ || (w == C1 && u(g) < .6)) return cd[g() % n];
  bool rd = w == READ || w == READNS || w == SAVE; bool danger = false; static thread_local int ln[128]; int L = 0;
  if (rd) { if (q.V->win(P, p)) return q.V->line[0]; if (q.V->win(P, 1 - p)) { danger = true; L = q.V->len; memcpy(ln, q.V->line, sizeof(int) * L); } }
  bool opp = false; for (int i = 0; i < NN; i++) opp |= P.b[i] == 2 - p; double df = w == C1 || w == C2 ? .9 : w == ATT ? 0 : 1.05, bs = -1e18; int b = cd[0];
  for (int k = 0; k < n; k++) { int i = cd[k]; double s = ev(P.b, i, p) + ev(P.b, i, 1 - p) * df + u(g) * 3;
    if (q.star[i] && opp && w != NOSTAR && w != READNS && w != C1 && w != C2 && w != ATT && (w != SAVE || danger)) s += w == SAVE ? 1e7 : 3000;
    if (danger && P.v[1 - p][i] < V5 && !(q.star[i] && w != READNS)) { P.put(i, p); bool r = q.V->replay(P, 1 - p, ln, L); P.undo(i, p); if (r) s -= 1e6; }
    if (s > bs) bs = s, b = i; }
  return b;
}
static bool line5(Pos &P, int m, int p) { for (int d = 0; d < 4; d++) { int o; if (run(P.b, m, p, d, o) >= 5) return true; } return false; }
struct R { int w, len, used[2]; };   // w: 0 黒 1 白 2 引き分け
static R game(int A, int B, int stars, G &g, VCF &V, bool first = true) {
  static thread_local Game q; q.V = &V; q.P.clear(); memset(q.star, 0, sizeof q.star); for (int k = 0; k < stars;) { int i = g() % NN; if (i != NN / 2 && !q.star[i]) q.star[i] = true, k++; }
  R r{2, 0, {0, 0}};
  for (int p = 0;; p ^= 1) {
    int m = pick(p ? B : A, p, q, g); bool st = q.star[m]; q.star[m] = false; q.P.put(m, p); r.len++; if (line5(q.P, m, p)) { r.w = p; return r; } if (q.P.n == NN) return r;
    if (st) { int b = -1; double bs = -1; for (int i = 0; i < NN; i++) if (q.P.b[i] == 2 - p) { double s = ev(q.P.b, i, 1 - p); if (s > bs) bs = s, b = i; } if (b >= 0) { q.P.undo(b, 1 - p); r.used[p]++; } }
    if (r.len > 2000) return r;
  }
}
int main(int c, char **a) {
  init(); int N = atoi(a[1]), seed = atoi(a[2]);
  if (c > 5) { G g(seed); static VCF V; long w = 0, l = 0; for (int i = 0; i < N; i++) { R r = game(atoi(a[3]), atoi(a[4]), atoi(a[5]), g, V); w += r.w == 0; l += r.w == 1; } printf("%.6f %.6f\n", double(w) / N, double(l) / N); return 0; }
  struct J { int A, B, st; }; std::vector<J> js; for (int st : {0, 3}) for (auto p : std::vector<std::pair<int, int>>{{C1,C1},{C2,C2},{C3,C3},{READ,READ},{FAR_,C1},{FAR_,C2},{FAR_,C3},{ATT,C2},{ATT,C3},{C3,C2},{C2,C3},{READ,C1},{READ,C2},{READ,C3},{C3,READ}}) js.push_back({p.first, p.second, st});
  for (auto p : std::vector<std::pair<int, int>>{{C3,NOSTAR},{NOSTAR,C3},{NOSTAR,NOSTAR},{READ,READNS},{READNS,READ},{READNS,READNS},{SAVE,READ},{READ,SAVE},{SAVE,SAVE}}) js.push_back({p.first, p.second, 3});
  std::vector<std::string> out(js.size()); std::atomic<size_t> nx{0}; std::vector<std::thread> th; int T = getenv("TH") ? atoi(getenv("TH")) : 4;
  for (int t = 0; t < T; t++) th.emplace_back([&] { VCF V; for (size_t k; (k = nx++) < js.size();) { J j = js[k]; G g(seed * 1000 + k); long w = 0, l = 0, len = 0, u0 = 0, u1 = 0; for (int i = 0; i < N; i++) { R r = game(j.A, j.B, j.st, g, V); w += r.w == 0; l += r.w == 1; len += r.len; u0 += r.used[0]; u1 += r.used[1]; } char s[500]; snprintf(s, 500, "星%d 先手 %s / 後手 %s ｜%d局 先手勝 %.1f 分 %.1f 後手勝 %.1f 平均 %.1f手 星を使った数 先手 %.2f 後手 %.2f", j.st, NM[j.A], NM[j.B], N, 100. * w / N, 100. * (N - w - l) / N, 100. * l / N, double(len) / N, double(u0) / N, double(u1) / N); out[k] = s; } });
  for (auto &t : th) t.join(); for (auto &s : out) puts(s.c_str());
}
