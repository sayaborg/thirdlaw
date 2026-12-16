import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
import numpy as np
from collections import Counter
e=Sat(); e.run(2); st=open('/home/claude/rom/saturn_save/l2_m1_play.st','rb').read()
BASE=0x06018824; N=257; S=0x78
def cnt():
    w=np.frombuffer(e.ram(),'<u2')[0x80000:].astype(np.int32); a=w[(BASE-0x06000000)//2:(BASE-0x06000000)//2+N*S//2].reshape(N,S//2)
    return sum(1 for r in a if int(r[0])==0x0603 and int(r[1]) not in (0x909C-65536,0x90BC-65536,0x909C,0x90BC))
def trial(name,script,n):
    e.load(st); e.run(3); first=None
    for i in range(n):
        e.step(script(i))
        if i%50==0 and cnt()>0 and first is None: first=i; break
    print(name,'first enemy at',first,'x',e.peek16(0x06018960+0x9E),'y',e.peek16(0x06018960+0xA2),flush=True)
trial('fire only',lambda i:['B'] if i%8<6 else [],2500)
trial('walk right',lambda i:['RIGHT'],2500)
trial('walk left',lambda i:['LEFT'],2500)
trial('dash right',lambda i:['RIGHT','R2'],2500)
trial('jump+boost',lambda i:['A'] if i%200<150 else [],2500)
trial('right+fire',lambda i:['RIGHT']+(['B'] if i%8<6 else []),2500)
