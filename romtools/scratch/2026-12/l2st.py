import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
import numpy as np
e=Sat(); e.run(2); st=open('/home/claude/rom/saturn_save/l2_m1_play.st','rb').read()
B0,B1=0x118960,0x118AC0
def W(): return np.frombuffer(e.ram(),'<u2')[B0//2:B1//2].astype(int).copy()
def trial(name,keys,n=50,pre=()):
    e.load(st); e.run(20)
    if pre: e.run(4,pre)
    rows=[]
    for i in range(n): e.step(keys); rows.append(W())
    S=np.stack(rows); ch=np.where((S!=S[0]).any(0))[0]
    print('==',name)
    for c in ch: print('  +%03X'%(B0-0x118960+c*2), ' '.join('%5d'%(v if v<32768 else v-65536) for v in S[::max(1,n//12),c]))
trial('RIGHT',['RIGHT'],60)
for b in ('A','Y','X','L','R','UP'): trial('btn '+b,[b],48)
