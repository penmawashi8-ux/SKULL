// 同じ配り・同じ契約で、攻めと守りを入れかえて取った回数をくらべる。node minibridge-dup.cjs 種 秒 '{A}' '{B}'
const E=require('../lib/engine.cjs')('minibridge','MiniBridge');const [,,sd,sec,A,B]=process.argv,a=JSON.parse(A),b=JSON.parse(B);
const go=(S,x,y)=>{while(S.ph!=='end'){const p=E.actors(S)[0],z=p%2===S.decl%2?x:y;S=E.apply(S,p,E.think(S,p,z.lv,{},z.lv>2?{...z}:z.w?{w:z.w}:undefined))}return S.sum};
let n=0,s=0,q=0,P=0,at=0,df=0;const T=Date.now();while(Date.now()-T<sec*1000){let S=E.start({seed:+sd*1e6+n});S=E.apply(S,S.decl,E.think(S,S.decl,3,{},{n:40}));const u=go(S,a,b),v=go(S,b,a);const d=u.n-v.n;s+=d;q+=d*d;P+=u.v-v.v;n++}
console.log(JSON.stringify([n,s,q,P]));
