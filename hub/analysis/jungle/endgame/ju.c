// 闘獣棋の終盤を、終わりの形から逆にたどって全部解く。1匹対1匹の64組と、2匹対1匹の224組。
//   gcc -O3 -fopenmp -o /tmp/ju ju.c && /tmp/ju > out_endgame.txt      （ルールは public/play/jungle/engine.js と同じ）
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
typedef short S;typedef unsigned char u8;
static u8 W[63],N4[63][4],nn[63],JT[63][4],JW[63][4][3],jw[63][4],nj[63];static signed char TR[63];static const int DEN[2]={59,3};
static const char*NM[9]={"","ねずみ","ねこ","いぬ","おおかみ","ひょう","とら","ライオン","ぞう"};
static int beats(int p,int q,int f,int x,int t){if(W[f]!=W[x])return 0;if(TR[x]==t)return 1;if(p==1)return q==1||q==8;if(p==8&&q==1)return 0;return p>=q;}
static void init(void){int D[4][2]={{-1,0},{0,-1},{0,1},{1,0}};memset(TR,-1,63);for(int s=0;s<63;s++){int r=s/7,c=s%7;W[s]=r>2&&r<6&&(c==1||c==2||c==4||c==5);}
  int a[]={58,60,52},b[]={2,4,10};for(int i=0;i<3;i++)TR[a[i]]=0,TR[b[i]]=1;
  for(int s=0;s<63;s++)for(int d=0;d<4;d++){int r=s/7+D[d][0],c=s%7+D[d][1];if(r<0||r>8||c<0||c>6)continue;N4[s][nn[s]++]=r*7+c;if(W[s]||!W[r*7+c])continue;int k=nj[s]++;while(W[r*7+c]){JW[s][k][jw[s][k]++]=r*7+c;r+=D[d][0];c+=D[d][1];}JT[s][k]=r*7+c;}}
static S *V1[9][9],*V2[9][9][9];                       // V1[a][b][t][x][y]：a は t=0（下から上へ）の側。V2 は a,c が下の側、b が上の側
#define I1(t,x,y) (((t)*64+(x))*64+(y))
#define I2(t,x,z,y) ((((t)*64+(x))*64+(z))*64+(y))
static int okp(int p,int s,int t){return s!=DEN[t]&&(!W[s]||p==1);}
// 値：0＝未定(引き分け)、+n＝番の人が n-1 手で勝ち、-n＝n-1 手で負け。mv：駒 p(側 t) が f から行ける所を並べる
static int moves(int p,int t,int f,const u8*bl,int nb,int e,int es,int e2,int e2s,int*o){int n=0;for(int i=0;i<nn[f]+(p==6||p==7?nj[f]:0);i++){int x;if(i<nn[f]){x=N4[f][i];if(!okp(p,x,t))continue;}else{int k=i-nn[f],bad=0;x=JT[f][k];for(int j=0;j<jw[f][k];j++){int w=JW[f][k][j];if(w==es||w==e2s)bad=1;for(int b=0;b<nb;b++)if(w==bl[b])bad=1;}if(bad||x==DEN[t])continue;}
    int own=0;for(int b=0;b<nb;b++)own|=x==bl[b];if(own)continue;if(x==es&&!beats(p,e,f,x,t))continue;if(x==e2s&&!beats(p,e2,f,x,t))continue;o[n++]=x;}return n;}
