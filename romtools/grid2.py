import numpy as np, probe2, sys
from probe2 import *
probe2.st=open('st_live_5000.bin','rb').read()
c0,c1=int(sys.argv[1]),int(sys.argv[2]); ROWS=61; rec=[]
for r in range(0,ROWS):
    for c in range(c0,c1):
        for h in (4,12):
            x=c*16+8; y=r*16+h; probe2.setup(x,y); first=None; ok=True
            for f in range(12):
                e.step([]); q=R(); p=foot(q); ok=ok and live(q)
                if first is None: first=p
            rec.append((r,c,h,first[0],first[1],p[0],p[1],int(ok)))
np.save(f'g2_{c0}_{c1}.npy',np.array(rec,np.int32))
