import json, numpy as np
from probe import *
ids=np.load('map_ids61.npy'); ROWS,W=ids.shape; prof={int(k):v for k,v in json.load(open('block_profile.json')).items()}
def setup(x,y):
    e.load(st); e.run(2); cx=x-80; cy=max(0,y-166); sy=y-22-cy
    for a in (0x1bc,0x1c0,0x19cc): w16(a,cx)
    for a in (0x1be,0x1c2,0x19ce): w16(a,cy)
    w16(0x1954,sy); w16(0x14f0,sy)
def emptyish(i): return i==0 or (i in prof and sum(prof[i]['L'])+sum(prof[i]['R'])==0)
res={}
for i,v in prof.items():
    col=v['L'] if sum(v['L'])>=sum(v['R']) else v['R']
    if sum(col)==0: continue
    surf=col.index(1)*2            # 上面の位置（セル上端から px）
    cells=np.argwhere(ids==i); out=dict(surf=surf)
    # 下から抜けられるか：下4段・上3段が空いている実例
    for r,c in cells:
        if r>=4 and r<ROWS-6 and all(emptyish(ids[r+k,c]) for k in range(1,5)) and all(emptyish(ids[r-k,c]) for k in range(1,4)):
            top=r*16; setup(c*16+8,top+62); ys=[]
            for f in range(45): e.step(['B']); ys.append(foot()[1])
            for f in range(70): e.step([]); ys.append(foot()[1])
            out['up']=dict(cell=[int(r),int(c)],miny=int(min(ys)-top),end=int(ys[-1]-top)); break
    # 下＋ジャンプで降りられるか：上3段が空いている実例
    for r,c in cells:
        if r>=4 and all(emptyish(ids[r-k,c]) for k in range(1,4)) and r<ROWS-4:
            top=r*16; setup(c*16+8,top+surf-6)
            for f in range(30): e.step([])
            y0=foot()[1]
            for f in range(8): e.step(['DOWN'])
            for f in range(6): e.step(['DOWN','B'])
            for f in range(40): e.step(['DOWN'])
            y1=foot()[1]; out['down']=dict(cell=[int(r),int(c)],stand=int(y0-top),after=int(y1-top)); break
    res[i]=out
json.dump(res,open('block_oneway.json','w'))
ups=[(i,v['up']) for i,v in res.items() if 'up' in v]; downs=[(i,v['down']) for i,v in res.items() if 'down' in v]
print('tested up:',len(ups),'down:',len(downs),'of',len(res))
for i,u in ups[:40]: print('up',i,''.join(map(str,prof[i]['L'])),u)
for i,d in downs[:30]: print('down',i,''.join(map(str,prof[i]['L'])),d)
