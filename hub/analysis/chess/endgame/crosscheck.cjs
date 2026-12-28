// out_endgame.txt の「最長の形」の手順を、ゲーム本体のルールで1手ずつ指して、全部指せる手で、最後が詰みになるかを見る
const fs=require('fs'),path=require('path');global.self=globalThis;require('../../../public/play/lib/search.js');require('../../../public/play/chess/engine.js')
const E=globalThis.Chess||module.exports;const T=fs.readFileSync(path.join(__dirname,'out_endgame.txt'),'utf8').split('\n'),V={N:2,B:3,R:4,Q:5,K:6}
const sq=s=>(8-+s[1])*8+'abcdefgh'.indexOf(s[0]);let ok=0,mv=0
console.log(Object.keys(E).join())
T.forEach((l,i)=>{const m=l.match(/最長の形 白王(..) 黒王(..) 駒(..) ?(..)?/);if(!m)return;const t=T.slice(0,i).reverse().find(x=>/^[QRBN]+ 白番/.test(x)).split(' ')[0]
 let S=new Array(68).fill(0);S[65]=0;S[66]=-1;S[sq(m[1])]=6;S[sq(m[2])]=14;S[sq(m[3])]=V[t[0]];if(t[1])S[sq(m[4])]=V[t[1]]
 const ms=T[i+1].replace('#','').split(/[ /]+/).filter(Boolean);ms.forEach((x,k)=>{const w=k%2===0,to=sq(x.slice(1)),pc=V[x[0]]+(w?0:8);const L=(E.legal||E.moves)(S).filter(z=>(z>>6&63)===to&&S[z&63]===pc);if(L.length!==1)throw Error(t+' '+x+' '+L.length);S=E.apply(S,L[0]);mv++})
 const left=(E.legal||E.moves)(S).length;console.log(t,Math.ceil(ms.length/2),'手 残りの指せる手',left,'王手',E.inCheck?E.inCheck(S):'');if(!left)ok++})
console.log('詰みまで指せた',ok,'全部の手',mv)
