// crosscheck 用: 人(0 いつも弱い札 / 1 おすすめ) 対 CPU、人が先に親。  ./site 局数 人 人数
#include "po.hpp"
int main(int c, char **a) { RU.n = atoi(a[3]); long N = atol(a[1]); Pol h = osu(); if (!atoi(a[2])) h.ld = 1, h.fo = 1, h.jl = h.jf = 0; Pol P[4] = {h, {CPU}, {CPU}, {CPU}}; Acc z; mutex mu; par_(64, [&](int k) { G g(k + 5000); Acc t; for (long i = 0; i < N / 64; i++) { St s; s.init(g, 0); run(s, P, g); t.add(s, 0); } lock_guard<mutex> l(mu); z.mg(t); }); printf("%.3f %.3f %.4f %.4f %.3f\n", z.W(), z.se(), z.M(), z.ms(), z.tr / z.n); }
