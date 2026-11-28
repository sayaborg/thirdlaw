import pickle, numpy as np
from blk import *
grid,bx0,by0=pickle.load(open('grid.pkl','rb'))
e,st=load(); ram=np.frombuffer(blocks(st)['RAM'],np.uint8).astype(np.int16)
rom=np.frombuffer(open('/home/claude/rom/valken/Juusou Kihei Valken (Japan).sfc','rb').read(),np.uint8).astype(np.int16)
cells=[(r,c,grid[r][c][0]) for r in range(6,14) for c in range(0,16) if len(grid[r][c])==1]
print(len(cells),'unambiguous cells; ids',sorted(set(i for _,_,i in cells)))
byid={}
for r,c,i in cells: byid.setdefault(i,[]).append((r,c))
ids=sorted(byid)
def search(buf,name,stride=1,colmajor=False):
    hits=[]
    for W in range(16,400):
        def off(r,c): return ((c*W+r) if colmajor else (r*W+c))*stride
        maxo=max(off(r,c) for r,c,_ in cells); L=len(buf)-maxo-1
        ok=np.ones(L,bool); rep={}
        for i in ids:
            r0,c0=byid[i][0]; base=buf[off(r0,c0):off(r0,c0)+L]; rep[i]=base
            for r,c in byid[i][1:]:
                ok&=(buf[off(r,c):off(r,c)+L]==base)
                if not ok.any(): break
            if not ok.any(): break
        if not ok.any(): continue
        for a in range(len(ids)):
            for b in range(a+1,len(ids)): ok&=(rep[ids[a]]!=rep[ids[b]])
        idx=np.where(ok)[0]
        if len(idx): hits.append((W,[hex(x) for x in idx[:5]],len(idx)))
    print(name,'stride',stride,'colmajor',colmajor,hits[:10])
for cm in (False,True):
    search(ram,'RAM',1,cm); search(ram,'RAM',2,cm); search(rom,'ROM',1,cm); search(rom,'ROM',2,cm)
