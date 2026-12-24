// ぶたのしっぽのオンライン対戦を、本番のサイトに2台（＋CPU2人）でつないで1回戦の終わりまで遊ぶ。引数: 元のURL 秒
const {chromium}=require('playwright');const [,,U='https://buta.boardgamecat.com',sec=240]=process.argv;
(async()=>{const b=await chromium.launch();const er=[];const mk=async n=>{const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});const p=await c.newPage();p.on('pageerror',e=>er.push(n+':'+e.message));await p.goto(U+'/online');await p.waitForTimeout(1500);return p};
const A=await mk('A'),B=await mk('B');const txt=p=>p.evaluate(()=>document.body.innerText.replace(/\s+/g,' ')).catch(()=>'');const tap=(p,t)=>p.locator('button',{hasText:t}).first().tap({timeout:5000});
await A.locator('input[placeholder*="名前"]').first().fill('部屋の人');for(const o of ['1回','4人'])await A.locator('button',{hasText:new RegExp('^'+o+'$')}).first().tap();await tap(A,'ルームを作成する');await A.waitForURL(/online\/-/,{timeout:15000});await A.waitForTimeout(800);const code=/ルームコード ([A-Z0-9]{6})/.exec(await txt(A))[1];
await tap(B,'ルームに入る');await B.locator('input[placeholder*="ABC123"]').fill(code);await B.locator('input[placeholder*="名前"]').last().fill('あとの人');await tap(B,'コードで参加する');await B.waitForURL(/online\/-/,{timeout:10000});await B.waitForTimeout(700);console.log('部屋',code,'相手が見える',(await txt(A)).includes('あとの人'));await tap(A,'ゲームを開始');
let n=0,last='',lt=Date.now(),idle=0,over=false;const T=Date.now();
const sig=t=>t.replace(/あなた/g,'');
while(Date.now()-T<sec*1000&&!over){const t=await Promise.all([txt(A),txt(B)]);if(t.join()!==last){last=t.join();idle=Math.max(idle,Date.now()-lt);lt=Date.now()}else if(Date.now()-lt>30000){console.log('止まった',t[0].slice(0,250),'|',t[1].slice(0,250));break}
if(t.every(x=>/もう一度|最終順位|最終結果/.test(x))){over=true;break}
for(const p of [A,B]){const nx=p.locator('button',{hasText:/次のラウンド|ラウンド \d+ へ/});if(p===A&&await nx.count()){await nx.first().tap({timeout:400}).catch(()=>{});continue}
const r=await p.evaluate(()=>{const l=[...document.querySelectorAll('[aria-label="円形に並んだ台札"] button:not([disabled])')];if(!l.length)return null;const e=l[Math.floor(Math.random()*l.length)],r=e.getBoundingClientRect();for(let i=.05;i<1;i+=.1)for(let j=.05;j<1;j+=.1){const x=r.x+r.width*i,y=r.y+r.height*j;if(e.contains(document.elementFromPoint(x,y)))return[x,y]}return null}).catch(()=>null);if(r){await p.touchscreen.tap(...r);n++;await p.waitForTimeout(120)}}
await A.waitForTimeout(80)}
await A.waitForTimeout(700);const [a,c]=await Promise.all([txt(A),txt(B)]);console.log(over?'最後まで':'時間切れ',Math.round((Date.now()-T)/1000)+'秒','押した',n,'いちばん長い間',(idle/1000).toFixed(1)+'秒','結果が同じ',sig(a)===sig(c),'エラー',er.length,er.slice(0,3));console.log(' A',a.slice(0,200),'\n B',c.slice(0,200));
for(const p of [B,A])await p.locator('button',{hasText:/退出|ホーム|トップ|メニュー|ロビー/}).first().tap({timeout:2000}).catch(()=>{});await A.waitForTimeout(1500);await b.close()})()
