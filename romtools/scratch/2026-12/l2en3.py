import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
import numpy as np
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_bot2.st','rb').read()); e.run(3)
BASE=0x06018824; N=257; S=0x78
def slots():
    w=np.frombuffer(e.ram(),'<u2')[0x80000:].astype(np.int32)
    return w[(BASE-0x06000000)//2:(BASE-0x06000000)//2+N*S//2].reshape(N,S//2).copy()
a=slots()
for i in range(240):
    k=['B'] if i%8<6 else []
    e.step(k); e.poke8(0x0601FCB9,24)
b=slots()
T=lambda r:(int(r[0])<<16)|int(r[1])
ch={}
for i in range(N):
    if T(a[i])>>16 in (0x0602,0x0603) and T(a[i])==T(b[i]):
        for f in range(S//2):
            d=int(b[i][f])-int(a[i][f])
            if d<0 and a[i][f]<5000 and a[i][f]>0 and f not in (16,17,18,19): ch.setdefault(f*2,[]).append((i,int(a[i][f]),int(b[i][f])))
for f in sorted(ch): 
    if len(ch[f])>=2: print('+%02X'%f,ch[f][:8])
print('types',{hex(T(r)):sum(1 for q in a if T(q)==T(r)) for r in a if T(r)>>16 in (0x0602,0x0603)})
i=[k for k in range(N) if T(a[k])==0x06039114][0]
print('slot',i,' '.join(str(int(x) if x<32768 else int(x)-65536) for x in a[i]))
