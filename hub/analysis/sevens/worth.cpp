// いちばんよい札でも「先に自分の札が own 枚、相手の札が ot 枚」のとき、出すのと止めるのとではどちらが得か。
// 自分は「列の枚数で選び3回止める」打ちかた。同じ局面から両方をためし、つづきを打たせて順位の差をとる。  ./worth 局数 つづきの回数
#include "sev.hpp"
int main(int c, char **a) {
  init(); int N = atoi(a[1]), K = atoi(a[2]); Pol E{EVAL, 3, 9}; E.th = .01; struct O { const char *n; Pol p; }; O op[2] = {{"よわい", {FAR_}}, {"列の枚数で選び3回止める", E}}; struct A { double s = 0, s2 = 0; long n = 0; }; std::mutex mu;
  for (auto &o : op) { static A z[6][6], y[3], e[3]; for (auto &x : z) for (auto &t : x) t = A(); for (auto &t : y) t = A(); for (auto &t : e) t = A();
    par(64, [&](int k) { G g(k + 7); A l[6][6], ly[3], le[3]; for (int i = 0; i < N / 64; i++) { St s; deal(s, 4, g); Pol w[4] = {E, o.p, o.p, o.p}; int p = 0, held[4] = {0};
        while (p >= 0) { int mv[H], m = s.legal(p, mv);
          if (p == 0 && m && s.ps[0] < MAXPASS && s.n[0] > 1) { Pol nh = E; nh.hold = 0; int ch = pick(s, 0, nh, g, 0), me, ot; s.behind(0, ch, me, ot); double d = 0;
            for (int t = 0; t < 2; t++) for (int r = 0; r < K; r++) { St x = s; if (t) x.pass(0); else x.place(0, ch); for (int q = 0; (q = x.next(q)) >= 0;) { int cc = pick(x, q, w[q], g, 0); if (cc < 0) x.pass(q); else x.place(q, cc); } d += (t ? -1 : 1) * x.rank(0); }
            d /= K; auto ad = [&](A &t) { t.s += d; t.s2 += d * d; t.n++; }; ad(l[me][ot]); if (3 * me - ot < 0) { ad(ly[s.ps[0]]); ad(le[s.n[0] >= 9 ? 0 : s.n[0] >= 5 ? 1 : 2]); } }
          int cc = pick(s, p, w[p], g, held[p]); if (cc < 0) s.pass(p); else s.place(p, cc); p = s.next(p); } }
      std::lock_guard<std::mutex> L(mu); auto mg = [](A &x, A &t) { x.s += t.s; x.s2 += t.s2; x.n += t.n; }; for (int i = 0; i < 6; i++) for (int j = 0; j < 6; j++) mg(z[i][j], l[i][j]); for (int i = 0; i < 3; i++) mg(y[i], ly[i]), mg(e[i], le[i]); });
    printf("== 相手: %s 3人（数字は、止めたときに順位がどれだけ上がるか。負なら損）\n", o.n); auto pr = [](A &t) { double m = t.s / t.n; printf(" %ld回 %+.3f 標準誤差 %.3f\n", t.n, m, std::sqrt((t.s2 / t.n - m * m) / t.n)); };
    for (int i = 0; i < 6; i++) for (int j = 0; j < 6; j++) if (z[i][j].n > 200) { printf("自分 %d 相手 %d ｜", i, j); pr(z[i][j]); }
    for (int i = 0; i < 3; i++) { printf("止めてよい形で、%d回目のパス ｜", i + 1); pr(y[i]); } const char *nm[3] = {"9枚以上", "5〜8枚", "4枚以下"}; for (int i = 0; i < 3; i++) { printf("止めてよい形で、手札%s ｜", nm[i]); pr(e[i]); } }
}
