// 論文の値の再現と、盤のつくりの検算。
#include "rev.hpp"
static U perft(const Board &z, U P, U O, int d) { if (!d) return 1; U E = z.B & ~(P|O), m = moves(P,O,E); if (!m) return moves(O,P,E) ? perft(z,O,P,d-1) : 1; U n = 0; for (U r = m; r;) { U q = r & -r; r ^= q; U f = flips(q,P,O); n += perft(z, O&~f, P|q|f, d-1); } return n; }
// 枝刈りも表も使わない、いちばん素朴な読み（4×4と星つきの検算用）
static int plain(const Solver &s, U P, U O, U S) { U E = s.z.B & ~(P|O), m = moves(P,O,E); if (!m) return moves(O,P,E) ? -plain(s,O,P,S) : s.fin(P,O); int b = -99; for (U r = m; r;) { U q = r & -r; r ^= q; U f = flips(q,P,O), P2 = P|q|f, O2 = O&~f; int v = (q & S) && moves(P2,O2,s.z.B&~(P2|O2)) ? plain(s,P2,O2,S^q) : -plain(s,O2,P2,S&~q); b = std::max(b,v); } return b; }
int main() { setbuf(stdout,0);
  Board e = mk(8,8); const U want[] = {1,4,12,56,244,1396,8200,55092,390216,3005288,24571284}; int bad = 0; for (int d = 0; d <= 10; d++) bad += perft(e,e.b,e.w,d) != want[d];
  printf("8x8 手順の数 0〜10手目 ちがい %d\n", bad);
  TT tt(24);
  struct { int H, W; bool c; int v; } P[] = {{4,4,1,-8},{4,6,1,16},{4,8,1,32},{4,4,0,-3},{4,6,0,18},{4,8,0,32}};
  for (auto &p : P) { Board z = mk(p.H,p.W,p.c); tt.clear(); Solver s(z,&tt); auto t = std::chrono::steady_clock::now(); int v = s.go(z.b,z.w,0,-98,98); printf("%dx%d %s 計算 %+d 論文 %+d %s 局面 %llu %.2f秒\n", p.H,p.W,p.c?"たがいちがい":"縦ならび",v,p.v,v==p.v?"一致":"ちがう",(unsigned long long)s.nodes,std::chrono::duration<double>(std::chrono::steady_clock::now()-t).count()); }
  setbuf(stdout,0); TT t2(16); Board z = mk(4,4); U fr = z.B & ~z.center; int n = 0, ng = 0; for (U S = fr;; S = (S-1) & fr) { t2.clear(); if (pop(S) <= 4 || S == fr) { Solver s(z,&t2); n++; ng += s.go(z.b,z.w,S,-98,98) != plain(s,z.b,z.w,S); } if (!S) break; }
  printf("4x4 星つき 素朴な読みとの照合 %d 通り ちがい %d\n", n, ng);
}