static int solve(int a,int c,int b){                    // c=0 なら1対1
  size_t sz=c?2*64*64*64:2*64*64;S*v=calloc(sz,2);int*L=malloc(sz*4),n=0;
  for(int t=0;t<2;t++)for(int x=0;x<63;x++)if(okp(a,x,0))for(int z=0;z<(c?63:1);z++){if(c&&(z==x||!okp(c,z,0)))continue;for(int y=0;y<63;y++)if(okp(b,y,1)&&y!=x&&(!c||y!=z)){
    int id=c?I2(t,x,z,y):I1(t,x,y),up=x==DEN[1]||(c&&z==DEN[1]),dn=y==DEN[0];if(up&&dn)continue;if(up){if(t==1)v[id]=-1;continue;}if(dn){if(t==0)v[id]=-1;continue;}L[n++]=id;}}
  int tot=n;S*nv=malloc(sz*2);int quiet=0;for(int d=1;d<400&&quiet<2;d++){int w=0,hit=0;static __thread int *hi;hi=realloc(hi,(n+1)*4);
    for(int i=0;i<n;i++){int id=L[i],y=id&63,z=c?id>>6&63:63,x=c?id>>12&63:id>>6&63,t=c?id>>18:id>>12,o[8],win=0,bad=1,any=0;
      #define SEE(e) {int u=(e);any=1;if(u<0&&-u-1==d-1){win=1;goto done;}if(u<=0||u-1>d-1)bad=0;}
      if(!t){u8 bl[1]={z};int k=moves(a,0,x,bl,c?1:0,b,y,0,99,o);for(int j=0;j<k;j++)SEE(o[j]==y?-1:v[c?I2(1,o[j],z,y):I1(1,o[j],y)]);
        if(c){bl[0]=x;k=moves(c,0,z,bl,1,b,y,0,99,o);for(int j=0;j<k;j++)SEE(o[j]==y?-1:v[I2(1,x,o[j],y)]);}}
      else{int k=moves(b,1,y,0,0,a,x,c,c?z:99,o);for(int j=0;j<k;j++)SEE(c?(o[j]==x?V1[c][b][I1(0,z,o[j])]:o[j]==z?V1[a][b][I1(0,x,o[j])]:v[I2(0,x,z,o[j])]):o[j]==x?-1:v[I1(0,x,o[j])]);}
      done:if(win){hi[hit]=i;nv[hit++]=d+1;}else if(bad&&(any||d==1)){hi[hit]=i;nv[hit++]=any?-(d+1):-1;}}
    int h=0;for(int i=0;i<n;i++)if(h<hit&&hi[h]==i)v[L[i]]=nv[h++];else L[w++]=L[i];n=w;quiet=hit||d<60?0:quiet+1;}
  free(L);free(nv);if(c)V2[a][c][b]=v;else V1[a][b]=v;return tot;}
typedef struct{double w[2],d[2],l[2];long n[2];int mx;long bw,bn;}T;     // [0]＝aの側の番、[1]＝bの側の番。勝ち負けは a の側から見て
static T st(S*v,int a,int c,int b){T r;memset(&r,0,sizeof r);for(int x=0;x<63;x++)if(okp(a,x,0)&&x!=DEN[1])for(int z=0;z<(c?63:1);z++){if(c&&(z==x||!okp(c,z,0)||z==DEN[1]))continue;for(int y=0;y<63;y++)if(okp(b,y,1)&&y!=DEN[0]&&y!=x&&(!c||y!=z)){int q[2];
    for(int t=0;t<2;t++){int u=v[c?I2(t,x,z,y):I1(t,x,y)];q[t]=t?-u:u;r.n[t]++;r.w[t]+=q[t]>0;r.d[t]+=!q[t];r.l[t]+=q[t]<0;if(abs(u)-1>r.mx)r.mx=abs(u)-1;}r.bn++;r.bw+=q[0]>0&&q[1]>0;}}
  for(int t=0;t<2;t++){r.w[t]*=100./r.n[t];r.d[t]*=100./r.n[t];r.l[t]*=100./r.n[t];}return r;}
