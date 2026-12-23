// おかわりマスを4つ置いたとき、最善どうしの勝ち負けがどう変わるか。  ./stars H W 標本数(0=全部)
#include "rev.hpp"
#include <random>
int main(int c, char **a) {
  // 角・中央の4マス・最初に置ける4マスには、星を出さない
  int H = atoi(a[1]), W = atoi(a[2]), K = atoi(a[3]); Board z = mk(H,W); U fr = z.B & ~z.center & ~z.corner & ~moves(z.b,z.w,z.B&~z.center); std::vector<U> cells, set;
  for (U r = fr; r; r &= r-1) cells.push_back(r & -r); int n = cells.size();
  for (int i=0;i<n;i++) for (int j=i+1;j<n;j++) for (int k=j+1;k<n;k++) for (int l=k+1;l<n;l++) set.push_back(cells[i]|cells[j]|cells[k]|cells[l]);
  size_t all = set.size(); if (K) { std::mt19937 g(7); std::shuffle(set.begin(), set.end(), g); set.resize(K); }
  std::vector<int> v(set.size()); std::atomic<size_t> nx{0}; std::vector<std::thread> th;
  for (int t=0;t<4;t++) th.emplace_back([&]{ TT tt(H*W>24?22:16); Solver s(z,&tt); for (size_t i; (i = nx++) < set.size();) v[i] = K ? s.go(z.b,z.w,set[i],-1,1) : s.go(z.b,z.w,set[i],-98,98); });
  for (auto &x : th) x.join();
  int w=0,d=0,l=0; double m=0; for (int x : v) { w += x>0; d += x==0; l += x<0; m += x; }
  printf("%dx%d 星4つの置きかた %zu 通りのうち %zu 通り  先手勝ち %d 引き分け %d 後手勝ち %d", H,W,all,set.size(),w,d,l); if (!K) printf("  石差の平均 %+.2f", m/set.size()); puts("");
  TT tt(22); Solver s(z,&tt); if (!K) printf("  星なし %+d\n", s.go(z.b,z.w,0,-98,98));
}
