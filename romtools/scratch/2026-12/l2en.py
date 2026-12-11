import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
import numpy as np
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_bot2.st','rb').read()); e.run(3)
w=np.frombuffer(e.ram(),'<u2').astype(int)
base=(0x06018960-0x06000000+0x100000)//2
# 自機の記録の大きさを、同じ形の記録（＋3C・＋3E・＋9E・＋A2 がそれらしい値）が等間隔に並ぶかで探す
pl=w[base:base+0x160//2]
print('player hp',w[base+0x48//2],'x',w[base+0x9E//2],'y',w[base+0xA2//2])
for stride in (0x100,0x120,0x140,0x150,0x160,0x180,0x1A0,0x1C0,0x200):
    xs=[int(w[base+(k*stride+0x9E)//2]) for k in range(1,8)]; hp=[int(w[base+(k*stride+0x48)//2]) for k in range(1,8)]
    print(hex(stride),'x',xs,'hp',hp)
