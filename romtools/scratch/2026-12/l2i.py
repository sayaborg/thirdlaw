exec(open('/tmp/l2f.py').read().split("for i in range(30)")[0])
import numpy as np
for i in range(30): e.step([])
snaps=[]
for f in range(40):
    e.step(['B']); snaps.append(np.frombuffer(e.ram(2),np.uint8).copy())
A=np.array(snaps)
# 16-bit big endian words
Wd=(A[:,0::2].astype(int)<<8)|A[:,1::2]
c=[]
for i in range(Wd.shape[1]):
    col=Wd[:,i]
    if col[0] in (24,25) and col[-1]<col[0] and col.min()>=0 and np.all(np.diff(col)<=0) and (col[0]-col[-1])>=3: c.append((hex(0x06000000+2*i), list(col)))
for x in c[:10]: print(x)
