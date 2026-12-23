// 速い表（gomo.hpp）で見分けた五・四・活四を、1つずつ並びを数える素朴な方法と比べる
#include "gomo.hpp"
static Pos P;
static bool five(int m, int p) { for (int d = 0; d < 4; d++) { int c = 1; for (int s = -1; s < 2; s += 2) for (int j = 1;; j++) { int r = m / S + DR[d] * j * s, q = m % S + DC[d] * j * s; if (r < 0 || q < 0 || r >= S || q >= S || P.b[r * S + q] != p + 1) break; c++; } if (c >= 5) return true; } return false; }
int main() {
  init(); std::mt19937 g(1); long n = 0, bad = 0;
  for (int t = 0; t < 20000; t++) {
    P.clear(); int k = g() % 50 + 4; for (int i = 0; i < k; i++) { int m; do m = g() % NN; while (P.b[m]); P.put(m, i & 1); }
    for (int m = 0; m < NN; m++) if (!P.b[m]) for (int p = 0; p < 2; p++) { n++; if (five(m, p) != (P.v[p][m] >= V5)) { bad++; continue; } if (P.v[p][m] >= V5) continue; int e[2]; if (P.five(p, e)) continue; P.put(m, p); int c = 0; for (int q = 0; q < NN; q++) if (!P.b[q] && five(q, p)) c++; P.undo(m, p); if ((P.v[p][m] >= 2 * V4) != (c >= 2) || (P.v[p][m] >= V4) != (c >= 1)) bad++; }
  }
  printf("五・四・活四の表: %ld マス ちがい %ld\n", n, bad); return bad != 0;
}
