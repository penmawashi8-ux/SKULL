// 同じ打ちかた4人で、席・7の枚数・失格の連鎖を見る。  ./luck 局数 CPUが読むときの局数
#include "sev.hpp"
int main(int c, char **a) {
  init(); Pol E{EVAL, 3, 9}; E.th = .01; struct O { const char *n; Pol p; int N; }; O op[] = {{"よわい", {FAR_}, atoi(a[1])}, {"ふつう", {FUTSU}, atoi(a[2])}, {"つよい", {TSUYOI}, atoi(a[2])}, {"列の枚数で選び3回止める", E, atoi(a[1])}}; std::mutex mu;
  for (auto &o : op) { double sr[4] = {0}, sw[4] = {0}, k7[5] = {0}, w7[5] = {0}, fin = 0, bust = 0, none = 0, all = 0, fA = 0; long c7[5] = {0}, n = 0, nA = 0;
    par(64, [&](int k) { G g(k + 11); double r_[4] = {0}, w_[4] = {0}, k_[5] = {0}, x_[5] = {0}, f = 0, b = 0, z = 0, al = 0, fa = 0; long c_[5] = {0}, m = 0, na = 0; for (int i = 0; i < o.N / 64; i++) { St s; deal(s, 4, g); int sv[4]; for (int q = 0; q < 4; q++) sv[q] = 13 - s.n[q]; Pol w[4] = {o.p, o.p, o.p, o.p};
        int p = 0, held = 0, f0 = -1; if (!s.alive(0)) p = s.next(0); while (p >= 0) { int nb = s.nb, cc = pick(s, p, w[p], g, held); if (cc < 0) s.pass(p); else s.place(p, cc); if (nb == 0 && s.nb == 1) f0 = s.nf; p = s.next(p); }
        m++; for (int q = 0; q < 4; q++) { int r = s.rank(q); r_[q] += r; w_[q] += r == 1; k_[sv[q]] += r; x_[sv[q]] += r == 1; c_[sv[q]]++; } f += s.nf; b += s.nb; z += s.nf == 0; al += s.nb == 0; if (f0 >= 0) { na += 3 - f0; fa += s.nf - f0; } }
      std::lock_guard<std::mutex> L(mu); n += m; for (int q = 0; q < 4; q++) sr[q] += r_[q], sw[q] += w_[q]; for (int q = 0; q < 5; q++) k7[q] += k_[q], w7[q] += x_[q], c7[q] += c_[q]; fin += f; bust += b; none += z; all += al; nA += na; fA += fa; });
    printf("== %s 4人 %ld局\n席ごとの1位", o.n, n); for (double x : sw) printf(" %.1f", 100 * x / n); printf("\n席ごとの平均順位"); for (double x : sr) printf(" %.3f", x / n); printf("\n7の枚数ごとの1位"); for (int q = 0; q < 4; q++) printf(" %d枚 %.1f", q, 100 * w7[q] / c7[q]); printf("\nあがる人 %.2f 失格 %.2f 誰もあがらない %.1f 全員あがる %.1f\n最初の失格が出たあと、残りの人があがれる割合 %.1f\n", fin / n, bust / n, 100 * none / n, 100 * all / n, 100 * fA / nA); }
}
