import sys, wave; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from emu import Emu
import numpy as np
e=Emu('v'); e.load(open(sys.argv[1],'rb').read())
def clear():
    m=e.data.memory
    for s in list(range(0x1286,0x14CA,0x3A))+list(range(0x1578,0x17BC,0x3A)): m.assign(0x7E0000+s,'|u1',0); m.assign(0x7E0000+s+1,'|u1',0)
for i in range(30): clear(); e.step([]); e.em.get_audio()
base=e.save()
def rec(keys, n=90, hold=1):
    e.load(base); buf=[]
    for i in range(n):
        if keys!='shots': clear()
        e.step(keys if i<hold else []); buf.append(e.em.get_audio().copy())
    return np.concatenate(buf).astype(float)
a0=rec([])
for name,keys,hold in (('fire_y',['Y'],1),('fire_x',['X'],1),('fire_a',['A'],1),('fire_b',['B'],1),('jump',['B'],20),('l',['L'],1),('r',['R'],1)):
    a=rec(keys,90,hold); L=min(len(a),len(a0)); d=a[:L]-a0[:L]; print(name, int(np.sqrt((d**2).mean())))
