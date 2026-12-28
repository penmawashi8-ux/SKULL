// チェッカー・オワリ・闘獣棋の終盤の表を、ゲーム本体のルール(engine.js)で確かめる。
//   node analysis/tips/endgame_check.cjs ck.bin ow.bin ju.bin   （.bin は DUMP=... を付けて各プログラムを動かすと出る）
// どの形でも「表の値＝1手進めた形の値から決まる値」になっているかを、無作為に選んだ形で見る。
const fs=require('fs');global.self=globalThis;const Q='../../public/play/';for(const x of ['lib/search.js','checkers/engine.js','owari/engine.js','jungle/engine.js'])require(Q+x);
const {Checkers:C,Owari:O,Jungle:J}=globalThis,[fc,fo,fj]=process.argv.slice(2).map((f)=>fs.readFileSync(f)),rnd=(n)=>Math.random()*n|0;let bad=0;
// 値(+n/-n/0) を、進めた先の値から計算
const back=(vs)=>{const L=vs.filter((v)=>v<0),W=vs.filter((v)=>v>0);return L.length?1+Math.min(...L.map((v)=>-v)):W.length===vs.length?-(1+Math.max(...W)):0};
{const T={};for(let p=0;p<fc.length;){const h=[0,4,8,12].map((i)=>fc.readInt32LE(p+i)),n=h.reduce((a,b)=>a+b)===2?1024:32768;p+=16;T[h]=new Int16Array(n);for(let i=0;i<n;i++)T[h][i]=fc.readInt16LE(p+2*i);p+=2*n}
 const look=(S)=>{const t=S[64],g=[[],[],[],[]];for(let s=0;s<64;s++)if(S[s]){const c=S[s]>>2,k=(S[s]&3)-1,q=t?63-s:s;g[(c===t?0:2)+k].push(q>>1)}g.forEach((a)=>a.sort((x,y)=>x-y));if(!g[0].length&&!g[1].length)return -1;return T[g.map((a)=>a.length)][g.flat().reduce((i,s)=>i*32+s,0)]};
 let n=0;const kinds=[0,0,0];while(n<60000){const S=new Array(66).fill(0),k=2+rnd(2);for(let i=0;i<k;i++){let s;do{s=rnd(64)}while(!((s>>3)+s&1)||S[s]);const c=i===0?0:i===1?4:rnd(2)*4,r=s>>3,man=rnd(2)&&r!==(c?7:0);S[s]=c+(man?1:2)}S[64]=rnd(2);const L=C.legal(S),v=look(S),w=L.length?back(L.map((m)=>look(C.apply(S,m)))):-1;if(v!==w)bad++;kinds[Math.sign(v)+1]++;n++}console.log('チェッカー',n,'形 合わない',bad,'負け/引き分け/勝ち',kinds.join('/'))}
{let b2=0;const Cb=(n,k)=>{let r=1;for(let i=0;i<k;i++)r=r*(n-i)/(i+1);return Math.round(r)},off=[];let p=0;for(let n=1;n<9;n++){off[n]=p;p+=2*Cb(n+11,11)}
 const idx=(b,n)=>{let r=0,k=11;for(let i=0;i<11;i++){for(let v=0;v<b[i];v++)r+=Cb(n-v+k-1,k-1);n-=b[i];k--}return r},val=(S,h)=>{const t=S[14],b=t?[...S.slice(6,12),...S.slice(0,6)]:S.slice(0,12),n=b.reduce((a,c)=>a+c);return n?fo.readInt8(off[n]+(h?Cb(n+11,11):0)+idx(b,n)):0};
 let n=0;for(;n<60000;n++){const S=new Array(16).fill(0),k=1+rnd(8);for(let i=0;i<k;i++)S[rnd(12)]++;S[14]=rnd(2);const t=S[14],L=O.legal(S);for(const h of [0,1]){let w;if(!L.length){const e=O.total(S);w=e[t]-e[t^1]}else w=Math.max(...L.map((m)=>{const N=O.apply(S,m);return N[12+t]-val(N,h^1)}));if(w!==val(S,h))b2++}}console.log('オワリ',n,'形 合わない',b2);bad+=b2}
{let b3=0,n=0;const val=(S)=>{let x=-1,y=-1;for(let s=0;s<63;s++)if(S[s])S[s]>8?y=s:x=s;const t=S[63];if(x<0||y<0)return -1;return fj.readInt16LE(2*(((S[x]-1)*8+S[y]-9)*8192+(t*64+x)*64+y))};
 while(n<60000){const S=new Array(65).fill(0),a=1+rnd(8),c=1+rnd(8),x=rnd(63),y=rnd(63);if(x===y||x===59||x===3||y===3||y===59||(J.WATER[x]&&a>1)||(J.WATER[y]&&c>1))continue;S[x]=a;S[y]=c+8;S[63]=rnd(2);const L=J.legal(S),w=L.length?back(L.map((m)=>val(J.apply(S,m)))):-1;if(w!==val(S))b3++;n++}console.log('闘獣棋',n,'形 合わない',b3);bad+=b3}
console.log(bad?'NG':'すべて一致');process.exit(bad?1:0);
