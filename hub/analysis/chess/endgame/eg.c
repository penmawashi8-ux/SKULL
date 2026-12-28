// 王だけの相手を詰ませる終盤を、最後から逆にたどって全部調べる。
//   gcc -O3 -o eg eg.c && ./eg Q | R | BB | BN | NN | P
// 値は「詰みまでの手数（半手）」。白番は奇数、黒番は偶数。-1 は勝てない、-2 はありえない形。
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#define F(s) ((s)&7)
#define R(s) ((s)>>3)
#define AB(x) ((x)<0?-(x):(x))
typedef signed char T;
static int np; static char ty[2]; static T *tb[2];
static int dist(int a,int b){int x=AB(F(a)-F(b)),y=AB(R(a)-R(b));return x>y?x:y;}
static const int D8[8][2]={{1,0},{-1,0},{0,1},{0,-1},{1,1},{1,-1},{-1,1},{-1,-1}};
static const int N8[8][2]={{1,2},{2,1},{-1,2},{-2,1},{1,-2},{2,-1},{-1,-2},{-2,-1}};
static int step(int s,int dx,int dy){int x=F(s)+dx,y=R(s)+dy;return x<0||x>7||y<0||y>7?-1:y*8+x;}
static int sym(int s,int k){if(k&1)s^=7;if(k&2)s^=56;if(k&4)s=F(s)*8+R(s);return s;}
static int tri(int s){return F(s)<=3&&R(s)<=F(s);}
static int triIdx[64],bestSym[64];
static size_t idx(int wk,int bk,const int*p){int k=bestSym[wk];wk=triIdx[sym(wk,k)];size_t i=wk*64+sym(bk,k);for(int j=0;j<np;j++)i=i*64+sym(p[j],k);return i;}
static int range(char t,int*a){*a=t=='B'?4:0;return t=='R'?4:8;}
// 白の駒 j が to に利いているか（黒の王は透ける）
static int hits(int wk,const int*p,int j,int to){int s=p[j];char t=ty[j];if(s==to)return 0;int dx=F(to)-F(s),dy=R(to)-R(s);
 if(t=='N')return AB(dx*dy)==2;
 int diag=AB(dx)==AB(dy),st=!dx||!dy;if(!(diag||st)||(t=='R'&&!st)||(t=='B'&&!diag))return 0;
 int sx=(dx>0)-(dx<0),sy=(dy>0)-(dy<0);for(int c=step(s,sx,sy);c!=to;c=step(c,sx,sy)){if(c==wk)return 0;for(int k=0;k<np;k++)if(k!=j&&p[k]==c)return 0;}return 1;}
static int attacked(int wk,const int*p,int to){for(int j=0;j<np;j++)if(hits(wk,p,j,to))return 1;return 0;}
static int okpos(int wk,int bk,const int*p){if(dist(wk,bk)<2)return 0;for(int j=0;j<np;j++){if(p[j]==wk||p[j]==bk)return 0;for(int k=0;k<j;k++)if(p[k]==p[j])return 0;}
 if(np==2&&ty[0]=='B'&&ty[1]=='B'&&((F(p[0])+R(p[0])+F(p[1])+R(p[1]))&1)==0)return 0;return 1;}
typedef int(*CB)(int wk,int bk,int*p,void*);
static int wmoves(int wk,int bk,int*p,CB f,void*u){int q[2]={p[0],p[1]};
 for(int d=0;d<8;d++){int t=step(wk,D8[d][0],D8[d][1]);if(t<0||dist(t,bk)<2)continue;int o=0;for(int j=0;j<np;j++)o|=p[j]==t;if(!o&&f(t,bk,q,u))return 1;}
 for(int j=0;j<np;j++){if(ty[j]=='N'){for(int d=0;d<8;d++){int t=step(p[j],N8[d][0],N8[d][1]);if(t<0||t==wk||t==bk||(np>1&&t==p[1-j]))continue;q[j]=t;if(f(wk,bk,q,u))return 1;}}
  else{int a,b=range(ty[j],&a);for(int d=a;d<b;d++)for(int t=step(p[j],D8[d][0],D8[d][1]);t>=0&&t!=wk&&t!=bk&&!(np>1&&t==p[1-j]);t=step(t,D8[d][0],D8[d][1])){q[j]=t;if(f(wk,bk,q,u))return 1;}}q[j]=p[j];}return 0;}
