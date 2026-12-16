import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
import numpy as np
e=Sat(); e.run(2); st=open('l2_run_m1_12000.st','rb').read()
e.load(st); e.run(2)
def bar():
    a=np.array(e.img())[34:44,250:310]
    g=(a[:,:,1]>150)&(a[:,:,0]<200)
    return int(g.sum(axis=1).max())
out=[]
for k in range(40):
    e.run(45,['R']); out.append((bar(), e.peek16(0x060189A8)))
print(out)
e.img().crop((240,28,320,48)).resize((320,80)).save('bar.png')
