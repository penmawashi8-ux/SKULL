// 相手の活三（・●●●・）を、どちら側で止めるのがよいか。止めないとどうなるか。星なし。
// 対戦の途中から局面を集め、それぞれの手のあとを「四の連続を読む」どうしで最後まで打たせる。
// ./three 局面数 つづきの局数 種
#include "play.hpp"
#include <mutex>
#include <array>
struct A { double s = 0, s2 = 0; long n = 0; void add(double d) { s += d; s2 += d * d; n++; } double m() const { return s / n; } double se() const { return std::sqrt((s2 / n - m() * m()) / n); } void add(const A &o) { s += o.s; s2 += o.s2; n += o.n; } };
struct Tot { A end, best, worst, leave, room, foe, own, roomMore, foeMore, ownMore, line, lineMore, gap, both, one, oneBad, none, noneV; };
static int WHO = READNS;
static double finish(Pos P, int p, int me, int K, G &g, VCF &V, int m) {   // p が m に打ったあと。me から見て 勝ち1 引き分け0.5
  double t = 0; static thread_local Game q; q.V = &V; memset(q.star, 0, sizeof q.star);
  for (int k = 0; k < K; k++) { q.P = P; int t0 = p, x = m; for (;;) { q.P.put(x, t0); if (line5(q.P, x, t0)) { t += t0 == me; break; } if (q.P.n == NN) { t += .5; break; } t0 ^= 1; x = pick(WHO, t0, q, g); } }
  return t / K;
}
int main(int c, char **a) {
  init(); int N = atoi(a[1]), K = atoi(a[2]), seed = atoi(a[3]), who = c > 4 ? atoi(a[4]) : (int)READNS, T = getenv("TH") ? atoi(getenv("TH")) : 4; Tot all; WHO = who; std::mutex mu; std::atomic<int> got{0}; std::vector<std::thread> th; long same = 0;
  for (int t = 0; t < T; t++) th.emplace_back([&, t] {
    G g(seed * 100 + t); VCF V; Tot z; static thread_local Game q; q.V = &V;
    while (got < N) {
      q.P.clear(); memset(q.star, 0, sizeof q.star); bool took = false;
      for (int p = 0; !took; p ^= 1) {
        Pos &P = q.P; int f[2];
        if (P.n > 5 && P.mx(p) < V4 && P.mx(1 - p) < V5 && P.mx(1 - p) >= VO4) {   // 自分に四がなく、相手に活三がある
          std::vector<std::array<int, 3>> L; for (int i = 0; i < NN; i++) if (P.b[i] == 2 - p) for (int d = 0; d < 4; d++) { int r = i / S, e = i % S; auto at = [&](int k) { int x = r + DR[d] * k, y = e + DC[d] * k; return x < 0 || y < 0 || x >= S || y >= S ? 9 : (int)P.b[x * S + y]; }; if (at(1) == 2 - p && at(2) == 2 - p && at(-1) == 0 && at(3) == 0 && (at(-2) == 0 || at(4) == 0)) L.push_back({i, d, 0}); }
          if (L.size() == 1) {
            int i = L[0][0], d = L[0][1], st = DR[d] * S + DC[d], e[2] = {i - st, i + 3 * st}; double v[2]; int room[2], foe[2], own[2], ln[2];
            // 活四をつくれる所が、この三の両端だけのとき（ほかに攻めが重なっていない）
            bool only = true; for (int m = 0; m < NN; m++) if (P.v[1 - p][m] >= VO4 && m != e[0] && m != e[1]) only = false;
            if (only) {
              for (int k = 0; k < 2; k++) {
                int s = k ? 1 : -1, r = e[k] / S, y = e[k] % S; room[k] = 0; for (int j = 1; j < S; j++) { int x = r + DR[d] * s * j, w = y + DC[d] * s * j; if (x < 0 || w < 0 || x >= S || w >= S) break; room[k]++; }
                foe[k] = own[k] = 0; for (int x = std::max(0, r - 2); x <= std::min(S - 1, r + 2); x++) for (int w = std::max(0, y - 2); w <= std::min(S - 1, y + 2); w++) { int m = x * S + w; if (m == i || m == i + st || m == i + 2 * st) continue; foe[k] += P.b[m] == 2 - p; own[k] += P.b[m] == p + 1; }
                ln[k] = 0; for (int z = 0; z < 4; z++) if (z != d) { int o, n = run(P.b, e[k], 1 - p, z, o); ln[k] += n >= 4 ? 1000 : n == 3 ? (o == 2 ? 300 : 30) : n == 2 ? (o == 2 ? 10 : 1) : 0; }   // その端に相手が置いたとき、ほかの向きにできる形
                v[k] = finish(P, p, p, K, g, V, e[k]);
              }
              int m = -1; double bs = -1; for (int x = 0; x < NN; x++) if (!P.b[x] && x != e[0] && x != e[1]) { P.put(x, p); bool ok = P.mx(1 - p) >= VO4; P.undo(x, p); if (!ok) continue; double w = ev(P.b, x, p) + u(g); if (w > bs) bs = w, m = x; }
              for (int k = 0; k < 2; k++) z.end.add(v[k]);
              { double w[2]; for (int k = 0; k < 2; k++) w[k] = finish(P, p, p, K, g, V, e[k]); int hi = v[0] > v[1] || (v[0] == v[1] && (g() & 1)) ? 0 : 1; z.best.add(w[hi]); z.worst.add(w[1 - hi]); z.gap.add(w[hi] - w[1 - hi]); }   // 選ぶ対局と採点する対局を分ける
              { bool lose[2]; for (int k = 0; k < 2; k++) { P.put(e[k], p); lose[k] = V.win(P, 1 - p, 100000); P.undo(e[k], p); } int n = lose[0] + lose[1]; z.both.add(n == 2); z.none.add(n == 0); z.one.add(n == 1); if (n == 1) { z.oneBad.add(v[lose[0] ? 0 : 1]); z.noneV.add(v[lose[0] ? 1 : 0]); } } if (m >= 0) z.leave.add(finish(P, p, p, K, g, V, m));
              auto cmp = [&](const int *q, A &diff, A &lv) { if (q[0] != q[1]) { int hi = q[1] > q[0]; diff.add(v[hi] - v[1 - hi]); lv.add(v[hi]); } }; cmp(room, z.room, z.roomMore); cmp(foe, z.foe, z.foeMore); cmp(own, z.own, z.ownMore); cmp(ln, z.line, z.lineMore);
              got++; took = true;
            }
          }
        }
        (void)f; if (took) break; int m = u(g) < .15 ? pick(FAR_, p, q, g) : pick(u(g) < .5 ? C2 : NOSTAR, p, q, g); P.put(m, p); if (line5(P, m, p) || P.n == NN) break;
      }
    }
    std::lock_guard<std::mutex> l(mu); all.end.add(z.end); all.best.add(z.best); all.worst.add(z.worst); all.leave.add(z.leave); all.room.add(z.room); all.foe.add(z.foe); all.own.add(z.own); all.roomMore.add(z.roomMore); all.foeMore.add(z.foeMore); all.ownMore.add(z.ownMore); all.line.add(z.line); all.lineMore.add(z.lineMore); all.gap.add(z.gap); all.both.add(z.both); all.none.add(z.none); all.one.add(z.one); all.oneBad.add(z.oneBad); all.noneV.add(z.noneV);
  });
  for (auto &t : th) t.join(); (void)same;
  printf("局面 %ld 各手 %d 局  受ける側の得点（勝ち1・引き分け0.5、%%）\n", all.end.n / 2, K);
  auto o = [](const char *n, const A &x) { printf("%s ｜%ld 局面 平均 %.1f 標準誤差 %.2f\n", n, x.n, 100 * x.m(), 100 * x.se()); };
  o("両端の平均", all.end); o("よいほうの端", all.best); o("わるいほうの端", all.worst); o("よい端とわるい端の差", all.gap); o("割合: どちらで止めても四の連続で負け", all.both); o("割合: 片方だけ四の連続で負け", all.one); o("割合: どちらも四の連続では負けない", all.none); o("片方だけ負けるとき、負けるほうを止めた", all.oneBad); o("片方だけ負けるとき、もう片方を止めた", all.noneV); o("止めずに攻める", all.leave);
  o("差: 端まで遠いほう−近いほう", all.room); o("差: 相手の石が多いほう−少ないほう", all.foe); o("差: 自分の石が多いほう−少ないほう", all.own); o("端まで遠いほうを止める", all.roomMore); o("相手の石が多いほうを止める", all.foeMore); o("自分の石が多いほうを止める", all.ownMore); o("差: 相手の別の列とつながるほう−そうでないほう", all.line); o("相手の別の列とつながるほうを止める", all.lineMore);
}
