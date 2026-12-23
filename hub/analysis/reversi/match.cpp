// 8×8 で、打ちかたどうしを戦わせる。CPU の3段階は public/play/reversi/index.html の写し。
// ./match 局数 星の数(0/4) 種
#include "rev.hpp"
#include <random>
static const int WT[64] = {120,-20,20,5,5,20,-20,120,-20,-40,-5,-5,-5,-5,-40,-20,20,-5,15,3,3,15,-5,20,5,-5,3,3,3,3,-5,5,5,-5,3,3,3,3,-5,5,20,-5,15,3,3,15,-5,20,-20,-40,-5,-5,-5,-5,-40,-20,120,-20,20,5,5,20,-20,120};
static const Board z = mk(8,8); static const U MID = 0x3C3C3C3C0000ULL;   // 星を出さない中央4×4（最初の番で全滅させられるのを防ぐ。early.cpp）
 typedef std::mt19937 G; static double u(G &g) { return std::uniform_real_distribution<>()(g); }
enum { RND, CPU2, CPU3, MINF, MINMAX, MAXMIN, MOB, RING, RINGMAX, RINGMIN, RINGMOB, STARALL, STARSAFE, READ, NP };
static const char *NM[] = {"よわい","ふつう","つよい","いつも少なく取る","序盤だけ少なく、あとは多く","序盤だけ多く、あとは少なく","相手の置ける所を減らす","角は取る・角のまわりは避ける","角のまわりを避けて多く取る","角のまわりを避けて少なく取る","角のまわりを避けて相手の置ける所を減らす","星はどこでも取る","角のまわり以外の星は取る","4手先まで読む"};
// 空いている角の、となりのマス
static U ring(U P, U O) { U r = 0, e = z.corner & ~(P|O); r |= sh<0>(e)|sh<1>(e)|sh<2>(e)|sh<3>(e)|sh<4>(e)|sh<5>(e)|sh<6>(e)|sh<7>(e); return r; }
static int ev(U P, U O) { U E = ~(P|O); auto w = [&](U x) { return 25*pop(x & z.corner) - 8*pop(x & z.X & ring(P,O)) - 3*pop(x & z.C & ring(P,O)); }; return 2*(pop(moves(P,O,E)) - pop(moves(O,P,E))) + w(P) - w(O); }
static int ab(U P, U O, int d, int al, int be) { U m = moves(P,O,~(P|O)); if (!m) { if (!moves(O,P,~(P|O))) return 1000*(pop(P)-pop(O)); return -ab(O,P,d,-be,-al); } if (!d) return ev(P,O); for (U r=m;r;r&=r-1) { U q=r&-r, f=flips(q,P,O); al = std::max(al, -ab(O&~f,P|q|f,d-1,-be,-al)); if (al>=be) break; } return al; }
int pick(int who, U P, U O, U S, G &g) {
  U m = moves(P,O,~(P|O)); if (who == RND) { int k = g() % pop(m); while (k--) m &= m-1; return __builtin_ctzll(m); }
  int e = 64 - pop(P|O); bool early = e > 40; U R = ring(P,O); double bs = -1e18; int b = -1;
  for (U r=m;r;r&=r-1) {
    U q = r&-r, f = flips(q,P,O); int i = __builtin_ctzll(q), n = pop(f); double s = 0; auto opp = [&]{ return pop(moves(O&~f,P|q|f,~(P|O|q))); };
    double safe = (q & z.corner) ? 1000 : (q & R) ? -1000 : 0;
    switch (who) {
      case CPU2: s = n + 2*u(g); break; case CPU3: s = WT[i] + 2*n + ((q&S)?18:0); break;
      case MINF: s = -n; break; case MINMAX: s = early ? -n : n; break; case MAXMIN: s = early ? n : -n; break; case MOB: s = -opp(); break;
      case RING: s = safe; break; case RINGMAX: s = safe + n; break; case RINGMIN: s = safe - n; break; case RINGMOB: s = safe - opp(); break;
      case STARALL: s = safe - opp() + ((q&S)?1500:0); break; case STARSAFE: s = safe - opp() + ((q&S)&&!(q&R)?100:0); break;
      case READ: s = -ab(O&~f,P|q|f,3,-100000,100000); break;
    }
    if (who != CPU3 && who != CPU2) s += u(g)*.5;
    if (s > bs) bs = s, b = i;
  }
  return b;
}
struct Rec { int d; int at[65]; };   // d: 黒-白、at[n]: 石が n 個のときの 黒-白
static Rec game(int A, int B, int stars, G &g) {
  U b = z.b, w = z.w, S = 0; while (pop(S) < stars) { U q = 1ULL << (g() % 64); if (!(q & (z.corner|MID))) S |= q; }
  int t = 0; Rec r{}; 
  for (;;) {
    r.at[pop(b|w)] = pop(b) - pop(w); U &P = t ? w : b, &O = t ? b : w; U E = ~(b|w);
    if (!moves(P,O,E)) { if (!moves(O,P,E)) break; t ^= 1; continue; }
    U q = 1ULL << pick(t ? B : A, P, O, S, g), f = flips(q,P,O); P |= q|f; O &= ~f;
    bool again = (q & S) && moves(P,O,~(b|w)); S &= ~q; if (!again) t ^= 1;
  }
  r.d = pop(b) - pop(w); return r;
}
#ifndef NOMAIN
int main(int c, char **a) {
  int N = atoi(a[1]), st = atoi(a[2]), seed = atoi(a[3]); std::vector<std::pair<int,int>> J;
  if (c > 5) { G g(seed); int A = atoi(a[4]), B = atoi(a[5]); long w=0,l=0; for (int i=0;i<N;i++) { int d = game(A,B,st,g).d; w += d>0; l += d<0; } printf("%.6f %.6f\n", double(w)/N, double(l)/N); return 0; }   // 黒=A 白=B だけを見る（crosscheck 用）
  for (int i=0;i<NP;i++) for (int j : {CPU2, CPU3}) if (i != j && (st || (i != STARALL && i != STARSAFE))) J.push_back({i,j});
  for (auto p : std::vector<std::pair<int,int>>{{MINF,MINMAX},{MINF,MAXMIN},{MINMAX,MAXMIN},{MINF,RND},{CPU2,RND},{CPU3,RND},{RINGMIN,RINGMAX},{RINGMOB,RINGMIN},{RINGMOB,RINGMAX},{MOB,MINF},{RINGMOB,MOB},{READ,RINGMOB}}) J.push_back(p);
  if (st) for (auto p : std::vector<std::pair<int,int>>{{STARSAFE,RINGMOB},{STARALL,RINGMOB},{STARSAFE,STARALL}}) J.push_back(p);
  for (int i : {RND,CPU2,CPU3,RINGMOB,STARSAFE,READ}) J.push_back({i,i});
  std::vector<std::string> out(J.size()); std::atomic<size_t> nx{0}; std::vector<std::thread> th;
  for (int t=0;t<4;t++) th.emplace_back([&]{ for (size_t k; (k = nx++) < J.size();) {
    G g(seed*1000+k); auto [A,B] = J[k]; int n = (A==READ||B==READ) ? N/10 : N; long w=0,l=0,bw=0,bl=0,few[4]={},fn[4]={}; double df=0;
    for (int i=0;i<n;i++) { Rec r = i&1 ? game(B,A,st,g) : game(A,B,st,g); int d = i&1 ? -r.d : r.d; w += d>0; l += d<0; df += d; bw += r.d>0; bl += r.d<0;
      if (r.d) for (int q=0;q<4;q++) { int x = r.at[24+10*q]; if (x) { fn[q]++; few[q] += (x>0) != (r.d>0); } } }
    char s[600]; if (A != B) snprintf(s,600,"%s 対 %s %d局 勝 %.1f 分 %.1f 負 %.1f 石差 %+.1f",NM[A],NM[B],n,100.*w/n,100.*(n-w-l)/n,100.*l/n,df/n);
    else snprintf(s,600,"同じ者どうし %s %d局 先手勝 %.1f 分 %.1f 後手勝 %.1f ｜石が少ない側が勝った割合 20手目 %.1f 30手目 %.1f 40手目 %.1f 50手目 %.1f",NM[A],n,100.*bw/n,100.*(n-bw-bl)/n,100.*bl/n,100.*few[0]/fn[0],100.*few[1]/fn[1],100.*few[2]/fn[2],100.*few[3]/fn[3]);
    out[k] = s; } });
  for (auto &x : th) x.join(); printf("== 星 %d つ\n", st); for (auto &s : out) puts(s.c_str());
}
#endif
