// レイアウト崩れさがし（手元の版 8807 で）: node layout-scan.cjs <全体の何分割> <何番目> [秒=5] [ゲーム名かURL,…]
// 幅3つ（小さい端末・ふつう・パソコン）で、始める前の画面の全モード・あそびかた・遊んでいる画面・終わりの画面を見る。
//  割れ  : 枠や色のついた札が、途中で2行に割れている
//  横はみ: 画面の横にはみ出している
//  字はみ: 字が、ボタンや札の外に出ている・切れている
//  1字   : ボタンの字が折り返して、最後の行が1字だけ
//  重なり: 始める前の画面で、字と字が重なっている
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const [,,N=1,K=0,SEC=5,only]=process.argv,P=path.join(__dirname,'../../public/play');
const games=(only&&only!=='-'?only.split(','):fs.readdirSync(P).filter(d=>d!=='lib'&&fs.existsSync(P+'/'+d+'/index.html'))).filter((_,i)=>i%N==K);
const scan=menu=>{const out=[],W=innerWidth,vis=e=>{if(!e.checkVisibility||!e.checkVisibility({opacityProperty:true,visibilityProperty:true}))return false;const r=e.getBoundingClientRect();return r.width>1&&r.height>1};
const id=e=>(e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+(typeof e.className==='string'&&e.className?'.'+e.className.trim().split(/\s+/)[0]:''))+'「'+(e.textContent||'').trim().replace(/\s+/g,' ').slice(0,22)+'」';
const clear=c=>c==='transparent'||/, 0\)$/.test(c);const boxy=c=>!clear(c.backgroundColor)||(parseFloat(c.borderTopWidth)>0&&c.borderTopStyle!=='none');
if(document.documentElement.scrollWidth>W+1)out.push('横はみ 画面全体 '+(document.documentElement.scrollWidth-W));
const texts=[];
for(const e of document.body.querySelectorAll('*')){if(e.closest('svg,canvas,script,style,template')||!vis(e))continue;const c=getComputedStyle(e),r=e.getBoundingClientRect(),own=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());
if(c.display==='inline'&&boxy(c)&&new Set([...e.getClientRects()].map(x=>Math.round(x.top))).size>1&&parseFloat(c.paddingLeft)>2)out.push('割れ '+id(e));
let clip=false;for(let a=e;a&&a!==document.documentElement;a=a.parentElement){const o=getComputedStyle(a);if(o.overflowX!=='visible'&&a!==e||o.position==='fixed'){clip=true;break}}
if(!clip&&(r.right>W+2||r.left<-2)&&own)out.push('横はみ '+id(e)+' '+Math.round(Math.max(r.right-W,-r.left)));
if(own){const R=document.createRange(),ls=[];for(const n of e.childNodes)if(n.nodeType===3&&n.textContent.trim()){const t=n.textContent;for(let i=0;i<t.length&&i<80;i++){if(!t[i].trim())continue;R.setStart(n,i);R.setEnd(n,i+1);const q=R.getBoundingClientRect();if(q.width)ls.push([q,t[i]])}}
if(ls.length){let box=e;while(box&&getComputedStyle(box).display==='inline'&&!boxy(getComputedStyle(box)))box=box.parentElement;const bc=getComputedStyle(box),b=box.getBoundingClientRect(),rot=bc.transform!=='none'&&!/matrix\(1, 0, 0, 1/.test(bc.transform);
const x0=Math.min(...ls.map(q=>q[0].left)),x1=Math.max(...ls.map(q=>q[0].right)),y0=Math.min(...ls.map(q=>q[0].top)),y1=Math.max(...ls.map(q=>q[0].bottom));
const by=q=>q[0].top+q[0].height/2;const hid=/hidden|clip/.test(bc.overflowX);
let host=box;for(let a=box,k=0;a&&k<3;a=a.parentElement,k++)if(boxy(getComputedStyle(a))){host=a;break}const h=host.getBoundingClientRect();let sc=false;for(let a=box;a&&a!==document.documentElement;a=a.parentElement){if(/auto|scroll/.test(getComputedStyle(a).overflowY+getComputedStyle(a).overflowX)&&a!==document.body)sc=true;if(a===host)break}
if(!rot&&!sc&&bc.webkitLineClamp==='none'&&bc.textOverflow!=='ellipsis'&&host!==document.body&&boxy(getComputedStyle(host))&&(x1>h.right+1||x0<h.left-1||Math.max(...ls.map(by))+3>h.bottom||Math.min(...ls.map(by))-3<h.top)&&!/auto|scroll/.test(getComputedStyle(host).overflowY+getComputedStyle(host).overflowX))out.push('字はみ '+id(e)+' '+[x1-h.right,h.left-x0,y1-h.bottom,h.top-y0].map(v=>Math.round(v)).join('/'));
else if(!rot&&hid&&bc.webkitLineClamp==='none'&&bc.textOverflow!=='ellipsis'&&(x1>b.right+1||y1>b.bottom+4))out.push('字はみ(切れ) '+id(e));
const btn=e.closest('button,[role=button],.opt-btn,.tag,.rule-tag');if(btn){const ys=[...new Set(ls.map(q=>Math.round(q[0].top/4)))];if(ys.length>1){const last=ls.filter(q=>Math.abs(q[0].top-ls[ls.length-1][0].top)<4);if(last.length===1&&ls.length>3)out.push('1字 '+id(e))}}
if(menu&&!rot&&e.getClientRects().length===1)texts.push([e,x0,x1,y0+2,y1-2])}}}
if(menu)for(let i=0;i<texts.length;i++)for(let j=i+1;j<texts.length;j++){const a=texts[i],b=texts[j];if(a[0].contains(b[0])||b[0].contains(a[0]))continue;const w=Math.min(a[2],b[2])-Math.max(a[1],b[1]),h=Math.min(a[4],b[4])-Math.max(a[3],b[3]);if(w>3&&h>3){const f=document.elementFromPoint(Math.max(a[1],b[1])+w/2,Math.max(a[3],b[3])+h/2);if(!f||a[0].contains(f)||b[0].contains(f)||f.contains(a[0])&&f.contains(b[0]))out.push('重なり '+id(a[0])+'×'+id(b[0]))}}
return out};
(async()=>{const b=await chromium.launch(),seen={},T0=Date.now();const add=(g,w,st,l)=>{for(const x of l){const k=g+' '+x.replace(/[-\d]+(\/[-\d]+)*$/,'').replace(/\d+/g,'#');(seen[k]=seen[k]||{x,at:new Set()}).at.add(w+st)}};
for(const g of games){await Promise.all([300,340,366].map(async w=>{const c=await b.newContext({viewport:{width:w,height:760},hasTouch:true});const p=await c.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>add(g,w,'ERR',['エラー '+e.message]));await p.route(/googletag|syndication|doubleclick|peerjs\.com/,x=>x.abort());
const look=async(st,m)=>add(g,w,st,await p.evaluate(scan,m).catch(()=>[]));
try{await p.goto(/^http/.test(g)?g:'http://127.0.0.1:8807/play/'+g+'/',{timeout:20000});await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(250);await look('始',true);
for(const m of await p.locator('[data-mode]').all()){if(await m.isVisible()){await m.click();await p.waitForTimeout(60);await look('始',true)}}
const r=p.locator('button:visible',{hasText:/あそびかた|遊び方|ルール$/}).first();if(await r.count()){await r.click().catch(()=>{});await p.waitForTimeout(150);await look('説',false)}
await p.reload();await p.waitForTimeout(200);const cpu=p.locator('[data-mode=cpu]');if(await cpu.count()&&await cpu.first().isVisible())await cpu.first().click();
await p.evaluate(()=>{const R=window.setTimeout;window.setTimeout=(f,ms,...a)=>R(f,ms>100&&ms<3000?ms/8:ms,...a)});
const s=p.locator('#start-btn, .start-btn').first();if(await s.count()&&await s.isVisible())await s.click();const t=Date.now();let n=0;
while(Date.now()-t<SEC*1000){await p.waitForTimeout(250);await look('遊',false);await p.evaluate(()=>{const q=[...document.querySelectorAll('button,[role=button],.cell,.card,.sq,[data-i],[data-c]')].filter(e=>e.checkVisibility()&&!e.disabled&&e.offsetWidth>5&&!/quit|back|menu|home|rule|help|sound|mute/.test(e.id+e.className)&&!/もど|メニュー|あそびかた|投了|やめる/.test(e.textContent));for(let k=0;k<4&&q.length;k++)q[Math.floor(Math.random()*q.length)].click()});if(await p.locator('#overlay:not(.hidden)').count()&&!n++)await look('終',false)}
}catch(e){add(g,w,'',['試験が途中 '+e.message.split('\n')[0]])}await c.close()}))}
for(const [k,v] of Object.entries(seen))console.log(k.split(' ')[0],v.x,'['+[...v.at].join(' ')+']');console.log('--',K,games.length+'本',((Date.now()-T0)/1000).toFixed(0)+'秒');await b.close()})()
