import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
import numpy as np
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_m1_enemy.st','rb').read()); e.run(3)
# 物体の表の外も含め、高位側の全体で「撃っている間だけ少しずつ減る語」を探す
def snap(): return np.frombuffer(e.ram(),'<u2')[0x70000:0x80000].astype(np.int32).copy()
a=snap(); seq=[a]
for k in range(12):
    for j in range(20): e.step(['B'] if j%8<6 else [])
    seq.append(snap())
S=np.stack(seq); d=np.diff(S,axis=0)
dec=(d<=0).all(0)&((d<0).sum(0)>=3)&((d<0).sum(0)<=10)&(S[0]<=3000)&(S[0]>=20)&((S[0]-S[-1])<=1500)
idx=np.where(dec)[0]
print(len(idx))
for i in idx[:40]: print('%08X'%(0x002E0000+i*2),S[:,i].tolist())
