# ヤッツィー：最善の打ち方で、チャンスの欄をいつ・何点で使うか
import os, sys; D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','yacht'); sys.path.insert(0,D)
import numpy as np
from solve import *
V=np.load(os.path.join(D,'V3.npy'));T=build_T().T.copy();SUB=build_sub();IDX=build_index()
rng=np.random.default_rng(5);yb=np.zeros((NS,ND));yb[np.ix_(np.tile([0,1],NUP).astype(bool),IS_YAH)]=100
turn=[[] for _ in range(NC)];val=[];keep3=[0,0]
N=4000
for g in range(N):
    mask=up=yz=0
    for t in range(NC):
        free=[c for c in range(NC) if not mask>>c&1];s=min(63,up)*2+yz
        E=np.max([SCORE[c]+yb[s]+V[mask|1<<c][IDX[c,s]] for c in free],axis=0);st=[E]
        for _ in range(2):st.append((st[-1]@T)[SUB].max(axis=1))
        d=tuple(sorted(rng.integers(1,7,5)))
        for r in range(2):
            K=st[1-r]@T;sub=SUB[DI[d]];k=KEEPS[sub[int(np.argmax(K[sub]))]]
            if t==0 and r==0 and d.count(6)==3 and len(set(d))==3: keep3[k==(6,6,6)]+=1
            if len(k)==5:break
            d=tuple(sorted(list(k)+list(rng.integers(1,7,5-len(k)))))
        j=DI[d];v=[(SCORE[c,j]+yb[s,j]+V[mask|1<<c][IDX[c,s,j]],c) for c in free];c=max(v)[1]
        turn[c].append(t+1)
        if c==12:val.append((t+1,SCORE[c,j]))
        if c<6:up+=int(SCORE[c,j])
        if c==YZ and SCORE[c,j]==50:yz=1
        mask|=1<<c
for c in range(NC):print(CAT_NAMES[c],round(np.mean(turn[c]),2))
a=np.array(val);print('チャンス 1-4回目',np.mean(a[:,0]<=4),'5-9',np.mean((a[:,0]>4)&(a[:,0]<=9)),'10-13',np.mean(a[:,0]>=10),'最後',np.mean(a[:,0]==13),'25点以上',np.mean(a[:,1]>=25),'20点未満',np.mean(a[:,1]<20))
# 最初の番、6が3つ：書く前に2個だけ振る
s=0;E=np.max([SCORE[c]+V[1<<c][IDX[c,0]] for c in range(NC)],axis=0);st=[E,(E@T)[SUB].max(axis=1)]
K=st[1]@T
for x in [(1,2,6,6,6),(3,4,6,6,6),(2,5,6,6,6)]:
    sub=SUB[DI[x]];print(x,'最善に残す',KEEPS[sub[int(np.argmax(K[sub]))]])
