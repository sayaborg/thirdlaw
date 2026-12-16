import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from emu import Emu
import numpy as np
e=Emu('v'); e.load(open(sys.argv[1],'rb').read())
for i in range(int(sys.argv[2])): e.step([]); e.em.get_audio()
base=e.save()
def rec(n):
    e.load(base)
    if n: e.data.memory.assign(0x7E19D8,'|u1',n)
    buf=[]
    for i in range(60): e.step([]); buf.append(e.em.get_audio())
    return np.concatenate(buf).astype(float)
a0=rec(0)
res=[]
for n in range(1,128):
    a=rec(n); L=min(len(a),len(a0)); d=int(np.sqrt(((a[:L]-a0[:L])**2).mean()))
    if d: res.append((hex(n),d))
print(res)
