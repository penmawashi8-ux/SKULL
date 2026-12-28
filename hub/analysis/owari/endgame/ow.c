// オワリ（アバパの決まり）の終わりぎわを全部解く。盤に残った種が N 個までの全部の形。
//   gcc -O3 -o /tmp/ow ow.c && /tmp/ow 12 > out_endgame.txt     （ルールは public/play/owari/engine.js と同じ）
// 値は「ここから先で、番の人が相手より何個多く取れるか」。取らずにぐるぐる回る形は、番の人に最悪(Lo)・最良(Hi)の2通りで計算し、同じになった形だけを「決まった」とする。
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
typedef unsigned char u8;typedef signed char s8;
static int C[40][14];static s8 *Lo[40],*Hi[40];
static int idx(const u8*b,int n){int r=0,k=11;for(int i=0;i<11;i++){n-=0;int left=n;for(int v=0;v<b[i];v++)r+=C[left-v+k-1][k-1];n-=b[i];k--;}return r;}
static void un(int r,int n,u8*b){int k=11;for(int i=0;i<11;i++){int v=0;while(r>=C[n-v+k-1][k-1]){r-=C[n-v+k-1][k-1];v++;}b[i]=v;n-=v;k--;}b[11]=n;}
// 番の人の穴はいつも0〜5。まいたあと盤を半周まわす。返り値＝取った数、-1＝打てない
static int play(const u8*s,int p,u8*o,int opp){
  if(!s[p]||(!opp&&s[p]<=5-p))return -1;u8 b[12];memcpy(b,s,12);int n=b[p],i=p,got=0;b[p]=0;while(n){i=(i+1)%12;if(i!=p){b[i]++;n--;}}
  if(i>5){int j=i;while(j>5&&(b[j]==2||b[j]==3))got+=b[j--];int all=0;for(int k=6;k<12;k++)all+=b[k];if(all==got)got=0;else for(j=i;j>5&&(b[j]==2||b[j]==3);j--)b[j]=0;}
  for(int k=0;k<12;k++)o[k]=b[(k+6)%12];return got;}
