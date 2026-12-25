s=open('monkey.cjs').read(); i=s.index("(async()=>{const b=await chromium"); pre=s[:i]
main=r'''
const html=require('fs').readFileSync('/home/user/SKULL/hub/public/play/picross/index.html','utf8');
const PICS=(()=>{const a=html.indexOf('const PICS = {');const z=html.indexOf('\n  };',a);return eval('('+html.slice(a+13,z+4).replace(/;$/,'')+')')})();
const R4=[0,1,2,3],seq=(a,n)=>Array.from({length:n},(_,i)=>a+i);
const mod={
'15puzzle':d=>{d.b=[1,2,3,4,5,6,7,8,9,10,11,12,13,14,0,15];d.blank=14;d.moves=50},
'2048':d=>{d.g=[1024,1024,2,4,8,16,32,64,4,2,8,2,2,8,4,16];d.score=20000},
freecell:d=>{d.founds=R4.map(s=>seq(13*s,12));d.cols=[...R4.map(s=>[13*s+12]),[],[],[],[]];d.moves=80},
solitaire:d=>{d.founds=R4.map(s=>seq(13*s,12));d.cols=[...R4.map(s=>[{c:13*s+12,up:true}]),[],[],[]];d.stock=[];d.waste=[];d.moves=80},
spider:d=>{d.done=7;d.stock=[];d.cols=[[...seq(1,12).reverse().map(c=>({c,up:true}))],[{c:0,up:true}],...seq(0,8).map(()=>[])];d.moves=90},
mine:d=>{d.open=d.mine.map(m=>!m);d.open[d.open.lastIndexOf(true)]=false},
neko:d=>{const n=d.size;d.st=Array(n*n).fill(2);d.sol.forEach((c,r)=>{d.st[r*n+c]=1});d.st[d.sol[0]]=0},
picross:d=>{const p=PICS[d.size].find(x=>x[0]===d.pic);const a=p[1].replace(/[|]/g,'');const on=[...a].map(c=>/[#1X■]/.test(c)?1:2);d.st=on;d.st[on.lastIndexOf(1)]=0},
sudoku:d=>{d.grid=d.sol.slice();const k=d.puz.indexOf(0);d.grid[k]=0;d.miss=0},
tripeaks:d=>{d.board=d.board.map(()=>null);d.board[0]=5;d.waste=[4]},
pyramid:d=>{d.pyr=d.pyr.map(()=>null);d.pyr[0]=12}};
(async()=>{const b=await chromium.launch();const Q=Object.keys(mod);await Promise.all([0,1,2,3].map(async()=>{while(Q.length){const g=Q.shift();let done=false,msg='';
for(let t=0;t<(g==='mine'?12:3)&&!done;t++){const c=await b.newContext({viewport:{width:390,height:844}});await c.addInitScript(init);const p=await c.newPage();const err=[];p.on('pageerror',e=>err.push(e.message.slice(0,150)));await p.route(/^https:/,x=>x.abort());const u='http://127.0.0.1:4300/play/'+g+'/index.html';
try{await p.goto(u);await p.click('#start-btn');await p.waitForTimeout(150);if(g==='mine')await p.evaluate(()=>{const G=[...document.querySelectorAll('#game *')].find(e=>e.children.length>=60);const c=G.children[30];for(const t of ['pointerdown','pointerup','click'])c.dispatchEvent(new (t==='click'?MouseEvent:PointerEvent)(t,{bubbles:true,pointerId:1}))});
const raw=await p.evaluate(g=>{dispatchEvent(new Event('pagehide'));return localStorage['bodoge_'+g+'_v1']},g);const o=JSON.parse(raw);mod[g](o.data);const v=JSON.stringify(o);
await p.goto('http://127.0.0.1:4300/play/lib/sfx.js');await p.evaluate(([g,v])=>{localStorage['bodoge_'+g+'_v1']=v},[g,v]);await p.goto(u);await p.waitForTimeout(150);
const vis=await p.evaluate(()=>!document.getElementById('game').classList.contains('hidden'));if(vis)await p.evaluate(step,{sec:5,seed:t+3});
const r=await p.evaluate(()=>({o:!document.getElementById('overlay').classList.contains('hidden'),t:document.getElementById('overlay').innerText.replace(/\s+/g,' ').slice(0,170),b:document.getElementById('banner')?.innerText}));
msg=(r.o?'END ':'no end ')+(vis?'':'NOT RESTORED ')+(r.o?r.t:r.b)+' '+err.join('|');done=r.o&&!/踏みました|手がなくなり/.test(r.t);await p.waitForTimeout(300);await p.screenshot({path:'win-'+g+'.png'});
if(done){const x=await p.evaluate(async()=>{document.getElementById('retry-btn').click();await new Promise(r=>__S(r,200));return document.getElementById('overlay').classList.contains('hidden')});msg+=x?' [retry ok]':' [RETRY NG]'}}catch(e){msg='EX '+e.message.slice(0,200)}await c.close()}
console.log(done?'ok':'!!',g,msg)}}));await b.close()})()'''
open('win.cjs','w').write(pre+main)
