import sys; sys.path.insert(0,'/home/claude/vt'); from l2row import *
import collections
st=sys.argv[1]
R=Run(st).go(3000,keys=lambda f:(['B'] if f%2==0 else []),want={0x060A62B0,0x060A634C,0x060A1CA8,0x060A1D58})
for grp,name in (((0x060A62B0,0x060A634C),'R18'),((0x060A1CA8,0x060A1D58),'R20')):
    hp=collections.Counter(); dy=collections.Counter(); objs=0
    for n,t in R.tr.items():
        if t[0][1] not in grp: continue
        objs+=1; hp[t[0][4]]+=1; prev=None
        for f,mv,x,y,h,_ in t:
            me=R.frames[f]['me']
            if prev and prev[0]==f-1: dy[round(abs((y+me[2])-prev[2]),3)]+=1
            prev=(f,0,y+me[2])
    by=collections.defaultdict(list)
    for f,rec,par,mv,x,y in R.shots:
        if mv in grp: by[par].append((f,rec))
    gaps=collections.Counter(); recs=collections.Counter()
    for p,v in by.items():
        recs.update('%08X'%r for f,r in v); fs=[f for f,r in v]; gaps.update(b-a for a,b in zip(fs,fs[1:]))
    print(name,st,'物',objs,'出た耐久',hp.most_common(3),'縦の差',dy.most_common(5),'弾の記録',recs.most_common(4),'弾の間',gaps.most_common(8))
