import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
import numpy as np
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_run_m1_12000.st','rb').read()); e.run(2)
def hi():
    r=np.frombuffer(e.ram(2),np.uint8)[0x100000:0x200000].copy()
    b=np.empty_like(r); b[0::2]=r[1::2]; b[1::2]=r[0::2]   # 並びを直す（peek8 の ^1 と同じ）
    return (b[0::2].astype(np.int32)<<8)|b[1::2]
snaps=[hi()]; hp=[e.peek16(0x060189A8)]
for k in range(12):
    for f in range(100): e.step(['R'])
    snaps.append(hi()); hp.append(e.peek16(0x060189A8))
S=np.array(snaps); print('hp',hp)
d=np.diff(S,axis=0)
c=np.where((S[0]>=1000)&(S[0]<=6000)&(S[-1]<S[0])&(d<=0).all(0)&((d<0).sum(0)>=2))[0]
for i in c[:40]: print(hex(0x06000000+2*i), S[:,i].tolist())
