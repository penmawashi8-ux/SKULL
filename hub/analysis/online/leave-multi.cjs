// 途中で抜ける試験（手元の版で。README の用意をしてから）: node leave-multi.cjs <daifugo|babanuki|sevens|sugoroku> <人数> <秒>
// 環境変数: FAST=待ち時間を何分の1にするか（ふつう4） OUT=0 でだれも抜けない
// n人の部屋で、でたらめな時に1〜2人抜ける。残りの画面の結果が同じか
const {chromium}=require('playwright');const [,,g,N0,sec,port='8807']=process.argv,N=+N0;const Q='peerhost=127.0.0.1&peerport=9000&peerpath=/&peersecure=0';const w=m=>new Promise(r=>setTimeout(r,m));
(async()=>{const b=await chromium.launch({args:['--disable-features=WebRtcHideLocalIpsWithMdns']});const T=Date.now();let ok=0,ng=[];
while(Date.now()-T<sec*1000){const P=[],er=[];const mk=async q=>{const p=await(await b.newContext({viewport:{width:360,height:700}})).newPage();p.on('pageerror',e=>{er.push(e.message);console.log('ERR',e.message)});await p.route(/^https:/,x=>x.abort());await p.addInitScript(D=>{const R=setTimeout;window.setTimeout=(f,ms,...a)=>R(f,ms>=200&&ms<2500?ms/+D:ms,...a);
 // すごろくは「みんなのルール」も入れる（部屋を作った人のものが全員にかかる）
 if(/sugoroku/.test(location.pathname))localStorage.setItem('bgc:sugoroku-free',JSON.stringify({house:[{w:'even',t:'rand',e:'fwd',n:2},{w:'same',t:'top',e:'swap'},{w:'r6',t:'me',e:'again'},{w:'top',t:'rand',e:'back',n:3},{w:'r1',t:'next',e:'rest'}]}));if(/sugoroku/.test(location.pathname)&&Math.random()<.5)localStorage.setItem('bgc:sugoroku-fast','1');
 // 自動操作の無いゲームは、押せるものを押す
 if(/sugoroku/.test(location.pathname))setInterval(()=>{for(const e of document.querySelectorAll('#roll-btn:not(:disabled), #pick button, .pick button'))if(e.offsetWidth){e.click();break}},600/D)},process.env.FAST||4);
 await p.goto('http://127.0.0.1:'+port+'/play/'+g+'/?autoplay=1&'+Q+q);return p};
const A=await mk('');P.push(A);await A.click('[data-mode=online]');await A.click('#host-btn');await A.waitForSelector('.room-code');const c=(await A.textContent('.room-code')).trim();for(let i=1;i<N;i++)P.push(await mk('&room='+c));
await A.waitForFunction(N=>document.getElementById('online-status').innerText.includes(N+'人（'),N,{timeout:15000});await A.click('#start-online-btn');
const out=[1+Math.floor(Math.random()*(N-1))];if(N>4)out.push(1+out[0]%(N-1));if(process.env.OUT==='0')out.length=0;for(const o of out){await w(300+Math.random()*2500);await P[o].click('#quit-btn',{timeout:2000}).catch(()=>{});}
const R=P.filter((p,i)=>!out.includes(i));const res=()=>Promise.all(R.map(async p=>(await p.locator('#overlay:not(.hidden)').count())?(await p.innerText('#result-detail')).replace(/\s+/g,' ').replace(/（あなた）|※.*/g,'').trim():''));const snap=()=>Promise.all(R.map(async p=>(await p.innerText('#game')).replace(/\s+/g,' ').slice(0,200)+(await p.evaluate(()=>window.__dbg?__dbg():''))));
let last='',lt=Date.now(),r;for(;;){await w(400);r=await res();if(r.every(Boolean))break;const k=(await snap()).join();if(k!==last){last=k;lt=Date.now()}if(Date.now()-lt>9000)break}
if(r.every(Boolean)&&new Set(r).size===1&&!er.length)ok++;else ng.push({out:out.map(x=>x+1),r,er,s:r.every(Boolean)?0:await snap()});if(!ok||ok===1)console.log(g,'例',r[0].slice(0,120));
for(const p of P)await p.context().close().catch(()=>{})}
console.log(g+' '+N+'人 '+port,'同じ結果',ok,'だめ',ng.length,JSON.stringify(ng.slice(0,1)).slice(0,+process.env.W||900));await b.close()})()
