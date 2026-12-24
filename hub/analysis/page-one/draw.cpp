// 最初の周の2番目の人が、出せない確率と引く枚数。式と、実際に配った結果をくらべる
#include "po.hpp"
int main(int c, char **a) { long N = atol(a[1]); double p = 1; for (int i = 0; i < 4; i++) p *= (52 - 13 - i) / double(52 - i); printf("式: 出せない確率 %.2f 引く枚数の平均 %.2f\n", 100 * p, 49. / 14); // 見えない52枚のうち出せる札は13枚。引くときは48枚の中の13枚
  double v = 0, d = 0, n = 0; mutex mu; par_(16, [&](int k) { G g(k + 77); double V = 0, D = 0, M = 0; for (long i = 0; i < N / 16; i++) { St s; s.init(g, 0); U m = s.h[0] & ~J1; int j = g.r(pc(m)); while (j--) m &= m - 1; s.play(lo(m), 0, g); M++; if (!s.legal(1)) { V++; s.need(g); D += s.dr[1]; } } lock_guard<mutex> l(mu); v += V; d += D; n += M; }); printf("配って確かめた: 出せない確率 %.2f 引く枚数の平均 %.2f （%.0f回）\n", 100 * v / n, d / v, n); }
