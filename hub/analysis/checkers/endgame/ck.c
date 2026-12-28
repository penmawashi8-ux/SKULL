// チェッカーの終盤を、終わりの形から逆にたどって全部解く。4個までの全部の形と、王さまだけの3対2。
//   gcc -O3 -o /tmp/ck ck.c && /tmp/ck > out_endgame.txt        （ルールは public/play/checkers/engine.js と同じ）
// 局面はいつも「番の人が上へ進む」向き。番が変わるたびに盤を180度まわす。
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
typedef unsigned U;
static int N1[32][4],N2[32][4];
static const int DR[4]={-1,-1,1,1},DC[4]={-1,1,-1,1};
static int sq(int r,int c){return r<0||r>7||c<0||c>7?-1:r*4+c/2;}      // 使うマスは (r+c) が奇数の32マス
static int col(int s){return (s%4)*2+((s/4)%2?0:1);}
static short *V[5][5][5][5];                                            // [自分の歩][自分の王][相手の歩][相手の王]。0=引き分け(未定) +n=n手で勝ち -n=n手で負け（1ずらし）
typedef struct{U m,k,om,ok;}P;
static P out[256];static int no;
static U rev(U x){U r=0;while(x){int s=__builtin_ctz(x);x&=x-1;r|=1u<<(31-s);}return r;}
static int pc(U x){return __builtin_popcount(x);}
static U ix(P p){U i=0;U a[4]={p.m,p.k,p.om,p.ok};for(int j=0;j<4;j++)while(a[j]){int s=__builtin_ctz(a[j]);a[j]&=a[j]-1;i=i*32+s;}return i;}
static void push(U m,U k,U om,U ok){P q={rev(om),rev(ok),rev(m),rev(k)};out[no++]=q;}
static void jump(P p,int x,int king,int n){                             // 飛んでいる駒は、盤から外してある
  U occ=p.m|p.k|p.om|p.ok,op=p.om|p.ok;int any=0;
  for(int d=0;d<(king?4:2);d++){int a=N1[x][d],y=N2[x][d];if(y<0||!(op>>a&1)||(occ>>y&1))continue;any=1;P q=p;q.om&=~(1u<<a);q.ok&=~(1u<<a);
    if(!king&&y<4){push(q.m,q.k|1u<<y,q.om,q.ok);continue;} jump(q,y,king,n+1);}
  if(!any&&n){if(king)push(p.m,p.k|1u<<x,p.om,p.ok);else push(p.m|1u<<x,p.k,p.om,p.ok);}
}
static int gen(P p){                                                    // 取る手があれば1
  no=0;for(U a=p.m;a;a&=a-1){P q=p;int s=__builtin_ctz(a);q.m&=~(1u<<s);jump(q,s,0,0);}
  for(U a=p.k;a;a&=a-1){P q=p;int s=__builtin_ctz(a);q.k&=~(1u<<s);jump(q,s,1,0);} if(no)return 1;
  U occ=p.m|p.k|p.om|p.ok;
  for(U a=p.m;a;a&=a-1){int s=__builtin_ctz(a);for(int d=0;d<2;d++){int y=N1[s][d];if(y<0||occ>>y&1)continue;U m=p.m&~(1u<<s);if(y<4)push(m,p.k|1u<<y,p.om,p.ok);else push(m|1u<<y,p.k,p.om,p.ok);}}
  for(U a=p.k;a;a&=a-1){int s=__builtin_ctz(a);for(int d=0;d<4;d++){int y=N1[s][d];if(y<0||occ>>y&1)continue;push(p.m,(p.k&~(1u<<s))|1u<<y,p.om,p.ok);}}
  return 0;}
