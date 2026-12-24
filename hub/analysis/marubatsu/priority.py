"""まるばつの「負けない優先順位」を、相手の全部の手に対して確かめる"""
L=[(0,1,2),(3,4,5),(6,7,8),(0,3,6),(1,4,7),(2,5,8),(0,4,8),(2,4,6)]
win=lambda b,p:any(all(b[i]==p for i in l) for l in L)
E=lambda b:[i for i in range(9) if b[i]=='.']
put=lambda b,i,p:b[:i]+p+b[i+1:]
wins=lambda b,p:[i for i in E(b) if win(put(b,i,p),p)]
forks=lambda b,p:[i for i in E(b) if len(wins(put(b,i,p),p))>=2]
def order(b,xs): return xs
def cands(b,p,mode):
    q='X' if p=='O' else 'O'
    w=wins(b,p)
    if w: return w
    w=wins(b,q)
    if w: return w
    if mode!='simple':
        f=forks(b,p)
        if f: return f
        f=forks(b,q)
        if f and mode=='old': return f
        if f:
            if len(f)==1: return f
            good=[]
            for i in E(b):
                t=wins(put(b,i,p),p)
                if t and all(j not in forks(put(b,i,p),q) for j in t): good.append(i)
            if good: return good
            return f
    if b[4]=='.': return [4]
    if mode!='simple':
        o=[i for i in(0,2,6,8) if b[i]=='.' and b[8-i]==q]
        if o: return o
    c=[i for i in(0,2,6,8) if b[i]=='.']
    return c or E(b)
def worst(b,turn,me,mode,path=()):
    if win(b,'X') or win(b,'O'):
        return (1 if win(b,me) else -1,path)
    if not E(b): return (0,path)
    ms=cands(b,me,mode) if turn==me else E(b)
    return min((worst(put(b,i,turn),'O' if turn=='X' else 'X',me,mode,path+(i,)) for i in ms),key=lambda t:t[0])
if __name__=='__main__':
    for m in('simple','old','new'):
        for me in 'XO': print(m,'先手' if me=='X' else '後手',worst('.'*9,'X',me,m))
    b='X...O...X'; print('対角の角2つ＋中央 相手のフォーク',forks(b,'X'))