int main(){init();long all=0;for(int a=1;a<9;a++)for(int b=1;b<9;b++)all+=solve(a,0,b);printf("1対1 %ld局面\n行の動物の側の番のとき、行の側の 勝ち/引き分け/負け %%（最長の手数）\n",all);
  for(int a=1;a<9;a++){printf("%s",NM[a]);for(int b=1;b<9;b++){T r=st(V1[a][b],a,0,b);printf("  %s %.1f/%.1f/%.1f(%d)",NM[b],r.w[0],r.d[0],r.l[0],r.mx);}puts("");}
  puts("行の側が、どちらの番でも勝ちの割合");for(int a=1;a<9;a++){printf("%s",NM[a]);for(int b=1;b<9;b++){T r=st(V1[a][b],a,0,b);printf("  %.1f",100.*r.bw/r.bn);}puts("");}
  long al2=0;int job[224][3],nj2=0;for(int a=1;a<9;a++)for(int c=a+1;c<9;c++)for(int b=1;b<9;b++)job[nj2][0]=a,job[nj2][1]=c,job[nj2++][2]=b;
  #pragma omp parallel for schedule(dynamic) reduction(+:al2) num_threads(4)
  for(int i=0;i<nj2;i++)al2+=solve(job[i][0],job[i][1],job[i][2]);
  printf("2対1 %ld局面  2匹の側が どちらの番でも勝てる形の割合（引き分け：1匹の側の番）\n",al2);int mx=0;
  for(int a=1;a<9;a++)for(int c=a+1;c<9;c++){printf("%s+%s",NM[a],NM[c]);for(int b=1;b<9;b++){T r=st(V2[a][c][b],a,c,b);if(r.mx>mx)mx=r.mx;printf("  %s %.1f(%.1f)",NM[b],100.*r.bw/r.bn,r.d[1]);}puts("");}
  printf("2対1の最長 %d手\n",mx);
  // 論文（van Rijn & Vis）の表とくらべる：1対1の全部の形を、番の人から見て
  long w=0,l=0,d=0;for(int a=1;a<9;a++)for(int b=1;b<9;b++)for(int x=0;x<63;x++)if(okp(a,x,0))for(int y=0;y<63;y++)if(okp(b,y,1)&&x!=y&&!(x==DEN[1]&&y==DEN[0]))for(int t=0;t<2;t++){if((x==DEN[1]&&t==0)||(y==DEN[0]&&t==1))continue;int u=V1[a][b][I1(t,x,y)];w+=u>0;l+=u<0;d+=!u;}
  printf("1対1 全部の形 勝ち %ld 負け %ld 引き分け %ld\n",w,l,d);
  // 巣までの最短の歩数だけで、勝ち負けを当てる（番の人は、同じ歩数なら先に着く）
  static int ds[9][63];for(int p=1;p<9;p++){for(int s=0;s<63;s++)ds[p][s]=999;ds[p][3]=0;for(int r=0;r<80;r++)for(int s=0;s<63;s++)if(okp(p,s,0)&&s!=3){int o[8],k=moves(p,0,s,0,0,0,99,0,99,o);for(int j=0;j<k;j++)if(ds[p][o[j]]+1<ds[p][s])ds[p][s]=ds[p][o[j]]+1;}}
  puts("歩数で当てる：近いほう（同じなら番の人）が勝つ割合・引き分け");
  int G[][2]={{2,2},{5,5},{8,8},{1,1},{6,6},{7,7},{5,2},{2,5},{7,5},{5,7},{7,8},{8,7},{8,5},{5,8},{1,8},{8,1},{7,1},{1,7}};
  for(int g=0;g<18;g++){int a=G[g][0],b=G[g][1];long n=0,ok=0,dr=0,an=0,aw=0,ad=0,bn=0,bw=0;for(int x=0;x<63;x++)if(okp(a,x,0)&&x!=3)for(int y=0;y<63;y++)if(okp(b,y,1)&&y!=59&&x!=y)for(int t=0;t<2;t++){int u=V1[a][b][I1(t,x,y)],up=t?-u:u,A=ds[a][x],B=ds[b][62-y],first=t?A<B:A<=B;n++;ok+=first?up>0:up<0;dr+=!up;if(first){an++;aw+=up>0;ad+=!up;}else{bn++;bw+=up>0;}}
    printf("%s 対 %s 当たり %.1f%% 引き分け %.1f%%  左が先に着く形で左の勝ち %.1f%%(引き分け%.1f) 後に着く形で左の勝ち %.1f%%\n",NM[a],NM[b],100.*ok/n,100.*dr/n,100.*aw/an,100.*ad/an,100.*bw/bn);}
  if(getenv("DUMP")){FILE*f=fopen(getenv("DUMP"),"wb");for(int a=1;a<9;a++)for(int b=1;b<9;b++)fwrite(V1[a][b],2,2*64*64,f);fclose(f);}
  return 0;}
