import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools'); sys.path.insert(0,'.')
from emu import *
from bg import regs, blocks
import numpy as np, pickle
e=Emu('v'); e.load(open('/tmp/st_v_sc8_1800.bin','rb').read())
out=[]
seq=[('RIGHT',120),('UP',100),('DOWN',200),('RIGHT',100),('UP',200),('LEFT',150),('DOWN',150)]
f=0
for key,n in seq:
    for i in range(n):
        e.data.memory.assign(0x7e0206,'|u1',0x01); e.data.memory.assign(0x7e14d4,'|u1',255)
        e.step([key]+(['A'] if f%20<2 else [])); f+=1
        if f%2==0:
            R,mode=regs(blocks(e.save())['PPU']); im=np.array(e.img())
            out.append((R[0]['h'],R[0]['v'],im))
pickle.dump(out,open('/tmp/st8.pkl','wb')); print(len(out), sorted(set((h,v) for h,v,_ in out))[:20])
