// 返せる札がA・2・ジョーカーしかないとき、出すのとパスするのとではどちらが得か。同じ局面から両方をためす。  ./worth 局数 つづきの回数
#include "dai.hpp"
int main(int c, char **a) {
  int N = atoi(a[1]), K = atoi(a[2]); Pol R = osusume(), I = R; I.atJ = 99; struct A { double s = 0, s2 = 0; long n = 0; void add(double d) { s += d; s2 += d * d; n++; } void mg(const A &x) { s += x.s; s2 += x.s2; n += x.n; } }; std::mutex mu; const char *nm[3] = {"A", "2", "ジョーカー"}, *hn[4] = {"10枚以上", "7〜9枚", "4〜6枚", "3枚以下"};
  struct O { const char *n; Pol p; }; for (O o : {O{"ふつう", {L2}}, O{"おすすめ", R}}) { A z[3][4]; par_(64, [&](int k) { G g(k + 3); A l[3][4]; Pol w[4] = {R, o.p, o.p, o.p}; for (int i = 0; i < N / 64; i++) { St s; deal(s, 4, g);
        for (;;) { if (s.cur == 0 && s.fc == 1 && s.fr != JK && s.n[0] > 1) { Mv m = par(s, I); int t = m.r == JK ? 2 : m.n() && s.e(m.r) == R2 ? 1 : m.n() && s.e(m.r) == RA ? 0 : -1; if (t >= 0) { double d = 0; for (int u = 0; u < 2; u++) for (int q = 0; q < K; q++) { St x = s; if (u) x.pass(); else x.play(m, g); run(x, w, g); d += (u ? 1 : -1) * x.rank(0); } l[t][s.n[0] >= 10 ? 0 : s.n[0] >= 7 ? 1 : s.n[0] >= 4 ? 2 : 3].add(d / K); } }
          Mv m = pick(s, w[s.cur], g); if (!m.n()) s.pass(); else if (!s.play(m, g)) break; if (!s.n[0]) break; } }
      std::lock_guard<std::mutex> L(mu); for (int i = 0; i < 3; i++) for (int j = 0; j < 4; j++) z[i][j].mg(l[i][j]); });
    printf("== 相手: %s 3人（数字は、出したほうが順位がどれだけ上か。負なら残すほうが得）\n", o.n); for (int i = 0; i < 3; i++) for (int j = 0; j < 4; j++) { A &x = z[i][j]; double m = x.s / x.n; printf("%s 手札%s ｜%ld回 %+.3f 標準誤差 %.3f\n", nm[i], hn[j], x.n, m, std::sqrt((x.s2 / x.n - m * m) / x.n)); } }
}