int main(int c,char**v){int N=c>1?atoi(v[1]):10;for(int i=0;i<40;i++){C[i][0]=1;for(int j=1;j<14;j++)C[i][j]=i?C[i-1][j-1]+C[i-1][j]:0;}
  Lo[0]=calloc(1,1);Hi[0]=calloc(1,1);
  for(int n=1;n<=N;n++){int T=C[n+11][11];s8*L=Lo[n]=malloc(T),*H=Hi[n]=malloc(T);memset(L,-n,T);memset(H,n,T);
    int *nx=malloc(sizeof(int)*6*(size_t)T);s8*bl=malloc(T),*bh=malloc(T),*no=malloc(T);        // 同じ個数へ行く手だけ残し、取る手は先に値にする
    for(int r=0;r<T;r++){u8 b[12],o[12];un(r,n,b);if(r%99991==0&&idx(b,n)!=r){puts("番号の誤り");return 1;}int me=0;for(int i=0;i<6;i++)me+=b[i];int op=n-me,k=0,any=0;bl[r]=bh[r]=-n;
      for(int p=0;p<6;p++){int g=play(b,p,o,op);if(g<0)continue;any=1;if(g){int q=idx(o,n-g);int x=g-Hi[n-g][q],y=g-Lo[n-g][q];if(x>bl[r])bl[r]=x;if(y>bh[r])bh[r]=y;}else nx[6*(size_t)r+k++]=idx(o,n);}
      if(!any)bl[r]=bh[r]=me-op;no[r]=k;}
    int ch=1,it=0;while(ch){ch=0;it++;for(int r=0;r<T;r++){if(L[r]==H[r])continue;int a=bl[r],z=bh[r];for(int j=0;j<no[r];j++){int q=nx[6*(size_t)r+j];if(-H[q]>a)a=-H[q];if(-L[q]>z)z=-L[q];}if(a!=L[r]||z!=H[r]){L[r]=a;H[r]=z;ch=1;}}}
    free(nx);free(bl);free(bh);free(no);
    long ok=0,w=0,d=0,l=0;double sum=0;long zero=0,zok=0;(void)zero;(void)zok;for(int r=0;r<T;r++)if(L[r]==H[r]){ok++;sum+=L[r];w+=L[r]>0;d+=L[r]==0;l+=L[r]<0;}
    printf("残り%d個 %d通り くり返し%d回 決まった形 %.2f%%  番の人が多く取る %.1f%% 同じ %.1f%% 少ない %.1f%% 平均の差 %.2f\n",n,T,it,100.*ok/T,100.*w/ok,100.*d/ok,100.*l/ok,sum/ok);fflush(stdout);}
  if(getenv("DUMP")){FILE*f=fopen(getenv("DUMP"),"wb");for(int n=1;n<=8;n++){fwrite(Lo[n],1,C[n+11][11],f);fwrite(Hi[n],1,C[n+11][11],f);}fclose(f);}
  // 手のえらび方と持ち方。mode 0＝くり返しに左右されない形だけ、mode 1＝くり返しは半分ずつ（差0）として全部
  #define VAL(n,q) (mode?(Lo[n][q]>0?Lo[n][q]:Hi[n][q]<0?Hi[n][q]:0):Lo[n][q])
  for(int mode=0;mode<2;mode++)for(int n=4;n<=N;n+=2){int T=C[n+11][11];double sm[40]={0};long cm[40]={0},cw[40]={0};long tk=0,tb=0,qt=0,h[4]={0},ch=0;double tl=0,hl[4]={0},rl=0;
    for(int r=0;r<T;r++){if(!mode&&Lo[n][r]!=Hi[n][r])continue;u8 b[12],o[12];un(r,n,b);int me=0;for(int i=0;i<6;i++)me+=b[i];int op=n-me,V=VAL(n,r);sm[me]+=V;cm[me]++;cw[me]+=V>0;
      int val[6],gg[6],gv[6],mv=0,okk=1,bg=0,best=-99,wor=99;for(int p=0;p<6;p++){gg[p]=play(b,p,o,op);if(gg[p]<0)continue;int m=n-gg[p],q=idx(o,m);if(!mode&&Lo[m][q]!=Hi[m][q]){okk=0;break;}val[p]=gg[p]-VAL(m,q);int x=0;for(int k=6;k<12;k++)x+=o[k];gv[p]=me-x;mv++;if(gg[p]>bg)bg=gg[p];if(val[p]>best)best=val[p];if(val[p]<wor)wor=val[p];}   // gv＝自分の側から出ていく数
      if(!okk||mv<2||best==wor)continue;ch++;
      if(bg){tk++;int z=-99;for(int p=0;p<6;p++)if(gg[p]==bg&&val[p]>z)z=val[p];tb+=z==best;tl+=best-z;}
      else{qt++;int mn=99,mx=-1,R=-1,Lf=-1;double av=0;for(int p=0;p<6;p++)if(gg[p]>=0){if(gv[p]<mn)mn=gv[p];if(gv[p]>mx)mx=gv[p];if(Lf<0)Lf=p;R=p;av+=val[p];}
        double a1=0,a2=0;int n1=0,n2=0,b1=0,b2=0;for(int p=0;p<6;p++)if(gg[p]>=0){if(gv[p]==mn){n1++;a1+=val[p];b1+=val[p]==best;}if(gv[p]==mx){n2++;a2+=val[p];b2+=val[p]==best;}}
        h[0]+=b1==n1;hl[0]+=best-a1/n1;h[1]+=b2==n2;hl[1]+=best-a2/n2;h[2]+=val[R]==best;hl[2]+=best-val[R];h[3]+=val[Lf]==best;hl[3]+=best-val[Lf];rl+=best-av/mv;}}
    printf("%s 残り%d個 差のつく選択 %ld  取れる %ld「いちばん多く取る」最善 %.1f%% 損%.2f｜取れない %ld「渡す種を少なく」%.1f%% 損%.2f「多く渡す」%.1f%% 損%.2f「右はし」%.1f%% 損%.2f「左はし」%.1f%% 損%.2f でたらめ 損%.2f\n",mode?"全部":"決まった形",n,ch,tk,100.*tb/tk,tl/tk,qt,100.*h[0]/qt,hl[0]/qt,100.*h[1]/qt,hl[1]/qt,100.*h[2]/qt,hl[2]/qt,100.*h[3]/qt,hl[3]/qt,rl/qt);
    printf("  自分の側の数ごと 平均の差(勝ち越し%%)：");for(int m=0;m<=n;m++)if(cm[m])printf("%d個:%+.1f(%.0f) ",m,sm[m]/cm[m],100.*cw[m]/cm[m]);puts("");}
  if(c>13){int n=0;u8 b[12],o[12];for(int i=0;i<12;i++){b[i]=atoi(v[2+i]);n+=b[i];}int r=idx(b,n);printf("値 %d..%d\n",Lo[n][r],Hi[n][r]);int me=0;for(int i=0;i<6;i++)me+=b[i];for(int p=0;p<6;p++){int g=play(b,p,o,n-me);if(g<0)continue;int q=idx(o,n-g);printf(" 穴%d 取る%d 値 %d..%d\n",p,g,g-Hi[n-g][q],g-Lo[n-g][q]);}}
  return 0;}