// 黒の逃げ場。取れたら引き分け（cap）
static int bmoves(int wk,int bk,int*p,int*out,int*cap){int n=0;*cap=0;for(int d=0;d<8;d++){int t=step(bk,D8[d][0],D8[d][1]);if(t<0||dist(t,wk)<2)continue;int c=-1;for(int j=0;j<np;j++)if(p[j]==t)c=j;
  if(attacked(wk,p,t))continue;if(c>=0){*cap=1;continue;}out[n++]=t;}return n;}
static int want;static int fw(int wk,int bk,int*p,void*u){return tb[1][idx(wk,bk,p)]==want;}
static int fl(int wk,int bk,int*p,void*u){int v=tb[1][idx(wk,bk,p)],*b=u;if(v>=0&&(*b<0||v<*b))*b=v;return 0;}
static const char*nm(int s){static char b[8][3];static int k;k=(k+1)&7;b[k][0]='a'+F(s);b[k][1]='1'+R(s);b[k][2]=0;return b[k];}
static void line(int wk,int bk,int*p0){int p[2]={p0[0],p0[1]};for(;;){int v=tb[0][idx(wk,bk,p)];if(v<0)break;want=v-1;int found=0,a=wk,q[2]={p[0],p[1]};
  // 最短の手を1つ選ぶ
  int bw=wk,bq[2]={p[0],p[1]};
  for(int d=0;d<8&&!found;d++){int t=step(wk,D8[d][0],D8[d][1]);if(t<0||dist(t,bk)<2)continue;int o=0;for(int j=0;j<np;j++)o|=p[j]==t;if(!o&&tb[1][idx(t,bk,p)]==want){bw=t;found=1;}}
  for(int j=0;j<np&&!found;j++)for(int t=0;t<64&&!found;t++){if(t==p[j]||t==wk||t==bk||(np>1&&t==p[1-j])||!hits(wk,p,j,t))continue;if(ty[j]!='N'){int dx=(F(t)>F(p[j]))-(F(t)<F(p[j])),dy=(R(t)>R(p[j]))-(R(t)<R(p[j])),bl=0;for(int c=step(p[j],dx,dy);c!=t;c=step(c,dx,dy))bl|=c==bk;if(bl)continue;}q[0]=p[0];q[1]=p[1];q[j]=t;if(tb[1][idx(wk,bk,q)]==want){bq[0]=q[0];bq[1]=q[1];found=1;}}
  (void)a;if(bw!=wk)printf("K%s ",nm(bw));else for(int j=0;j<np;j++)if(bq[j]!=p[j])printf("%c%s ",ty[j],nm(bq[j]));
  wk=bw;p[0]=bq[0];p[1]=bq[1];if(want==0){puts("#");break;}int o[8],c,n=bmoves(wk,bk,p,o,&c),b=-1;for(int i=0;i<n;i++)if(tb[0][idx(wk,o[i],p)]==want-1)b=o[i];bk=b;printf("K%s / ",nm(bk));}}
