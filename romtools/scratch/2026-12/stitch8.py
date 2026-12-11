import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools'); sys.path.insert(0,'.')
from bg import *
from emu import *
from PIL import Image
import numpy as np
e=Emu('v'); e.load(open(sys.argv[1],'rb').read())
rows={}; hs=set(); vs=[]
for f in range(int(sys.argv[2])):
    e.data.memory.assign(0x7e14d4,'|u1',255); e.step(['A'] if f%20<2 else [])
    if f%4: continue
    st=e.save(); img,pri,r,mode,cg=bgmap(st,0,4); h=r['h']; v=r['v']; vs.append(v); hs.add(h)
    for y in range(224):
        ab=(v+y)&0xffff; row=img[(v+y)%256]
        rows[ab]=row.copy()
print('v range',min(vs),max(vs),'h',sorted(hs)[:5],len(hs))
ks=sorted(rows); print('rows',ks[0],ks[-1],len(ks))
# 連続した範囲（16bitの折り返しを考える）
import collections
arr=np.array(ks)
big=np.zeros((len(ks),512,4),np.uint8)
for i,k in enumerate(ks): big[i]=rows[k]
Image.fromarray(big).save('/tmp/sc8_shuttle.png'); print(big.shape)
