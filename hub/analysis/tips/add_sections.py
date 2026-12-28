# 終盤・上がり・消えるまるばつの節を、3つの記事に足す（何度実行しても同じになる）
#   python3 analysis/tips/add_sections.py
import os,re
B=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public/blog/')
INK='#4a3524'
def board(x0,y0,ps,marks=(),cap='',files=True):       # チェス盤。ps={'e4':'wK',...}
    c=19;o=f'<g transform="translate({x0} {y0})">'
    o+=f'<rect width="{8*c}" height="{8*c}" fill="#f3e6cc" stroke="{INK}"/><path fill="#d9c19a" d="'+''.join(f'M{f*c} {r*c}h{c}v{c}h-{c}z' for r in range(8) for f in range(8) if (r+f)%2)+'"/>'
    q=lambda s:('abcdefgh'.index(s[0])*c,(8-int(s[1]))*c)
    for m in marks: a,b=q(m);o+=f'<rect x="{a+1.5}" y="{b+1.5}" width="{c-3}" height="{c-3}" fill="none" stroke="#b0432b" stroke-width="2.5"/>'
    for s,p in ps.items():
        a,b=q(s);w=p[0]=='w';o+=f'<circle cx="{a+c/2}" cy="{b+c/2}" r="8.3" fill="{"#fffaf0" if w else INK}" stroke="{INK}" stroke-width="1.3"/><text x="{a+c/2}" y="{b+c/2+4.2}" text-anchor="middle" font-size="12" font-weight="700" fill="{INK if w else "#fffaf0"}">{p[1]}</text>'
    return o+f'<text x="{4*c}" y="{8*c+17}" text-anchor="middle" font-size="12.5" fill="{INK}">{cap}</text></g>'
def fig(title,bs,note=''):
    return f'<div class="info-box"><p class="info-box-title">{title}</p><svg viewBox="0 0 332 176" role="img" aria-label="{title}" style="width:100%;max-width:560px;height:auto;display:block">'+''.join(board(2+i*174,2,*b) for i,b in enumerate(bs))+'</svg></div>'+(f'<p class="knote">{note}</p>' if note else '')
def table(h,rows): return '<div class="table-wrap"><table class="card-table"><thead><tr>'+''.join(f'<th>{x}</th>' for x in h)+'</tr></thead><tbody>'+''.join('<tr>'+''.join(f'<td{" class=%scard-num%s"%(chr(34),chr(34)) if i else ""}>{x}</td>' for i,x in enumerate(r))+'</tr>' for r in rows)+'</tbody></table></div>'

def put(name,key,toc,h2,html,before,date):
    p=B+name+'-complete-analysis.html';s=open(p,encoding='utf8').read()
    s=re.sub(rf'\n?<!-- sec:{key} -->.*?<!-- /sec:{key} -->\n?','',s,flags=re.S);s=re.sub(rf'\s*<li><a href="#{key}">[^<]*</a></li>','',s)
    li=f'<li><a href="#{before}">';assert s.count(li)==1 and s.count(f'<h2 id="{before}">')==1,(name,before)
    s=s.replace(li,f'<li><a href="#{key}">{toc}</a></li>'+li)
    s=s.replace(f'<h2 id="{before}">',f'<!-- sec:{key} --><h2 id="{key}">{h2}</h2>\n{html}\n<!-- /sec:{key} -->\n<h2 id="{before}">')
    s=re.sub(r'"dateModified": "[^"]*"',f'"dateModified": "{date}"',s)
    s=re.sub(r'(<p class="meta">[\d.]+)(?:（[^）]*更新）)?( ｜)',rf'\1（{date.replace("-",".")} 更新）\2',s)
    open(p,'w',encoding='utf8').write(s)

