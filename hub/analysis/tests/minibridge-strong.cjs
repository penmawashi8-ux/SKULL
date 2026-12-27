// 「つよい」の手が正しいか・時間・見えない札を見ていないか。node minibridge-strong.cjs 1手のミリ秒 秒
const E=require('../lib/engine.cjs')('minibridge','MiniBridge');const T=Date.now(),ms=+process.argv[2],sec=+process.argv[3];let n=0,mv=0,bad=0,mx=0,peek=0,pc=0,fb=0,fn=0;const L=[];
while(Date.now()-T<sec*1000){let S=E.start({seed:9e6+n*3+ms});while(S.ph!=='end'){const p=E.actors(S)[0],b=JSON.stringify(S),t=Date.now();const m=E.think(S,p,3,{},{ms});const d=Date.now()-t;if(S.ph!=='con')L.push(d);if(JSON.stringify(S)!==b||!E.ok(S,p,m)){bad++;console.log('×',m,b)}
 if(S.ph==='play'){const G=E.fit(S,p),see=p===S.dum?[p,S.decl]:[p,S.dum];fn++;const all=G.flat().concat(S.seen);if(new Set(all).size!==52||G.some((h,q)=>h.length!==S.h[q].length||h.some(c=>!see.includes(q)&&S.no[q][E.su(c)])))bad++;if(G.some((h,q)=>E.pts(h)!==E.pts(S.h[q])))fb++;
  // のぞき見：見えない2人の札を、同じ持ち点のまま入れかえても、同じ乱数なら同じ手か
  if(ms<1&&mv%4===0){const Z=JSON.parse(b);E.fit(S,p).forEach((h,q)=>{if(!see.includes(q))Z.h[q]=h.slice().sort(E.by)});if(Z.h.every((h,q)=>E.pts(h)===E.pts(S.h[q]))){const R=(s)=>()=>(s=(s*16807)%2147483647)/2147483647;pc++;if(E.think(S,p,3,{},{ms,rnd:R(7+mv)})!==E.think(Z,p,3,{},{ms,rnd:R(7+mv)}))peek++;E.think(S,p,3,{},{ms,rnd:Math.random})}}}
 mv++;S=E.apply(S,p,m)}n++}
L.sort((a,b)=>a-b);console.log(bad?'×':'○','ms',ms,n+'配り',mv+'手 おかしな手',bad,'時間 中央',L[L.length>>1],'99%',L[L.length*.99|0],'最大',L.at(-1),'／持ち点が合わない想像',(100*fb/fn).toFixed(1)+'%','／のぞき見',peek+'/'+pc);
