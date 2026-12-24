// crosscheck.cjs から呼ぶ。site 人数 将軍のうその割合(-1ならCPUと同じ) CPUの版(1=今 2=直す前) → 席0の勝つ割合
#include "cp.hpp"
int main(int c, char** v) { int n = atoi(v[1]); double x = atof(v[2]); Pol op, me; op.site = atoi(v[3]); if (x < 0) me = op; else me.theta = 0.1, me.tax = x; const Pol* q[6]; for (int i = 0; i < 6; i++) q[i] = i ? &op : &me; rng.seed(77 + n); int w = 0, M = 400000; for (int g = 0; g < M; g++) { Game G; G.deal(n, q); w += G.play() == 0; } printf("%.5f", double(w) / M); }
