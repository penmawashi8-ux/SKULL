// crosscheck 用: 人(0 組も崩し、いつもいちばん弱い札 / 1 K以下の組は崩さず、2・A・ジョーカーは手札10枚以下から) 対 CPU 3人。  ./site 局数 人 CPU
#include "dai.hpp"
int main(int c, char **a) { int N = atoi(a[1]); Pol h{PAR}; h.danger = false; h.atJ = 99; if (atoi(a[2])) h.keep = 11, h.at2 = h.atA = h.atJ = 10; Pol o{atoi(a[3])}; Acc z; std::mutex mu; par_(32, [&](int k) { G g(k + 5); Acc t; for (int i = 0; i < N / 32; i++) { Pol w[4] = {h, o, o, o}; St s; deal(s, 4, g); run(s, w, g); t.add(s.rank(0), 4); } std::lock_guard<std::mutex> L(mu); z.mg(t); }); printf("%.5f %.5f %.5f\n", z.m(), z.se(), z.w / z.n); }
