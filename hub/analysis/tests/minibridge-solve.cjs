// ミニブリッジの読みきり（solve）が、素朴な総当たりと同じ答えか
const E=require('../lib/engine.cjs')('minibridge','MiniBridge');
// 総当たり（別に書いた素朴なもの）とくらべる
function brute(h,t,tr,p,left){ if(!left)return 0;const L=E.plays(h[p],t).slice();let b=p%2?99:-1;for(const c of L){h[p].splice(h[p].indexOf(c),1);t.push([p,c]);let v;if(t.length===4){const w=E.winner(t,tr);v=(w%2?0:1)+brute(h,[],tr,w,left-1)}else v=brute(h,t,tr,(p+1)%4,left);t.pop();h[p].push(c);b=p%2?Math.min(b,v):Math.max(b,v)}return b}
let bad=0,n=0;const T0=Date.now();while(Date.now()-T0<12000){const k=1+(n%4),d=BGShuffle(n*31+7),h=[0,1,2,3].map(p=>d.slice(p*k,p*k+k)),tr=n%5,q=(n>>3)%4;const S={h,k:13-k,won:[0,0],decl:n%2,t:[]};let p=q;const nt=(n>>1)%4;const G=h.map(x=>x.slice());for(let i=0;i<nt;i++){const L=E.plays(G[p],S.t),c=L[(n*7+i)%L.length];G[p].splice(G[p].indexOf(c),1);S.t.push([p,c]);p=(p+1)%4}
 const L=E.plays(G[p],S.t).slice(),v=E.solve(S,G,tr,p,L);const w=L.map(c=>{const g=G.map(x=>x.slice()),t=S.t.slice();g[p].splice(g[p].indexOf(c),1);t.push([p,c]);let r;if(t.length===4){const W=E.winner(t,tr);r=(W%2?0:1)+brute(g,[],tr,W,k-1)}else r=brute(g,t,tr,(p+1)%4,k);return S.decl%2?13-r:r});if(v+''!==w+''){bad++;if(bad<4)console.log(k,tr,p,S,G,v+'',w+'')}n++}
console.log('くらべた',n,'ちがい',bad);
for(const k of [5,6,7,8,9]){let t=0,m=0,c=0;const e=Date.now();while(Date.now()-e<3500&&c<200){const d=BGShuffle(c*13+k),h=[0,1,2,3].map(p=>d.slice(p*k,p*k+k));const z=Date.now();E.solve({k:13-k,won:[0,0],decl:0,t:[]},h,c%5,0,h[0]);const y=Date.now()-z;t+=y;m=Math.max(m,y);c++}console.log(k+'枚',(t/c).toFixed(2)+'ms 最大',m,c)}
