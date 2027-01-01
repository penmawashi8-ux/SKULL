// Firebase Realtime Database の代わりをする小さなサーバー（手元の試験用）。
// 使っている機能だけ: 読む・書く・見張る・切れたとき書く・取り合いの検出（トランザクション）
const crypto=require('crypto');let db=null;const cl=new Set();
const parts=p=>p.split('/').filter(Boolean),get=p=>{let v=db;for(const k of parts(p)){if(v==null||typeof v!=='object')return null;v=v[k]}return v===undefined?null:v};
const now=v=>v&&typeof v==='object'?('.sv'in v?Date.now():Object.fromEntries(Object.entries(v).map(([k,x])=>[k,now(x)]).filter(([,x])=>x!==null))):v===undefined?null:v;
const empty=v=>v===null||typeof v==='object'&&!Object.keys(v).length;
const put=(p,d)=>{d=now(d);if(empty(d))d=null;const rec=(v,k)=>{if(!k.length)return d;const o=v&&typeof v==='object'?{...v}:{};const r=rec(o[k[0]],k.slice(1));if(r===null||r===undefined)delete o[k[0]];else o[k[0]]=r;return empty(o)?null:o};db=rec(db,parts(p))};
const sha=s=>crypto.createHash('sha1').update(s,'utf8').digest('base64');const isI=k=>/^(0|-?[1-9]\d*)$/.test(k);const cmp=(a,b)=>isI(a)?isI(b)?a-b:-1:isI(b)?1:a<b?-1:1;
const hash=v=>{if(v===null||v===undefined)return'';if(typeof v==='number'){const b=Buffer.alloc(8);b.writeDoubleBE(v);return sha('number:'+b.toString('hex'))}if(typeof v!=='object')return sha(typeof v+':'+v);const s=Object.keys(v).sort(cmp).map(k=>':'+k+':'+hash(v[k])).join('');return s===''?'':sha(s)};
const view=l=>{const v=get(l.p);if(!l.q||!l.q.i)return v;if(l.q.i==='.key'){let e=Object.entries(v||{}).sort((a,b)=>a[0]<b[0]?-1:1);if(l.q.ep!==undefined)e=e.filter(x=>x[0]<=l.q.ep);if(l.q.l)e=l.q.vf==='r'?e.slice(-l.q.l):e.slice(0,l.q.l);return e.length?Object.fromEntries(e):null}const o={};for(const[k,x]of Object.entries(v||{}))if(x&&x[l.q.i]===l.q.sp)o[k]=x;return empty(o)?null:o};
exports.dump=()=>db;exports.set=put;
/** send(文字列) で相手に送る。返り値の {message, close} を呼ぶ */
exports.connect=(send,lag=0)=>{const S=o=>setTimeout(()=>{if(c.on)send(JSON.stringify(o))},lag);const c={on:true,L:[],od:[],S,buf:'',need:0};cl.add(c);S({t:'c',d:{t:'h',d:{ts:Date.now(),v:'5',h:'test.firebaseio.com',s:'s'+Math.random()}}});
const notify=()=>{for(const x of cl)for(const l of x.L){const v=view(l),j=JSON.stringify(v);if(j!==l.last){l.last=j;x.S({t:'d',d:{a:'d',b:{p:l.p.replace(/^\//,''),d:v,...(l.t?{t:l.t}:{})}}})}}};
const handle=m=>{if(m.t!=='d')return;const{r,a,b}=m.d;let s='ok',d='';if(a==='q'){const l={p:b.p,q:b.q,t:b.t};l.last=JSON.stringify(view(l));c.L.push(l);S({t:'d',d:{a:'d',b:{p:l.p.replace(/^\//,''),d:view(l),...(l.t?{t:l.t}:{})}}})}else if(a==='n')c.L=c.L.filter(l=>!(l.p===b.p&&l.t===b.t));else if(a==='g')d=view({p:b.p,q:b.q});else if(a==='p'){if(b.h!==undefined&&b.h!==hash(get(b.p)))s='datastale';else put(b.p,b.d)}else if(a==='m')for(const k in b.d)put(b.p+'/'+k,b.d[k]);else if(a==='o')c.od=[...c.od.filter(o=>o[0]!==b.p),[b.p,b.d]];else if(a==='oc')c.od=c.od.filter(o=>o[0]!==b.p);if(a==='p'||a==='m')notify();S({t:'d',d:{r,b:{s,d}}})};
return{message:t=>setTimeout(()=>{if(!c.on)return;t=String(t);if(c.need){c.buf+=t;if(--c.need)return;t=c.buf;c.buf=''}else if(/^\d+$/.test(t)){if(+t>0)c.need=+t;return}handle(JSON.parse(t))},lag),close:()=>{if(!c.on)return;c.on=false;cl.delete(c);for(const[p,d]of c.od)put(p,d);notify()}}};
