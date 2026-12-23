// おかわりマスのせいで、序盤に相手の石が全部消える対局がどれだけあるか。
// ./early : 星を出さないマスの決めかたごとに、(1) 相手が1回も打たないうちに全滅できる置きかたの割合（全通り）
//           (2) 打ちかたどうしの対戦で、石が20個以下で終わった割合
#define NOMAIN
#include "match.cpp"
// 今の人が、相手に渡さずに（星で続けて打って）相手を全滅させられるか
static bool sweep(U P, U O, U S) { for (U r = moves(P,O,~(P|O)); r; r &= r-1) { U q = r&-r, f = flips(q,P,O), p = P|q|f, o = O&~f; if (!o) return true; if ((q & S) && moves(p,o,~(p|o)) && sweep(p,o,S&~q)) return true; } return false; }
static Rec run(int A, int B, U S, G &g) { U b=z.b,w=z.w; int t=0; Rec r{}; for (;;) { U &P=t?w:b,&O=t?b:w; if (!moves(P,O,~(b|w))) { if (!moves(O,P,~(b|w))) break; t^=1; continue; } U q=1ULL<<pick(t?B:A,P,O,S,g), f=flips(q,P,O); P|=q|f; O&=~f; bool ag=(q&S)&&moves(P,O,~(b|w)); S&=~q; if (!ag) t^=1; } r.d=pop(b)-pop(w); r.at[0]=pop(b|w); return r; }
int main() {
  U m1 = moves(z.b,z.w,~(z.b|z.w)), ring = 0; for (int i=0;i<64;i++) { int r=i/8,c=i%8; if (r>=2&&r<=5&&c>=2&&c<=5) ring |= 1ULL<<i; }
  struct { const char *n; U ban; } R[] = {{"今まで（角と中央4マス）",0},{"＋最初に置ける4マス",m1},{"＋中央4×4",ring}};
  for (auto &x : R) {
    U fr = ~(z.corner|z.center|x.ban); std::vector<U> c; for (U r=fr;r;r&=r-1) c.push_back(r&-r); long n=0,one=0,two=0;
    for (size_t i=0;i<c.size();i++) for (size_t j=i+1;j<c.size();j++) for (size_t k=j+1;k<c.size();k++) for (size_t l=k+1;l<c.size();l++) { U S=c[i]|c[j]|c[k]|c[l]; n++; if (sweep(z.b,z.w,S)) { one++; continue; }
      bool all = true; for (U r=m1;r&&all;r&=r-1) { U q=r&-r, f=flips(q,z.b,z.w), p=z.b|q|f, o=z.w&~f; if (q&S) { all=false; break; } if (!sweep(o,p,S)) all=false; } two += all; }
    printf("星を出さないマス: %s  置きかた %ld 通り  先手が最初の番で全滅させられる %.1f%%  後手が最初の番で必ず全滅させられる %.1f%%\n", x.n,n,100.*one/n,100.*two/n);
    int pr[][2] = {{RND,RND},{CPU2,CPU2},{CPU3,CPU3},{STARSAFE,STARSAFE},{STARSAFE,CPU3},{STARSAFE,CPU2},{READ,STARSAFE},{STARSAFE,READ}};
    std::vector<std::string> out(8); std::atomic<int> nx{0}; std::vector<std::thread> th;
    for (int t=0;t<4;t++) th.emplace_back([&]{ for (int k; (k=nx++)<8;) { G g(100+k); int N = pr[k][0]==READ||pr[k][1]==READ ? 2000 : 20000; long few=0,w=0,l=0; for (int i=0;i<N;i++) { U S=0; while (pop(S)<4) S |= c[g()%c.size()]; Rec r=run(pr[k][0],pr[k][1],S,g); few += r.at[0]<=20; w+=r.d>0; l+=r.d<0; } char s[400]; snprintf(s,400,"  先手 %s / 後手 %s  %d局 先手勝 %.1f 後手勝 %.1f 石20個以下で終了 %.1f%%",NM[pr[k][0]],NM[pr[k][1]],N,100.*w/N,100.*l/N,100.*few/N); out[k]=s; } });
    for (auto &t : th) t.join(); for (auto &s : out) puts(s.c_str());
  }
}