D='2026-12-28'
chess=('<p>相手がキングだけになれば、もう勝ったも同じです。ところが、詰ませ方を知らないと、いつまでも追いかけっこになります。そこで、駒が3つか4つだけ残った形を<strong>全部</strong>、最後の詰みから逆にたどって調べました。割合ではなく、正しい答えです。</p>'
+table(['残った駒','必ず詰む形','平均','いちばん長くて'],[['クイーン1つ','100%','5.6手','10手'],['ルーク1つ','100%','9.9手','16手'],['ビショップ2つ','99.98%','12.5手','19手'],['ビショップとナイト','99.5%','24.7手','33手'],['ナイト2つ','0.01%','—','—']])
+'<p class="knote">白の番で、これから何手で詰むか。ビショップ2つは、白いマスと黒いマスに1つずつの場合。詰まない形は、駒をただで取られるときなどです。</p>'
+'<p>長さは、<a href="https://en.wikipedia.org/wiki/Pawnless_chess_endgame">まとめられている表</a>と同じになりました。駒を取らず、ポーンも動かさない手が50手ずつ続くと引き分けなので、ビショップとナイトの33手は、道をまちがえると間に合わないことがあります。ナイト2つは、相手がうっかりしないかぎり詰みません。</p>'
+'<h3>キングも歩かせる</h3><p>クイーンやルークだけで追いかけても、詰みません。いちばん早く詰む手の中にキングを動かす手がある形は、クイーンで52.1%、ルークで50.9%。<strong>2回に1回は、キングを近づけるのも正解</strong>です。相手のキングがはしにいるほど早く終わるので、まずクイーンやルークの線で、通れる場所をせまくします。ルークなら、相手がはしにいるときは平均7.9手、まん中の4マスにいるときは13.8手でした。</p>'
+fig('詰みと、引き分けは、となりどうし',[({'a8':'bK','b7':'wQ','c6':'wK'},(),'詰み（勝ち）'),({'a8':'bK','c7':'wQ','c5':'wK'},(),'黒の番：動けず引き分け')],'K＝キング、Q＝クイーン。白い丸が白の駒です。右は王手になっていないのに、黒が動けるマスがありません。')
+'<p>クイーンは強すぎて、相手の動けるマスをなくしてしまうことがあります。クイーン1つの形の7.7%には、指したとたんに引き分けになる手がかくれていました。ルークでは0.4%です。<strong>王手でない手を指す前に、相手の行けるマスが1つは残るか</strong>を見てください。</p>'
+'<h3>ルーク1つなら、向かい合って横から</h3>'+fig('ルークの詰みの形と、クイーンになれる形',[({'e8':'bK','e6':'wK','a8':'wR'},(),'向かい合って、横から王手'),({'e3':'wP','e5':'wK','b7':'bK'},('d5','e5','f5'),'赤い3マスに立てば勝ち')],'R＝ルーク、P＝ポーン。左は、逃げ道の3マスを白のキングがおさえています。')
+'<p>はしに追いつめたら、キングどうしを1マスあけて向かい合わせ、ルークで横から王手をします。</p>'
+'<h3>ポーン1つが残ったら</h3><p>ポーンが奥まで進めばクイーンになれます。全部の形を調べると、白の番なら76.5%、黒の番なら58.1%で白が勝ち。残りは引き分けです。分かれ目は、ポーンではなくキングの場所でした。</p>'
+table(['ポーンは2〜4段目（はしの列をのぞく）','白の番','黒の番'],[['キングが、ポーンの2段前の3マス','100%','100%'],['キングが、ポーンのとなり','92.7%','72.9%'],['キングが、ポーンの1段うしろ','73.1%','52.6%']])
+'<p class="knote">1行目の黒の番は、ポーンをその場で取られる形を除いています。</p>'
+'<p><strong>ポーンを急がず、キングを先に進ませる</strong>のが答えです。上の図の赤い3マスに着けば、どちらの番でも必ず勝てます。この3マスは<a href="https://en.wikipedia.org/wiki/King_and_pawn_versus_king_endgame">キースクエア</a>と呼ばれています。</p>'
+'<p>ポーンのすぐ前で、キングどうしが1マスあけて向かい合ったときは、<strong>先に動くほうが損</strong>です。白の番なら引き分け、黒の番なら白の勝ち。この決まりは、調べた18か所の全部で成り立ちました。はしの列のポーンは勝てる形が少しへるので、ほかの列のポーンを残すほうが安心です。</p>'
+'<p>計算したのは <code>hub/analysis/chess/endgame/</code> のプログラムです。最長の手順153手をゲーム本体で1手ずつ指し、全部が指せる手で、最後に詰みになることも確かめました。</p>')
put('chess','shuban','王だけの相手を、詰ませる','王だけの相手を、何手で詰ませられるか',chess,'data',D)

