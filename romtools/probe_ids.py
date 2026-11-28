import json, numpy as np
from probe import *
from snesgfx import blocks
W=352; ROWS=61
e.load(st); e.run(2); ramb=blocks(e.save())['RAM']; ram=np.frombuffer(ramb,np.uint8); bits=np.unpackbits(ram,bitorder='big')
ids=np.zeros((ROWS,W),int)
for r in range(ROWS):
    k=r*W+np.arange(W); ids[r]=ram[0x12B92+k].astype(int)|(bits[0x11312*8+k].astype(int)<<8)
np.save('map_ids61.npy',ids)
uniq=sorted(set(ids.flatten().tolist())); print(len(uniq),'ids in use')
def run_from(x,y,frames):
    e.load(st); e.run(2); cx=x-80; cy=max(0,y-166); sy=y-22-cy
    for a in (0x1bc,0x1c0,0x19cc): w16(a,cx)
    for a in (0x1be,0x1c2,0x19ce): w16(a,cy)
    w16(0x1954,sy); w16(0x14f0,sy)
    last=None; still=0
    for f in range(frames):
        e.step([]); p=foot()
        still=still+1 if (last is not None and p[1]==last[1]) else 0; last=p
        if still>=16 and f>20: break
    return last
res={}
for n,i in enumerate(uniq):
    if i==0: continue
    cells=np.argwhere(ids==i); pick=None
    for r,c in cells:                      # 上が空白のセルを優先
        if r>=4 and ids[r-1,c]==0 and ids[r-2,c]==0: pick=(r,c); break
    above_empty=pick is not None
    if pick is None: pick=tuple(cells[len(cells)//2])
    r,c=pick; x=c*16+8; top=r*16
    p1=run_from(x,top+8,40); inside_stuck=abs(p1[1]-(top+8))<=2
    land=None
    if above_empty:
        p2=run_from(x,top-8,200); land=p2[1]-top
    res[i]=dict(cell=[int(r),int(c)],n=int(len(cells)),stuck=bool(inside_stuck),p1=int(p1[1]-top),land=None if land is None else int(land),above_empty=above_empty)
    if n%40==0: print(n,i,res[i],flush=True)
json.dump(res,open('block_probe.json','w'))
from collections import Counter
print(Counter((v['stuck'], None if v['land'] is None else ('surf' if -2<=v['land']<=17 else 'fall')) for v in res.values()))
