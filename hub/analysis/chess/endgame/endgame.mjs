// (1) クイーン1つ・ルーク1つで、王を使う割合。(2) ポーン1つの終盤。(3) ゲームのルールとの照合
const F=s=>s&7,R=s=>s>>3,dist=(a,b)=>Math.max(Math.abs(F(a)-F(b)),Math.abs(R(a)-R(b)))
const D=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]],st=(s,x,y)=>{x+=F(s);y+=R(s);return x<0||x>7||y<0||y>7?-1:y*8+x}
const KM=[...Array(64)].map((_,s)=>D.map(d=>st(s,...d)).filter(t=>t>=0))
const ray=(t,s,stop)=>{const o=[];for(const d of D.slice(0,t==='R'?4:8))for(let c=st(s,...d);c>=0;c=st(c,...d)){if(stop.includes(c)){break}o.push(c)}return o}
const nm=s=>'abcdefgh'[F(s)]+(R(s)+1)
const att=(t,p,wk)=>{const a=new Uint8Array(64);for(const d of D.slice(0,t==='R'?4:8))for(let c=st(p,...d);c>=0;c=st(c,...d)){a[c]=1;if(c===wk)break}return a}   // 黒の王は透ける
const id=(w,b,p)=>(w*64+b)*64+p
function table(t){            // 逆にたどる。W=白番 B=黒番（半手）
  const W=new Int16Array(64**3).fill(-1),B=new Int16Array(64**3).fill(-1),pos=[]
  for(let w=0;w<64;w++)for(let p=0;p<64;p++){if(p===w)continue;const a=att(t,p,w);for(let b=0;b<64;b++){if(b===p||dist(w,b)<2)continue;const cap=dist(b,p)<2&&dist(w,p)>1;const e=KM[b].filter(x=>x!==p&&dist(x,w)>1&&!a[x]);
    const wm=[];if(!a[b]){for(const x of KM[w])if(x!==p&&dist(x,b)>1)wm.push(id(x,b,p));for(const x of ray(t,p,[w,b]))wm.push(id(w,b,x))}
    pos.push({i:id(w,b,p),e:e.map(x=>id(w,x,p)),cap,chk:a[b],wm,w,b,p});if(!e.length&&!cap&&a[b])B[id(w,b,p)]=0}}
  for(let v=1,l=0;v-l<3;v++){for(const q of pos){if(v&1){if(W[q.i]<0&&q.wm.some(x=>B[x]===v-1)){W[q.i]=v;l=v}}else if(B[q.i]<0&&!q.cap&&q.e.length&&q.e.every(x=>W[x]>=0&&W[x]<v)){B[q.i]=v;l=v}}}
  return{W,B,pos,by:new Map(pos.map(q=>[q.i,q]))}}
const T={Q:table('Q'),R:table('R')}
// ── (1) 最善の手で動くのは王か、駒か
for(const t of ['Q','R']){const {W,B,pos}=T[t];let n=0,k=0,both=0,lose=0,mv=0;const far={};for(const q of pos){const v=W[q.i];if(v<0)continue;n++;let K=0,P=0;for(const m of q.wm){mv++;if(B[m]<0)lose++;if(B[m]===v-1)(m>>12)!==q.w?K=1:P=1}if(K&&P)both++;else if(K)k++;const d=dist(q.w,q.b);(far[d]??=[0,0])[0]++;far[d][1]+=(v+1)/2}
  console.log(t,'最善が王だけ',(k/n*100).toFixed(1),'どちらでも',(both/n*100).toFixed(1),'駒だけ',((n-k-both)/n*100).toFixed(1),' 勝ちをのがす手',(lose/mv*100).toFixed(2)+'%  王どうしの間ごとの平均手数',Object.entries(far).map(([d,[a,b]])=>d+':'+(b/a).toFixed(1)).join(' '))}
