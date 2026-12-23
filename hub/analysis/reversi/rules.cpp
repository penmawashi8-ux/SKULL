// 残りマスが少ない局面を、すべての手について読み切り、よくある決まりがどれだけ損をするかを調べる。
// ./rules 局面数 残りマス 星(0/4) 種
#define NOMAIN
#include "match.cpp"
int main(int c, char **a) {
  int N = atoi(a[1]), E0 = atoi(a[2]), st = atoi(a[3]), seed = atoi(a[4]);
  struct A { long n=0, best=0, flip=0; double loss=0; void add(int v,int b){ n++; best += v==b; loss += b-v; flip += (b>0&&v<=0)||(b==0&&v<0); } };
  enum { R0,R1,R2,R3,R4,R5,K0,K1,K2,K3,K4,K5,NK };
  static const char *L[] = {"でたらめ","いちばん多く取る","いちばん少なく取る","相手の置ける所をいちばん減らす","角は取る・角のまわりは避ける","角のまわりを避けて相手の置ける所を減らす","手: 角","手: 角のななめ隣（角が空き）","手: 角のたてよこ隣（角が空き）","手: それ以外","手: 星","手: 星（角のまわり以外）"};
  std::vector<A> T(NK); std::vector<long> few(3); std::mutex mu; std::atomic<int> left{N}; std::vector<std::thread> th; long done=0;
  for (int t=0;t<4;t++) th.emplace_back([&,t]{ G g(seed*100+t); TT tt(18); Solver s(z,&tt); std::vector<A> Q(NK); std::vector<long> fw(3); long dn=0;
    static const int who[] = {CPU2,CPU3,RINGMOB,RINGMOB,RING,READ};
    while (left > 0) {
      int A1 = who[g()%6], B1 = who[g()%6]; U b=z.b,w=z.w,S=0; while (pop(S)<st) { U q=1ULL<<(g()%64); if(!(q&(z.corner|z.center))) S|=q; } int tn=0; bool ok=true;
      while (64-pop(b|w) > E0) { U &P=tn?w:b,&O=tn?b:w; if(!moves(P,O,~(b|w))) { if(!moves(O,P,~(b|w))) {ok=false;break;} tn^=1; continue; }
        U q=1ULL<<pick(u(g)<.1?RND:tn?B1:A1,P,O,S,g), f=flips(q,P,O); P|=q|f; O&=~f; bool ag=(q&S)&&moves(P,O,~(b|w)); S&=~q; if(!ag) tn^=1; }
      if (!ok) continue; U P=tn?w:b,O=tn?b:w; U m=moves(P,O,~(P|O)); if (pop(m)<2 || !pop(P) || !pop(O)) continue; if (st && !(m&S)) continue; if (left-- <= 0) break; dn++;
      U R=ring(P,O); struct V{U q;int v,n,o;double k;}; std::vector<V> v; int best=-99;
      for (U r=m;r;r&=r-1) { U q=r&-r,f=flips(q,P,O); int x=s.kid(P,O,S,q,-98,98); best=std::max(best,x); v.push_back({q,x,pop(f),pop(moves(O&~f,P|q|f,~(P|O|q))),(q&z.corner)?1000.:(q&R)?-1000.:0}); }
      auto choose=[&](auto sc,int id){ double bs=-1e18; int bv=0; for(auto&x:v){ double y=sc(x)+u(g)*.5; if(y>bs) bs=y,bv=x.v; } Q[id].add(bv,best); };
      choose([](V&){return 0.;},R0); choose([](V&x){return 1.*x.n;},R1); choose([](V&x){return -1.*x.n;},R2); choose([](V&x){return -1.*x.o;},R3); choose([](V&x){return x.k;},R4); choose([](V&x){return x.k-x.o;},R5);
      U e=z.corner&~(P|O); (void)e; for(auto&x:v) { Q[(x.q&z.corner)?K0:(x.q&R&z.X)?K1:(x.q&R)?K2:K3].add(x.v,best); if (x.q&S) { Q[K4].add(x.v,best); if(!(x.q&R)) Q[K5].add(x.v,best); } }
      if (best && pop(P)!=pop(O)) { fw[0]++; fw[1] += (pop(P)<pop(O))==(best>0); }
    }
    std::lock_guard<std::mutex> l(mu); done+=dn; for(int i=0;i<NK;i++){T[i].n+=Q[i].n;T[i].best+=Q[i].best;T[i].flip+=Q[i].flip;T[i].loss+=Q[i].loss;} for(int i=0;i<3;i++) few[i]+=fw[i]; });
  for (auto&x:th) x.join();
  printf("== 残り %d マス、星 %d、%ld 局面\n",E0,st,done); for(int i=0;i<NK;i++) if(T[i].n) printf("%s ｜%ld 回 最善だった %.1f 平均の損 %.2f 勝ちや引き分けをのがす %.1f\n",L[i],T[i].n,100.*T[i].best/T[i].n,T[i].loss/T[i].n,100.*T[i].flip/T[i].n);
  printf("石が少ない側が、読み切りで勝っている割合 %.1f\n",100.*few[1]/few[0]);
}