bg=('<p>15個の駒が全部最後の6マスに入り、相手とすれちがったあとは、出目と動かし方だけの勝負です。駒の並びは、15個以下で54,264通り。その全部について、<strong>上がりきるまでの平均回数がいちばん少なくなる動かし方</strong>を計算しました。</p>'
'<h3>出せる駒は、まず出す</h3><p>答えはとても単純でした。動かし方を選べる場面のうち、<strong>98.8%は「いちばん多く駒を出す手」が最善</strong>です。そろえるために出すのを1個見送って得をするのは、1.2%しかありません。</p>'
'<p>では、同じ数だけ出せる手がいくつもあるときは？　空いた場所がなるべく少なくなる形を選びます。「多く出す、次にすき間を作らない」の2つだけで、81.8%の場面で最善と同じになり、外れても1回の損は平均0.013回ぶんでした。</p>'
'<p>めずらしい例外も1つ。6・5・4の場所に1個ずつ、2の場所に3個あって、出目が3と1のとき。4の駒を3、外、と動かせば1個出せますが、残りは平均3.22回です。出さずに6→3、2→1と動かすと、1〜5の場所が全部うまって3.12回に縮みます。</p>'
'<h3>重ねすぎると、目がむだになる</h3>'
+table(['15個の並べ方','残りの目','上がるまでの平均'],[['1〜3の場所に5個ずつ','30','7.0回'],['6か所に、奥から3・3・3・2・2・2個','57','8.1回'],['3〜5の場所に5個ずつ','60','8.7回'],['6に7個、5に5個、4に3個','79','10.5回'],['6に15個','90','12.3回']])
+'<p>1〜3の場所に寄せると、残りの目は57から30まで減るのに、早くなるのは1回ちょっとだけ。1や2の場所の駒に、大きな目を使うことになるからです。上がる前に、駒を手前の深い所まで運ぶ必要はありません。最後の駒が6マスに入ったら、すぐに出し始めます。</p>'
'<p>4番目の形の「10.5回」は、<a href="https://www.bkgm.com/articles/Mannon/IdealRacingPositions">競走の形を調べた記事</a>に出てくる、10.5391回という値と合いました。</p>'
'<h3>残り2個を、次の1回で出せるか</h3><p>最後の2個は、置いた場所で確率が大きく変わります。36通りの出目のうち、何通りで2個とも出せるかの表です。</p>'
+table(['2個の場所','1','2','3','4','5','6'],[['1','36','36','34','29','23','15'],['2','','26','25','23','19','13'],['3','','','17','17','14','10'],['4','','','','11','10','8'],['5','','','','','6','6'],['6','','','','','','4']])
+'<p>同じ「残り6目」でも、1と5なら23通り、2と4でも23通り、3と3だと17通り。<strong>同じ場所に重ねるより、2つに分けるほうが得</strong>です。1個だけ残れば、4の場所なら34通り、6の場所でも27通りで上がれます。</p>'
'<p class="knote">相手とまだぶつかるときは、たたかれない形のほうが大事です。場面の割合は、全部の並びと出目を同じ重さで数えました。計算は <code>hub/analysis/backgammon/bearoff/</code> にあります。</p>')
put('backgammon','agari','上がりは、出せるだけ出す','上がりの最善手を、全部計算した',bg,'data',D)

