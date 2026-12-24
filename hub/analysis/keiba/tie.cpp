// 馬番ごとの勝つ割合（直す前と今）。tie レース数
#include "kb.hpp"
#include <future>
#include <array>
int main(int c, char** v) { long M = atol(v[1]); for (int old = 1; old >= 0; old--) { future<array<long, 9>> f[4]; for (int t = 0; t < 4; t++) f[t] = async(launch::async, [=] { rng.seed(10 * old + t); array<long, 9> a{}; Race r; for (long i = 0; i < M / 4; i++) { entry(r); run(r, old); a[r.ord[0]]++; a[8] += r.dead; } return a; }); long a[9] = {}; for (auto& x : f) { auto b = x.get(); for (int i = 0; i < 9; i++) a[i] += b[i]; } printf("%s 馬番ごとの1着", old ? "直す前" : "今"); for (int i = 0; i < 8; i++) printf(" %.3f", 100.0 * a[i] / M); printf(" 1着が同じ瞬間 %.2f\n", 100.0 * a[8] / M); } }
