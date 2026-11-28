import pickle, numpy as np
from blk import *
grid,bx0,by0=pickle.load(open('grid.pkl','rb'))
e,st=load(); ramb=blocks(st)['RAM']; ram=np.frombuffer(ramb,np.uint8)
W=352
hi=[];lo=[]
for r in range(14):
    for c in range(16):
        if len(grid[r][c])==1: (hi if grid[r][c][0]-34>=256 else lo).append(r*W+c)
for order in ('little','big'):
    bits=np.unpackbits(ram,bitorder=order).astype(bool); L=len(bits)-14*W-20
    ok=np.ones(L,bool)
    for o in hi: ok&=bits[o:o+L]
    for o in lo: ok&=~bits[o:o+L]
    idx=np.where(ok)[0]; print(order,len(idx),[(hex(i//8),i%8) for i in idx[:10]])