static int look(P p){int m=pc(p.m),k=pc(p.k),a=pc(p.om),b=pc(p.ok);if(!(m+k))return -1;return V[m][k][a][b][ix(p)];}   // 番の人の駒が無い＝負け（0手）
static P *L;static size_t nl,cap;
static void each(int n[4],int j,U used,P p,int last,int left){           // その組の形を全部ならべる
  if(j==4){if(nl==cap){cap=cap?cap*2:1<<16;L=realloc(L,cap*sizeof(P));}L[nl++]=p;return;}
  if(!left){each(n,j+1,used,p,-1,j<3?n[j+1]:0);return;}
  for(int s=last+1;s<32;s++){if(used>>s&1||(j==0&&s<4)||(j==2&&s>27))continue;P q=p;((U*)&q)[j]|=1u<<s;each(n,j,used|1u<<s,q,s,left-1);}
}
static void solve(int m,int k,int a,int b){                              // (m,k,a,b) と (a,b,m,k) をいっしょに解く
  int c[2][4]={{m,k,a,b},{a,b,m,k}},two=!(m==a&&k==b);size_t sz=1;for(int i=0;i<m+k+a+b;i++)sz*=32;nl=0;
  for(int t=0;t<=two;t++){V[c[t][0]][c[t][1]][c[t][2]][c[t][3]]=calloc(sz,2);P z={0,0,0,0};each(c[t],0,0,z,-1,c[t][0]);}
  size_t n=nl;int quiet=0;
  for(int d=0;d<600;d++){size_t w=0,hit=0;static size_t *hi;static short *hv;hi=realloc(hi,n*sizeof*hi+8);hv=realloc(hv,n*2+8);size_t nh=0;
    for(size_t i=0;i<n;i++){gen(L[i]);int bad=1,win=0;for(int j=0;j<no;j++){int v=look(out[j]);if(v<0&&-v-1==d-1){win=1;break;}if(v<=0||v-1>d-1)bad=0;}
      if(win){hi[nh]=i;hv[nh++]=d+1;}else if(bad&&(no||d==0)){hi[nh]=i;hv[nh++]=-(d+1);}}
    hit=nh;size_t h=0;for(size_t i=0;i<n;i++){if(h<nh&&hi[h]==i){P p=L[i];V[pc(p.m)][pc(p.k)][pc(p.om)][pc(p.ok)][ix(p)]=hv[h++];}else L[w++]=L[i];}n=w;
    if(!hit)quiet++;else quiet=0;if(quiet>=2&&d>140)break;}
}
static const char*nm(int m,int k){static char s[4][16];static int i;i=(i+1)%4;sprintf(s[i],"王%d歩%d",k,m);return s[i];}
static void name(int s,char*o){sprintf(o,"%c%d","abcdefgh"[col(s)],8-s/4);}
static void show(P p){char o[4];printf("   番の人 歩:");for(U a=p.m;a;a&=a-1){name(__builtin_ctz(a),o);printf("%s ",o);}printf("王:");for(U a=p.k;a;a&=a-1){name(__builtin_ctz(a),o);printf("%s ",o);}printf("/ 相手 歩:");for(U a=p.om;a;a&=a-1){name(__builtin_ctz(a),o);printf("%s ",o);}printf("王:");for(U a=p.ok;a;a&=a-1){name(__builtin_ctz(a),o);printf("%s ",o);}puts("");}
static void stat(int m,int k,int a,int b){
  int c[4]={m,k,a,b};nl=0;P z={0,0,0,0};each(c,0,0,z,-1,m);long w=0,l=0,dr=0,q=0,qw=0,ql=0,cor=0,corw=0;double sw=0;int mx=0;P mp=z;
  for(size_t i=0;i<nl;i++){int v=look(L[i]);int cp=gen(L[i]);if(v>0){w++;sw+=v-1;if(v-1>mx){mx=v-1;mp=L[i];}}else if(v<0)l++;else dr++;if(!cp){q++;qw+=v>0;ql+=v<0;}}
  printf("%s 対 %s  %zu通り  番の人の勝ち %.2f%% 引き分け %.2f%% 負け %.2f%%  取る手が無い形だけ：勝ち %.2f%% 引き分け %.2f%% 負け %.2f%%  勝つまで平均 %.1f 最長 %d手（両方の手を数える）\n",nm(m,k),nm(a,b),nl,100.*w/nl,100.*dr/nl,100.*l/nl,100.*qw/q,100.*(q-qw-ql)/q,100.*ql/q,w?sw/w:0,mx);
  if(mx>=9)show(mp);
}
int main(int ac,char**av){
  for(int s=0;s<32;s++)for(int d=0;d<4;d++){N1[s][d]=sq(s/4+DR[d],col(s)+DC[d]);N2[s][d]=sq(s/4+2*DR[d],col(s)+2*DC[d]);}
  long tot[5]={0};int c[4];P z={0,0,0,0};
  for(int n=1;n<=4;n++){for(c[0]=0;c[0]<=n;c[0]++)for(c[1]=0;c[0]+c[1]<=n;c[1]++)for(c[2]=0;c[0]+c[1]+c[2]<=n;c[2]++){c[3]=n-c[0]-c[1]-c[2];nl=0;each(c,0,0,z,-1,c[0]);tot[n]+=nl;}printf("駒が%d個の形 %ld\n",n,tot[n]);}
  for(int n=2;n<=4;n++)for(int me=0;me<=n;me++)for(int m=0;m<=me;m++)for(int A=1;A<n;A++){int a=me-m;int k=A-m,b=n-A-a;if(k<0||b<0||V[m][k][a][b])continue;solve(m,k,a,b);}
  if(getenv("DUMP")){FILE*f=fopen(getenv("DUMP"),"wb");for(int m=0;m<3;m++)for(int k=0;m+k<3;k++)for(int a=0;a<3;a++)for(int b=0;a+b<3;b++)if(V[m][k][a][b]&&m+k+a+b<4){int h[4]={m,k,a,b};fwrite(h,4,4,f);fwrite(V[m][k][a][b],2,m+k+a+b==2?1024:32768,f);}fclose(f);if(ac>1&&av[1][0]=='d')return 0;}
  if(ac<2){solve(0,3,0,2);}
  int T[][4]={{0,1,0,1},{0,2,0,1},{0,1,0,2},{1,1,0,1},{0,1,1,1},{2,0,0,1},{0,1,2,0},{0,2,1,0},{1,0,0,2},{0,3,0,1},{0,1,0,3},{0,2,0,2},{0,2,1,1},{1,1,0,2},{0,3,0,2},{0,2,0,3}};
  for(int i=0;i<(ac<2?16:14);i++)stat(T[i][0],T[i][1],T[i][2],T[i][3]);
  // 王2 対 王1：追われる側が「2つ角（使うマスが2つある隅）」にいるか
  for(int t=0;t<3;t++){int cf[3][4]={{0,2,0,1},{0,3,0,1},{0,3,0,2}};if(t==2&&ac>1)break;U dbl=1u<<sq(0,1)|1u<<sq(1,0)|1u<<sq(7,6)|1u<<sq(6,7),sgl=1u<<sq(0,7)|1u<<sq(7,0);nl=0;each(cf[t],0,0,z,-1,0);long x[3][3]={{0}};double y[3]={0};
    for(size_t i=0;i<nl;i++){int g=L[i].ok&dbl?0:L[i].ok&sgl?1:2,v=look(L[i]);if(gen(L[i]))continue;x[g][0]++;x[g][1]+=v>0;x[g][2]+=v==0;if(v>0)y[g]+=v-1;}
    for(int g=0;g<3;g++)printf("王%d対王%d 取る手が無い形 相手が%s 勝ち %.2f%% 引き分け %.2f%% (%ld) 勝つまで平均 %.1f手\n",cf[t][1],cf[t][3],g==0?"2つ角":g==1?"1つ角":"ほか",100.*x[g][1]/x[g][0],100.*x[g][2]/x[g][0],x[g][0],y[g]/(x[g][1]?x[g][1]:1));}
  // 最長の勝ち方を1手ずつ（王2対王1、王3対王2）
  for(int t=0;t<(ac<2?2:1);t++){int cf[2][4]={{0,2,0,1},{0,3,0,2}};nl=0;each(cf[t],0,0,z,-1,0);P b=z;int bv=0;for(size_t i=0;i<nl;i++){int v=look(L[i]);if(v>bv){bv=v;b=L[i];}}
    printf("最長の手順 王%d対王%d\n",cf[t][1],cf[t][3]);for(int s=0;;s++){P r=b;if(s&1){P q={rev(b.om),rev(b.ok),rev(b.m),rev(b.k)};r=q;}show(r);int v=look(b);gen(b);if(!no||v==-1)break;int f=0;for(int j=0;j<no&&!f;j++){int u=look(out[j]);if((v>0&&u<0&&-u==v-1)||(v<0&&u==-v-1)){b=out[j];f=1;}}if(!f)break;}}
  return 0;}
