import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
import numpy as np
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_m1_play.st','rb').read()); e.run(3)
BASE=0x06018824; N=257; S=0x78
def slots():
    w=np.frombuffer(e.ram(),'<u2')[0x80000:].astype(np.int32)
    return w[(BASE-0x06000000)//2:(BASE-0x06000000)//2+N*S//2].reshape(N,S//2).copy()
T=lambda r:(int(r[0])<<16)|int(r[1])
def census(tag):
    a=slots(); out=[]
    for i in range(N):
        t=T(a[i])
        if t>>16 in (0x0602,0x0603): out.append('%d:%05X(%d,%d|%d,%d,%d)'%(i,t&0xFFFFF,a[i][16],a[i][17],a[i][8],a[i][9],a[i][10]))
    print(tag,len(out),' '.join(out[:40]))
census('f0')
for k in range(6):
    e.run(300,['RIGHT']); census('f%d'%((k+1)*300))
