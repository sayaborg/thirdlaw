import json, numpy as np
from probe import *
ids=np.load('map_ids61.npy'); ROWS,W=ids.shape
def run_from(x,y,frames,keys=()):
    e.load(st); e.run(2); cx=x-80; cy=max(0,y-166); sy=y-22-cy
    for a in (0x1bc,0x1c0,0x19cc): w16(a,cx)
    for a in (0x1be,0x1c2,0x19ce): w16(a,cy)
    w16(0x1954,sy); w16(0x14f0,sy)
    ys=[]
    for f in range(frames): e.step(list(keys)); ys.append(foot()[1])
    return ys
uniq=[i for i in sorted(set(ids.flatten().tolist())) if i!=0]
prof={}
for n,i in enumerate(uniq):
    cells=np.argwhere(ids==i); r,c=cells[len(cells)//2]
    # 上下が同じ id でない、なるべく孤立した実例を選ぶ
    for rr,cc in cells:
        if 2<=rr<ROWS-3 and ids[rr-1,cc]==0: r,c=rr,cc; break
    P=[]
    for xo in (4,12):
        col=[]
        for h in range(1,16,2):
            y=r*16+h; ys=run_from(c*16+xo,y,14); col.append(1 if abs(ys[-1]-y)<=1 else 0)
        P.append(col)
    prof[i]=dict(cell=[int(r),int(c)],L=P[0],R=P[1],n=int(len(cells)))
    if n%60==0: print(n,i,prof[i],flush=True)
json.dump(prof,open('block_profile.json','w'))
from collections import Counter
print(Counter((''.join(map(str,v['L'])),''.join(map(str,v['R']))) for v in prof.values()).most_common(25))
