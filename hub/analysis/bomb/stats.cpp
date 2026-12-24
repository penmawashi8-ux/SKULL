// 新しい「むずかしい」どうしの対戦のようす。 stats 表 試合数
#include "bm.hpp"
struct Z { double f[6] = {}, fn[6] = {}, openers = 0, tot = 0, clean = 0, amt = 0, over = 0, raise = 0, rc = 0; };
// 1ラウンド目だけを見る
struct Spy : Tbl { Z z; bool on = true; int start = 0; Spy(const Tab* t) : Tbl(t) {}
  int place(const G& g, int p, bool open) override { int a = Tbl::place(g, p, open); if (on) { int k = (p - start + g.n) % g.n; if (!g.c[p]) z.f[k] += a == -2, z.fn[k]++; if (a > 0) z.openers++, z.tot += g.tot(), z.clean += !g.bpos(p), z.amt += a, on = false; } return a; } };
int main(int c, char** v) { Tab T = load(v[1]); long M = atol(v[2]);
  for (int n = 2; n <= 6; n++) { rng.seed(n); Spy s(&T); Tbl t(&T); Pol* P[6]; for (auto& x : P) x = &s; Log L; double w[6] = {}; for (long i = 0; i < M; i++) { s.on = true; s.start = 0; w[play(n, P, 0, &L)]++; } Z& z = s.z;
    printf("%d人 1枚目に爆弾 始める人 %.1f 最後の人 %.1f 平均", n, 100 * z.f[0] / z.fn[0], 100 * z.f[n - 1] / z.fn[n - 1]); double a = 0, b = 0; for (int k = 0; k < n; k++) a += z.f[k], b += z.fn[k]; printf(" %.1f 始まる総数 %.2f 言い出した人の山がりんごだけ %.1f 最初の宣言 %.2f 失敗 %.1f うち自分の爆弾 %.1f ラウンド数 %.2f 始める人の優勝 %.1f 最後の人の優勝 %.1f 表にない %.2f\n", 100 * a / b, z.tot / z.openers, 100 * z.clean / z.openers, z.amt / z.openers, 100 * L.fails / L.rounds, 100 * L.own / L.fails, L.rounds / M, 100 * w[0] / M, 100 * w[n - 1] / M, 100.0 * s.miss / s.all); }
  // 前の「むずかしい」どうし
  for (int n = 2; n <= 6; n++) { rng.seed(n); Old o(2); Pol* P[6]; for (auto& x : P) x = &o; Log L; for (long i = 0; i < M; i++) play(n, P, i % n, &L); printf("前の%d人 失敗 %.1f うち自分の爆弾 %.1f\n", n, 100 * L.fails / L.rounds, 100 * L.own / L.fails); }
}