def mb(x,y,X,O,old,new,cap):
    c=24;o=f'<g transform="translate({x} {y})"><path d="M{c} 0v{3*c}M{2*c} 0v{3*c}M0 {c}h{3*c}M0 {2*c}h{3*c}" stroke="{INK}" stroke-width="1.5"/>'
    for n in range(1,10):
        cx=((n-1)%3)*c+c/2;cy=((n-1)//3)*c+c/2
        if n==new:o+=f'<rect x="{cx-10.5}" y="{cy-10.5}" width="21" height="21" fill="#f2c879"/>'
        op=' opacity="0.35"' if n in old else ''
        if n in X:o+=f'<circle cx="{cx}" cy="{cy}" r="7" fill="none" stroke="#b0432b" stroke-width="2.6"{op}/>'
        elif n in O:o+=f'<path d="M{cx-6} {cy-6}l12 12M{cx+6} {cy-6}l-12 12" stroke="#33566b" stroke-width="2.6"{op}/>'
    return o+f'<text x="{1.5*c}" y="{3*c+17}" text-anchor="middle" font-size="12.5" fill="{INK}">{cap}</text></g>'
L=[{1,2,3},{4,5,6},{7,8,9},{1,4,7},{2,5,8},{3,6,9},{1,5,9},{3,5,7}]
seq=[2,7,5,8,9,1,3,6,7,5,4,2,1];X=[];O=[];g='';k=0
for i,c in enumerate(seq):
    m=X if i%2==0 else O
    if len(m)==3:m.pop(0)
    assert c not in X+O;m.append(c)
    if i>=1:
        n=O if i%2==0 else X;old={n[0]} if len(n)==3 else set()
        if i==12:old=set()
        g+=mb(6+(k%4)*83,4+(k//4)*100,list(X),list(O),old,c,f'{i+1}手目');k+=1
assert any(l<=set(X) for l in L)
mv=('<p>4個目を置くと、いちばん古い自分の印が消える。当サイトの「消えるまるばつ」は、このルールのおかげで盤がうまりません。出てくる局面は66,682。最後の勝ちから逆にたどって、全部に答えを付けました。</p>'
'<p>結果は、ふつうの〇×と正反対です。</p>'
+table(['先手の1手目','おたがいに最善なら'],[['辺のまん中（上・下・左・右）','<b>先手の勝ち（13手目まで）</b>'],['中央','決着がつかない'],['かど','決着がつかない']])
+'<p><strong>ふつうの〇×でいちばん弱い「辺」だけが、必ず勝てる1手目</strong>でした。中央から始めると、後手はかどに、かどから始めると中央に返せば、負けずに続けられます。</p>'
'<h3>勝つための手順</h3><p>マスに左上から1〜9の番号を付けます（上の段が1・2・3、中の段が4・5・6）。先手は2から始めます。</p>'
'<ol><li><strong>中央（5）が空いていれば、中央に置く。</strong>2と5がそろい、次に8で勝ちなので、相手は8に置いて止めるしかありません。</li><li>5手目は、相手の1つ目の印で決まります。1なら4か7、3なら6か9、4なら1か7、6なら3か9。<strong>7なら9だけ、9なら7だけ</strong>が正解です。</li><li>相手が中央（5）か8に置いたときは、かどの1か3に置きます。</li></ol>'
'<p>あとは、リーチを続けて相手に止めさせ、古い印が消えるのを待ちます。相手がいちばんねばったときの手順です。</p>'
+table(['後手の1つ目','2から始めた先手の、勝ちまでの手順'],[['1（かど）','2・1・<b>5</b>・8・<b>4</b>・6・<b>7</b>・2・<b>1</b>'],['4（横の辺）','2・4・<b>5</b>・8・<b>1</b>・9・<b>7</b>・2・<b>4</b>'],['5（中央）','2・5・<b>1</b>・3・<b>7</b>・4・<b>9</b>・8・<b>6</b>・1・<b>3</b>'],['7（下のかど）','2・7・<b>5</b>・8・<b>9</b>・1・<b>3</b>・6・<b>7</b>・5・<b>4</b>・2・<b>1</b>'],['8（下の辺）','2・8・<b>1</b>・3・<b>7</b>・4・<b>9</b>・2・<b>8</b>']])
+'<p class="knote">赤が先手。後手が3・6・9に置いたときは、1・4・7の手順を左右さかさまにします。</p>'
'<div class="tip-box"><p class="tip-label">いちばん長い勝ち方（後手が7に置いたとき）</p><svg viewBox="0 0 336 300" role="img" aria-label="消えるまるばつで、先手が13手目に勝つまでの盤の動き" style="width:100%;max-width:560px;height:auto;display:block">'+g+'</svg><p>〇が先手、×が後手。色の付いたマスが、いま置いた所です。うすい印は、その人が次に置くと消えます。この手順の先手は、3手目からずっと、勝てる手が1つしかありません。</p></div>'
'<p>後手になったら、相手が辺から始めないことを願うしかありません。辺から始められたら、下のかど（2に置かれたなら7か9）が、いちばん長くねばれる場所です。先手が1回でも手をまちがえれば、助かることがあります。</p>'
'<p class="knote">当サイトでは、30手まで決まらなければ引き分けです。計算は <code>hub/analysis/marubatsu/vanish.py</code> にあり、別に書いたもう1つのプログラムでも同じ答えになりました。</p>')
mv=mv.replace('<table class="card-table">','<table class="card-table" style="white-space:normal;min-width:0;width:100%">').replace('<td','<td style="white-space:normal;padding-left:8px;padding-right:6px"').replace('<th>','<th style="white-space:normal;padding-left:8px;padding-right:6px">')
import re as _r
mv=_r.sub(r'(>)(2・.*?)(</td>)',lambda m:m[1]+'<b style="color:#b0432b">2</b>'+m[2][1:].replace('<b>','<b style="color:#b0432b">')+m[3],mv)
put('marubatsu','kieru','消えるまるばつを、最後まで解いた','「消えるまるばつ」を最後まで解いた',mv,'matome',D)
