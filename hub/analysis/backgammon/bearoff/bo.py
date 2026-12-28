# 最後の6マスから上がりきるまでの、いちばん少ない平均回数を全部計算する（相手とぶつからない形）
#   python3 bo.py
import itertools,json,os,sys
from functools import lru_cache
sys.setrecursionlimit(100000)
def moves(s,d):                       # s=(1の場所の数,...,6の場所の数)
    out=[]; top=max((i for i in range(6) if s[i]),default=-1)
    for i in range(6):
        if not s[i]: continue
        t=i-d
        if t>=0: n=list(s); n[i]-=1; n[t]+=1; out.append((tuple(n),i+1,t+1))
        elif t==-1 or i==top: n=list(s); n[i]-=1; out.append((tuple(n),i+1,0))
    return out
def plays(s,a,b):                     # 目を使い切った形 → 動かし方。1つ目が使えるなら必ず両方使う
    if a==b:
        cur={s:()}
        for _ in range(4):
            nx={}
            for q,m in cur.items():
                for r,f,t in moves(q,a): nx.setdefault(r,m+((f,t),))
            if not nx: break
            cur=nx
        return cur
    res={}
    for x,y in ((a,b),(b,a)):
        for q,f,t in moves(s,x):
            m2=moves(q,y)
            if not m2: res.setdefault(q,((f,t),))
            for r,f2,t2 in m2: res.setdefault(r,((f,t),(f2,t2)))
    return res
Z=(0,)*6
E={Z:0.0}
order=sorted((s for s in itertools.product(range(16),repeat=6) if 0<sum(s)<=15),key=lambda s:sum((i+1)*s[i] for i in range(6))) if __name__=='__main__' else []
def val(s):
    t=0
    for a in range(1,7):
        for b in range(a,7): t+=(1 if a==b else 2)*min(E[q] for q in plays(s,a,b))
    return 1+t/36
if __name__=='__main__':
    for s in order: E[s]=val(s)
    import pickle; pickle.dump(E,open(os.path.join(os.environ.get('S','.'),'bo.pkl'),'wb'))
    print('形の数',len(E),'15個の形',sum(1 for s in E if sum(s)==15))