static int stale(int wk,int bk,int*p,void*u){int o[8],c;return !attacked(wk,p,bk)&&bmoves(wk,bk,p,o,&c)==0&&!c;}
static void solve(const char*t){np=strlen(t);ty[0]=t[0];ty[1]=np>1?t[1]:0;size_t N=10*64;for(int i=0;i<np;i++)N*=64;tb[0]=malloc(N);tb[1]=malloc(N);memset(tb[0],-2,N);memset(tb[1],-2,N);
 int wl[10];for(int s=0;s<64;s++)if(tri(s))wl[triIdx[s]]=s;int M=np==1?1:64;
 #define ALL for(int w=0;w<10;w++)for(int bk=0;bk<64;bk++)for(int a=0;a<64;a++)for(int b=0;b<M;b++){int wk=wl[w],p[2]={a,b};if(!okpos(wk,bk,p))continue;size_t i=idx(wk,bk,p);
 // 白王がななめの線上のときは同じ形が2つの番号に入るが、どちらも同じ答えになるだけ
 ALL int o[8],c,n=bmoves(wk,bk,p,o,&c);tb[1][i]=(n==0&&!c&&attacked(wk,p,bk))?0:-1;if(!attacked(wk,p,bk))tb[0][i]=-1;}
 int last=0;for(int v=1;v-last<=2;v++){int ch=0;if(v&1){want=v-1;ALL if(tb[0][i]==-1&&wmoves(wk,bk,p,fw,0)){tb[0][i]=v;ch=1;}}}
  else{ALL if(tb[1][i]!=-1)continue;int o[8],c,n=bmoves(wk,bk,p,o,&c);if(c||!n)continue;int ok=1;for(int k=0;k<n&&ok;k++){int x=tb[0][idx(wk,o[k],p)];ok=x>0&&x<v;}if(ok){tb[1][i]=v;ch=1;}}}if(ch)last=v;}
}
static void report(const char*t){int M=np==1?1:64;int wl[10];for(int s=0;s<64;s++)if(tri(s))wl[triIdx[s]]=s;
 double leg=0,win=0,sum=0,ring[4]={0},rs[4]={0},st=0,bleg=0,bwin=0,cor[2]={0},cs[2]={0};int mx=0,mw=0,mb=0,mp[2]={0};double h[80]={0};
 ALL int mult=F(wk)==R(wk)?4:8;int v=tb[0][i];if(v!=-2){leg+=mult;if(wmoves(wk,bk,p,stale,0))st+=mult;if(v>0){int m=(v+1)/2;win+=mult;sum+=mult*m;h[m]+=mult;int e=F(bk)<7-F(bk)?F(bk):7-F(bk),g=R(bk)<7-R(bk)?R(bk):7-R(bk);if(g<e)e=g;ring[e]+=mult;rs[e]+=mult*m;if(m>mx){mx=m;mw=wk;mb=bk;mp[0]=p[0];mp[1]=p[1];}}}
  int z=tb[1][i];if(z!=-2){bleg+=mult;if(z>=0)bwin+=mult;}(void)cor;(void)cs;}
 printf("%s 白番の形 %.0f 勝ち %.3f%% 平均 %.2f手 最長 %d手  黒番 %.0f 勝ち %.3f%%\n",t,leg,100*win/leg,win?sum/win:0,mx,bleg,100*bwin/bleg);
 printf("  白が1手でステイルメイトにできてしまう形 %.2f%%\n  黒の王の場所ごとの平均（はし→まん中）",100*st/leg);for(int e=0;e<4;e++)printf(" %.2f",ring[e]?rs[e]/ring[e]:0);puts("");
 printf("  手数の分布");double c=0;for(int m=1;m<=mx;m++){c+=h[m];printf(" %d:%.1f",m,100*c/win);}puts("");
 if(mx){printf("  最長の形 白王%s 黒王%s 駒%s %s\n  ",nm(mw),nm(mb),nm(mp[0]),np>1?nm(mp[1]):"");line(mw,mb,mp);}}
int main(int c,char**v){int n=0;for(int s=0;s<64;s++){if(tri(s))triIdx[s]=n++;}for(int s=0;s<64;s++)for(int k=0;k<8;k++)if(tri(sym(s,k))){bestSym[s]=k;break;}
 for(int i=1;i<c;i++){solve(v[i]);report(v[i]);}}
