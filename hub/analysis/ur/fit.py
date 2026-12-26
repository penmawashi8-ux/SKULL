# 解いた答え（局面.txt：solve.c が書き出す）に、かんたんな式を合わせる。CPU「つよい」は、この式で手を選ぶ
#   python3 fit.py 局面.txt           → 重みを表示
import sys, math, json, numpy as np
P=[1/16,4/16,6/16,4/16,1/16]; FL={4,8,14}
def feats(me,op,turn):
    """me, op：15までの位置の列（0 はまだ）。turn：自分が次にふるなら1"""
    f=np.zeros(16+3); ms,os=set(me),set(op)
    for x in me: f[x]+=1
    for x in op: f[x]-=1
    f[16]=1 if turn else -1
    def risk(a,bs): return sum(x*sum(P[x-b] for b in bs if b<x<=b+4) for x in a if 4<x<13 and x!=8)
    f[17]=risk(me,os)*(0 if turn else 1); f[18]=risk(op,ms)*(1 if turn else 0); return f
def pos(a,m,s,who):
    L=[i+1 for i in range(4) if m>>i&1]+[13+i for i in range(2) if m>>(4+i)&1]
    for i in range(8):
        if s%3==who: L.append(5+i)
        s//=3
    return L+[15]*a+[0]*(7-a-len(L))
X=[];Y=[];G=[]; rows=open(sys.argv[1]).read().split('\n')[:-1]; step=max(1,len(rows)//60000)
for r in rows[::step]:
    t=r.split(); a,b,m,o,s,roll=map(int,t[:6]); me,op=pos(a,m,s,1),pos(b,o,s,2); g=[]
    for w in t[6:]:
        q,v=w.split(':'); q=int(q); v=min(max(float(v),1e-4),1-1e-4); u=q+roll; M=me[:]; M.remove(q); M.append(u); O=[0 if (x==u and 4<u<13) else x for x in op]; g.append(len(X)); X.append(feats(M,O,u in FL)); Y.append(math.log(v/(1-v)))
    G.append(g)
X=np.array(X);Y=np.array(Y); w=1/np.cosh(Y/2); n=len(G); cut=G[n//2][0]
A=X[:cut]*w[:cut,None]; keep=range(1,19); c,*_=np.linalg.lstsq(A[:,keep],Y[:cut]*w[:cut],rcond=None); C=np.zeros(19); C[keep]=c
pr=1/(1+np.exp(-X@C)); tr=1/(1+np.exp(-Y)); hit=tot=0; loss=0
for g in G[n//2:]:
    k=max(g,key=lambda i:pr[i]); best=max(tr[g]); hit+=tr[k]>=best-1e-6; loss+=best-tr[k]; tot+=1
print(json.dumps({'重み':[round(float(x),3) for x in C],'局面':tot,'いちばんよい手と同じ':round(100*hit/tot,2),'1手の損':round(100*loss/tot,3)},ensure_ascii=False))
