"""ポコっとライトの解き方の記事に書いた手順を、全部の盤面で確かめる。
1=点灯 0=消灯。盤面は行ごとのビット列ではなく、素直な2次元で持つ。"""
import itertools, random
def aff(r,c,n,p):
    s={(r,c)}
    if p=='plus': d=[(1,0),(-1,0),(0,1),(0,-1)]
    elif p=='x': d=[(1,1),(1,-1),(-1,1),(-1,-1)]
    elif p=='sq': d=[(a,b) for a in(-1,0,1) for b in(-1,0,1)]
    else: return {(r,k) for k in range(n)}|{(k,c) for k in range(n)}
    for a,b in d:
        if 0<=r+a<n and 0<=c+b<n: s.add((r+a,c+b))
    return s
def tap(B,r,c,p):
    for a,b in aff(r,c,len(B),p): B[a][b]^=1
def boards(n,p):
    """解ける盤面。3×3と4×4は全部、それより大きいものは2万個"""
    if n<=3 or (n==4):
        seen=set()
        for bits in range(1<<(n*n)):
            B=[[1]*n for _ in range(n)]
            for i in range(n*n):
                if bits>>i&1: tap(B,i//n,i%n,p)
            k=tuple(map(tuple,B))
            if k not in seen: seen.add(k); yield B
    else:
        rnd=random.Random(1)
        for _ in range(20000):
            B=[[1]*n for _ in range(n)]
            for i in range(n*n):
                if rnd.random()<.5: tap(B,i//n,i%n,p)
            yield B
full=lambda B: all(all(r) for r in B)
def chase_plus(B):
    n=len(B)
    for r in range(n-1):
        for c in range(n):
            if not B[r][c]: tap(B,r+1,c,'plus')
def chase_x(B):
    """偶数サイズのバツ型。左から1・3・5番目は右下、右から1・3・5番目は左下を押す"""
    n=len(B)
    for r in range(n-1):
        for c in range(0,n,2):
            if not B[r][c]: tap(B,r+1,c+1,'x')
        for c in range(n-1,-1,-2):
            if not B[r][c]: tap(B,r+1,c-1,'x')
        assert all(B[r])
def x3(B):
    five=[(0,0),(0,2),(2,0),(2,2),(1,1)]
    if sum(1-B[r][c] for r,c in five)%2: tap(B,1,1,'x')
    for r,c in five[:4]:
        if not B[r][c]: tap(B,r,c,'x')
    e=[(0,1),(1,2),(2,1),(1,0)]; off=[1-B[r][c] for r,c in e]
    for i in range(4):
        if (off[i]+off[i-1]+off[(i+1)%4])%2: tap(B,*e[i],'x')
# 1. プラス型：追いかけ終わりの盤面に、そのままシードを押して追いかけ直してもよいか
T5={'11111':[], '01110':[0,1],'01001':[0,2],'10101':[0,3],'11000':[1,2],'00100':[1,3],'00011':[2,3],'10010':[2,4]}
T3={'111':[],'110':[1,2],'101':[0,1,2],'100':[0],'011':[0,1],'010':[0,2],'001':[2],'000':[1]}
T6=[[0,2],[3],[0,4],[1,5],[2],[3,5]]
for n in (3,4,5,6):
    ok=t=0
    for B in boards(n,'plus'):
        t+=1; chase_plus(B); last=''.join(map(str,B[-1]))
        if n==3: s=T3[last]
        elif n==5: s=T5[last]
        elif n==6:
            s=set()
            for i,ch in enumerate(last):
                if ch=='0': s^=set(T6[i])
        else: s=[]
        for c in s: tap(B,0,c,'plus')
        chase_plus(B); ok+=full(B)
    print(f'プラス型 {n}×{n} リセットせずにシード: {ok}/{t}')
# 2. バツ型
t=ok=0
for B in boards(3,'x'): t+=1; x3(B); ok+=full(B)
print(f'バツ型 3×3 数える手順: {ok}/{t}')
t=ok=0
for B in boards(4,'x'): t+=1; chase_x(B); ok+=full(B)
print(f'バツ型 4×4 斜めの追いかけだけ: {ok}/{t}')
tab={}
for m in range(64):
    B=[[1]*6 for _ in range(6)]; s=[c for c in range(6) if m>>c&1]
    for c in s: tap(B,0,c,'x')
    chase_x(B); tab[tuple(B[-1])]=s
print('バツ型 6×6 最終行の形',len(tab),'通り')
X6=[]
for c in range(6):
    k=[1]*6;k[c]=0;X6.append(tab[tuple(k)]); print('  列',c+1,'がOFF → シード',[x+1 for x in X6[-1]])
t=ok=0
for B in boards(6,'x'):
    t+=1; chase_x(B); s=set()
    for c in range(6):
        if not B[-1][c]: s^=set(X6[c])
    for c in s: tap(B,0,c,'x')
    chase_x(B); ok+=full(B)
print(f'バツ型 6×6 シード表: {ok}/{t}')
# 3. 行列型
for n in (3,4,5,6):
    t=ok=0
    for B in boards(n,'cross'):
        t+=1; off=[[1-v for v in r] for r in B]
        R=[sum(r)%2 for r in off]; C=[sum(off[i][j] for i in range(n))%2 for j in range(n)]
        for i in range(n):
            for j in range(n):
                if (off[i][j] if n%2 else (off[i][j]+R[i]+C[j])%2): tap(B,i,j,'cross')
        ok+=full(B)
    print(f'行列型 {n}×{n}: {ok}/{t}')
for n in (3,4,5,6):
    print(n,{p:max(len(aff(r,c,n,p)) for r in range(n) for c in range(n)) for p in('plus','x','sq','cross')})
