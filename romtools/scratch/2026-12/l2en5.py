import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
import numpy as np
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_m1_play.st','rb').read()); e.run(3)
BASE=0x06018824; N=257; S=0x78
def cnt():
    w=np.frombuffer(e.ram(),'<u2')[0x80000:].astype(np.int32); a=w[(BASE-0x06000000)//2:(BASE-0x06000000)//2+N*S//2].reshape(N,S//2)
    from collections import Counter
    return Counter('%05X'%(((int(r[0])<<16)|int(r[1]))&0xFFFFF) for r in a if int(r[0]) in (0x0602,0x0603))
last=None
for f in range(0,16000,100):
    e.run(100)
    if e.peek16(0x060189A8)<700: e.poke8(0x060189A8,2); e.poke8(0x060189A9,0xBC)
    c=cnt(); key=tuple(sorted(c.items()))
    if key!=last: print(f+100,dict(c),'x',e.peek16(0x06018960+0x9E),flush=True); last=key