// ── (2) ポーン1つ
{const {W:_,B:QB}=T.Q,RB=T.R.B,N=64**3,W=new Int8Array(N),B=new Int8Array(N);const pos=[] // 1=白の勝ち
 for(let w=0;w<64;w++)for(let p=8;p<56;p++){if(w===p)continue;const pa=[st(p,1,1),st(p,-1,1)];for(let b=0;b<64;b++){if(b===p||dist(w,b)<2)continue;const i=id(w,b,p),wl=!pa.includes(b),wm=[];let pr=[];if(wl){for(const x of KM[w])if(x!==p&&dist(x,b)>1)wm.push(id(x,b,p));const f=p+8;if(f!==w&&f!==b){if(f>=56)pr=[QB[id(w,b,f)]>=0,RB[id(w,b,f)]>=0];else{wm.push(id(w,b,f));const g=p+16;if(R(p)===1&&g!==w&&g!==b)wm.push(id(w,b,g))}}}
   const cap=dist(b,p)<2&&dist(w,p)>1,e=KM[b].filter(x=>x!==p&&dist(x,w)>1&&!pa.includes(x)).map(x=>id(w,x,p));pos.push({i,w,b,p,wl,wm,pr:pr.some(x=>x),cap,e,chk:pa.includes(b)})}}
 for(let ch=1;ch;){ch=0;for(const q of pos){if(!W[q.i]&&q.wl&&(q.pr||q.wm.some(x=>B[x]))){W[q.i]=1;ch=1}if(!B[q.i]&&!q.cap&&(q.e.length?q.e.every(x=>W[x]):q.chk)){B[q.i]=1;ch=1}}}
 const rate=(f)=>{let a=0,b=0,c=0,d=0;for(const q of pos){if(!f(q))continue;if(q.wl){a++;b+=W[q.i]}c++;d+=B[q.i]}return `白番 ${(b/a*100).toFixed(1)}% (${a})  黒番 ${(d/c*100).toFixed(1)}% (${c})`}
 console.log('ポーン 全部',rate(q=>1));console.log('  はしの列',rate(q=>F(q.p)===0||F(q.p)===7));console.log('  はし以外',rate(q=>F(q.p)>0&&F(q.p)<7))
 for(let r=1;r<7;r++)console.log('  ポーンの段',r+1,rate(q=>R(q.p)===r))
 const mid=q=>F(q.p)>0&&F(q.p)<7
 console.log('  王が2段前の3マス（ポーン2〜4段目）',rate(q=>mid(q)&&R(q.p)<=3&&R(q.w)===R(q.p)+2&&Math.abs(F(q.w)-F(q.p))<2))
 console.log('  同じ形で、黒がすぐポーンを取れるときを除く',rate(q=>mid(q)&&!q.cap&&R(q.p)<=3&&R(q.w)===R(q.p)+2&&Math.abs(F(q.w)-F(q.p))<2))
 console.log('  王が2段前のすぐ前どうしで向き合い（間1つ）',rate(q=>mid(q)&&R(q.p)<=3&&q.w===q.p+8&&q.b===q.w+16))
 console.log('  王が1段前のすぐ前（2〜4段目）',rate(q=>mid(q)&&R(q.p)<=3&&q.w===q.p+8));console.log('  王がポーンのとなり（2〜4段目）',rate(q=>mid(q)&&R(q.p)<=3&&R(q.w)===R(q.p)&&Math.abs(F(q.w)-F(q.p))===1));console.log('  王がポーンのうしろ1段（2〜4段目）',rate(q=>mid(q)&&R(q.p)<=3&&R(q.w)===R(q.p)-1&&Math.abs(F(q.w)-F(q.p))<2))
 console.log('  王が6段目でポーンの前か横前',rate(q=>mid(q)&&R(q.w)===5&&R(q.p)<5&&Math.abs(F(q.w)-F(q.p))<2))
 console.log('  向き合い 白Ke4 Pe3 黒Ke6 白番',W[id(28,44,20)],'黒番',B[id(28,44,20)])}
