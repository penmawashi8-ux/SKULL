# bo.py の表から、記事に使う数字を出す
import os,pickle,sys
from bo import plays
E=pickle.load(open(os.path.join(os.environ.get('S','.'),'bo.pkl'),'rb'))
pip=lambda s:sum((i+1)*s[i] for i in range(6))
def after(s,rule):
    t=0
    for a in range(1,7):
        for b in range(a,7): t+=(1 if a==b else 2)*rule(s,plays(s,a,b))
    return 1+t/36
print('検算 1個を1:',E[(1,0,0,0,0,0)],' 2個を1:',E[(2,0,0,0,0,0)],' 1個を6:',round(E[(0,0,0,0,0,1)]*36,3),'/36  3個を1:',round(E[(3,0,0,0,0,0)]*36,3),'/36 =1+30/36')
all15=[s for s in E if sum(s)==15]
print('15個の平均 最少',min((E[s],s) for s in all15),'最多',max((E[s],s) for s in all15))
for n in (1,2,3,5,7,10,15): print(n,'個を全部1の場所',round(E[(n,0,0,0,0,0)],3),' 全部6の場所',round(E[(0,0,0,0,0,n)],3))
# 同じ残り目での差
from collections import defaultdict
g=defaultdict(list)
for s in E:
    if sum(s): g[pip(s)].append((E[s],s))
for p in (6,10,12,20,30,40,60): print('残り',p,'目 最少',min(g[p]),'最多',max(g[p]))
# 人の決まりを、出すか動かすか選べる全部の場面で採点
def off(s,q): return sum(s)-sum(q)
R={'たくさん出す（同じならいちばん平均の少ない形）':lambda s,q:(-off(s,q),),
 'たくさん出す→空いた場所の少ない形':lambda s,q:(-off(s,q),sum(1 for x in q if x==0)),
 '空いた場所を埋めるのが先':lambda s,q:(sum(1 for x in q if x==0),-off(s,q)),
 'いちばん奥から動かす':lambda s,q:tuple(-0 for _ in ())or tuple(q[::-1])}
tot=0;cnt={k:0 for k in R};loss={k:0. for k in R};notmost=0;bigs=[]
for s in E:
    if not sum(s): continue
    for a in range(1,7):
        for b in range(a,7):
            w=1 if a==b else 2;P=plays(s,a,b)
            if len(P)<2: continue
            best=min(E[q] for q in P);tot+=w;mo=max(off(s,q) for q in P);bm=min(E[q] for q in P if off(s,q)==mo)
            if bm>best+1e-9: notmost+=w;bigs.append((bm-best,s,a,b,P))
            for k,f in R.items():
                kk=min(f(s,q) for q in P);c=[E[q] for q in P if f(s,q)==kk];v=max(c) if k!='たくさん出す（同じならいちばん平均の少ない形）' else min(c)
                loss[k]+=w*(v-best);cnt[k]+=w*(v<=best+1e-9)
print('選べる場面',tot,'いちばん多く出す手が最善でない',notmost,f'{notmost/tot*100:.3f}%')
for k in R: print(' ',k,f'最善と一致 {cnt[k]/tot*100:.2f}%  1回の損 {loss[k]/tot:.5f}回')
bigs.sort(key=lambda x:-x[0]);print('多く出すと損な例');
for d,s,a,b,P in bigs[:4]:
    print(round(d,4),s,a,b,[(P[q],q,round(E[q],4)) for q in sorted(P,key=lambda q:E[q])[:3]])
small=sorted([x for x in bigs if sum(x[1])<=6],key=lambda x:-x[0])[:5]
for d,s,a,b,P in small: print('少ない駒',round(d,4),s,a,b,[(P[q],q,round(E[q],4)) for q in sorted(P,key=lambda q:E[q])[:3]])
# 1つの目だけで見る：出せる目が出たのに出さないのが良いか、の代わりに、空いた場所を埋める値打ち
for s,q1,q2 in [((2,2,0,2,2,2),(3,2,0,1,2,2),None)]: pass
# 残り2個を1回で出せる確率
two={}
for i in range(1,7):
    for j in range(i,7):
        s=[0]*6;s[i-1]+=1;s[j-1]+=1;s=tuple(s);two[(i,j)]=sum((1 if a==b else 2) for a in range(1,7) for b in range(a,7) if (0,)*6 in plays(s,a,b))
print('残り2個を1回で出せる出目/36',two)
print('はじめの形の例 7/5/3',round(E[(0,0,0,3,5,7)],3),pip((0,0,0,3,5,7)),' 均等',round(E[(2,2,2,3,3,3)],3),pip((2,2,2,3,3,3)))
