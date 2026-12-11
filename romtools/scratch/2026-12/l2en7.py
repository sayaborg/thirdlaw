import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
import numpy as np
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_m1_enemy.st','rb').read()); e.run(3)
BASE=0x06018824; N=257; S=0x78
def slots():
    w=np.frombuffer(e.ram(),'<u2')[0x80000:].astype(np.int32)
    return w[(BASE-0x06000000)//2:(BASE-0x06000000)//2+N*S//2].reshape(N,S//2).copy()
T=lambda r:(int(r[0])<<16)|int(r[1])
a=slots(); en=[i for i in range(N) if int(a[i][0])==0x0603 and (T(a[i])&0xFFFF) not in (0x909C,0x90BC)]
print('enemy slots',[(i,hex(T(a[i]))) for i in en])
hist={i:[a[i].copy()] for i in en}
for k in range(40):
    for j in range(10): e.step(['B'] if j<6 else [])
    b=slots()
    for i in en:
        if T(b[i])==T(a[i]): hist[i].append(b[i].copy())
for i in en[:4]:
    H=np.stack(hist[i]); ch=[f for f in range(S//2) if len(set(H[:,f].tolist()))>1]
    print('slot',i,hex(T(a[i])),'n',len(H))
    for f in ch[:26]: print('   +%02X'%(f*2),' '.join(str(int(v) if v<32768 else int(v)-65536) for v in H[::4,f][:11]))
