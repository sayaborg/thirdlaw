import numpy as np, probe2, sys
from probe2 import *
probe2.st=open('st_live_5000.bin','rb').read()
c0,c1=int(sys.argv[1]),int(sys.argv[2]); ROWS=61
H=np.zeros((ROWS,c1-c0,2),np.int8)-1
for r in range(1,ROWS-1):
    for c in range(c0,c1):
        for k,h in enumerate((3,11)):
            y=r*16+h; probe2.setup(c*16+8,y); ys,l=run(12)
            H[r,c-c0,k]= -1 if not l else (1 if abs(ys[-1]-y)<=1 else 0)
np.save(f'held_{c0}_{c1}.npy',H); print((H==1).sum(),(H==0).sum(),(H==-1).sum())
