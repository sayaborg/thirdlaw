import json, numpy as np, probe2
from probe2 import *
probe2.st=open('st_live_5000.bin','rb').read()
ids=np.load('map_ids61.npy'); ROWS,W=ids.shape
uniq=[i for i in sorted(set(ids.flatten().tolist())) if i!=0]
prof={}; bad=0
for n,i in enumerate(uniq):
    cells=[(r,c) for r,c in np.argwhere(ids==i) if 2<=r<ROWS-3 and 64<=c<W-8]
    cells.sort(key=lambda rc:(ids[rc[0]-1,rc[1]]!=0, rc[0]))     # 上が空の実例を優先
    done=False
    for r,c in cells[:3]:
        P=[]; ok=True
        for xo in (4,12):
            col=[]
            for h in range(1,16,2):
                y=r*16+h; probe2.setup(c*16+xo,y); ys,l=run(14); ok=ok and l; col.append(1 if abs(ys[-1]-y)<=1 else 0)
                if not ok: break
            P.append(col)
            if not ok: break
        if ok: prof[i]=dict(cell=[int(r),int(c)],L=P[0],R=P[1],n=int((ids==i).sum())); done=True; break
    if not done: bad+=1
    if n%60==0: print(n,i,prof.get(i),flush=True)
json.dump(prof,open('block_profile2.json','w'))
from collections import Counter
print('ok',len(prof),'bad',bad)
print(Counter((''.join(map(str,v['L'])),''.join(map(str,v['R']))) for v in prof.values()).most_common(30))
