import pickle, numpy as np, struct
from blk import *
grid,bx0,by0=pickle.load(open('grid.pkl','rb'))
e,st=load(); ramb=blocks(st)['RAM']; ram=np.frombuffer(ramb,np.uint8).astype(int)
W=352; A=0x13001
hi=[];lo=[]
for r in range(14):
    for c in range(16):
        if len(grid[r][c])==1: (hi if grid[r][c][0]-34>=256 else lo).append(r*W+c)
hi=np.array(hi); lo=np.array(lo); print(len(hi),len(lo))
res=[]
for base in range(0,len(ram)-14*W-16):
    h=ram[base+hi]; 
    if h.min()==0: continue
    l=ram[base+lo]
    for bit in range(8):
        m=1<<bit
        if ((h&m)!=0).all() and ((l&m)==0).all(): res.append((base,bit))
print([(hex(b),bit,hex(b-A)) for b,bit in res][:20])
