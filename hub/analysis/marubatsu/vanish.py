# 消えるまるばつ（1人3個まで。4個目を置くと、いちばん古い印が消える）を最後から逆にたどって全部調べる
#   python3 vanish.py        マスの番号は 左上から 1 2 3 / 4 5 6 / 7 8 9
# 決まりはゲーム本体と同じ：置く前に古い印が消える。ただし、消える予定のマスにはまだ置けない
from collections import deque
import json
L=[{1,2,3},{4,5,6},{7,8,9},{1,4,7},{2,5,8},{3,6,9},{1,5,9},{3,5,7}]
won=lambda m:any(l<=set(m) for l in L)
def go(me,op):
    for c in range(1,10):
        if c not in me and c not in op: yield c,(me[1:] if len(me)==3 else me)+(c,)
start=((),());child={};parent={};val={};q=deque([start]);seen={start}
while q:                                    # 局面を全部集める。val = +n:あとn手で勝ち / -n:あとn手で負け（手番の人から）
    s=q.popleft();child[s]=[]
    for c,n in go(*s):
        if won(n): val[s]=1;continue
        t=(s[1],n);child[s].append((c,t));parent.setdefault(t,[]).append(s)
        if t not in seen: seen.add(t);q.append(t)
left={s:len(child[s]) for s in child};q=deque(val)
while q:                                    # 決まった局面から親へさかのぼる（幅優先なので、最短の勝ち・最長の負けになる）
    t=q.popleft()
    for s in parent.get(t,()):
        if s in val: continue
        if val[t]<0: val[s]=1-val[t];q.append(s)
        else:
            left[s]-=1
            if not left[s]: val[s]=-1-val[t];q.append(s)
if __name__=='__main__':
    nm={1:'かど',3:'かど',7:'かど',9:'かど',5:'中央'}
    print('局面',len(child),'始まり',val.get(start),'決着のつかない局面',len(child)-len(val))
    for c,t in child[start]: print(c,nm.get(c,'辺'),'先手がここから始めると',f'先手が{1-val[t]}手目までに勝つ' if t in val else '決着がつかない')
    for f in (2,5,1):
        t=dict(child[start])[f];print('1手目',f,'→ 2手目ごと',{c:(2+val[u] if val.get(u,0)>0 else '後手の勝ち' if u in val else '—') for c,u in child[t]})
    # 勝つ手順：先手は最短、後手はいちばんねばる
    t=dict(child[start])[2]
    for c2,u in child[t]:
        s=u;o=[2,c2];only=[]
        while True:
            w=[c for c,n in go(*s) if won(n)]
            if w: o.append(w[0]);break
            g=[(c,x) for c,x in child[s] if val.get(x)==1-val[s]];only.append(len([1 for c,x in child[s] if val.get(x,0)<0]));c,s=g[0];o.append(c)
            c,s=max(child[s],key=lambda z:val[z[1]]);o.append(c)
        print('2手目',c2,'→',o,len(o),'手目で勝ち／先手の勝てる手の数',only)
