// 6×6。値が v かどうかを、狭い窓で確かめる。4本の糸で同じ表を使う。  ./six 縦ならびか(0/1)
#include "rev.hpp"
int main(int c, char **a) {
  bool cross = c < 2 || atoi(a[1]) == 0; Board z = mk(6,6,cross); TT tt(27); int want = cross ? -4 : -2;
  for (int k = 0; k < 2; k++) {      // v >= want か、 v > want か
    int al = k ? want : want - 1; std::atomic<bool> stop{false}; std::atomic<int> res{-99}; std::atomic<U> nodes{0}; auto t = std::chrono::steady_clock::now(); std::vector<std::thread> th;
    for (int i = 0; i < 4; i++) th.emplace_back([&, i] { Solver s(z,&tt); s.stop = &stop; s.seed = i; int v = s.go(z.b,z.w,0,al,al+1); if (!stop.exchange(true)) res = v; nodes += s.nodes; });
    for (auto &x : th) x.join();
    printf("6x6 %s 黒の石差が %+d %s: %s（局面 %llu、%.0f秒）\n", cross?"たがいちがい":"縦ならび", want, k?"より大きい":"以上", res.load() > al ? "はい" : "いいえ", (unsigned long long)nodes.load(), std::chrono::duration<double>(std::chrono::steady_clock::now()-t).count()); fflush(stdout);
  }
}
