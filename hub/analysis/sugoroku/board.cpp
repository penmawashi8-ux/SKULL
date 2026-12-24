// 毎回変わる盤のうち、最後まで進めなくなる盤を数える。 board 回数
#include "su.hpp"
#include <future>
#include <array>
typedef array<long, 6> A;
int main(int c, char** v) {
  long M = atol(v[1]); future<A> f[4];
  for (int t = 0; t < 4; t++) f[t] = async(launch::async, [=] { rng.seed(7 + t); A n{}; for (long i = 0; i < M / 4; i++) { Board b = rawBoard(); bool g = canGoal(b), l = noLock(b); n[0] += !g; n[1] += !canGoal(b, false); n[2] += !l; n[5] += !g || !l; if (g && !l) for (int k = 2; k <= 4; k += 2) if (play(b, k, true, 200000).win < 0) n[k == 2 ? 3 : 4]++; } return n; });
  A n{}; for (auto& x : f) { A r = x.get(); for (int i = 0; i < 6; i++) n[i] += r[i]; }
  const char* N[6] = {"出られない場所がある", "ふりだしからゴールできない", "追い出し合いになりうる", "そのうち2人で終わらなかった", "そのうち4人で終わらなかった", "置き直す盤の合計"};
  for (int i = 0; i < 6; i++) printf("%s %ld / %ld\n", N[i], n[i], M);
}
