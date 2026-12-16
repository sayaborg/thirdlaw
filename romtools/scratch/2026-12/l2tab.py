import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
import numpy as np
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_m1_play.st','rb').read()); e.run(5)
w=np.frombuffer(e.ram(),'<u2').astype(int); np.save('/tmp/l2ram.npy',w)
s=lambda v: v-65536 if v>32767 else v
hits=[i for i in np.where(w==448)[0] if i>0x80000 and (32 in w[i-16:i+16] or 52 in w[i-16:i+16])]
print(len(hits))
for i in hits[:14]: print(hex(0x06000000+(i*2-0x100000)), ' '.join(str(s(v)) for v in w[i-10:i+14]))
for v in (-2227,2227,-2331,52):
    idx=np.where(w==(v&0xffff))[0]; idx=idx[idx>0x80000]; print(v,[hex(0x06000000+(i*2-0x100000)) for i in idx[:12]],len(idx))
