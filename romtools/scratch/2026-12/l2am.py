import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
import numpy as np
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_m1_play.st','rb').read()); e.run(2)
def snap(): return np.frombuffer(e.ram(),np.uint8)[0x100000:].astype(int).copy()
a=snap(); 
for _ in range(2): e.run(6,['B']); e.run(30)
b=snap()
for _ in range(2): e.run(6,['B']); e.run(30)
c=snap()
idx=np.where((a>b)&(b>c)&(a<=64)&(a-c<=8))[0]
print([(hex(0x06000000+(i^1)),int(a[i]),int(b[i]),int(c[i])) for i in idx[:20]])
