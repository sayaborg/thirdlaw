import sys,struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
e=Emu('l'); e.load(open('/home/user/thirdlaw/assets/original/romdata/states/leynos/st_scene6b.bin','rb').read())
import numpy as np
def m():
    a=np.frombuffer(e.ram()[0xff0000],np.uint8); b=np.empty_like(a); b[0::2]=a[1::2]; b[1::2]=a[0::2]; return b
def w16(r,a): return int(r[a])<<8|int(r[a+1])
seen=False
for f in range(9000):
    e.data.memory.assign(0xFF0000+0xB044,'|u1',16)
    k=['RIGHT']
    if f%90<25: k.append('B')
    if f%8<4: k.append('A')
    e.step(k); r=m()
    if f>=3815: print(f, w16(r,0xF096))
    if f%1000==0: print(f,'cam',w16(r,0xF096),w16(r,0xF098))
    for a in range(0xB000,0xB800,2):
        pass
    for a in list(range(0xB030,0xB1E8,0x2C))+list(range(0xB3A0,0xB710,0x2C)):
        if w16(r,a)==0x3F76 and not seen:
            seen=True; print('3F76 at f',f,'cam',w16(r,0xF096),w16(r,0xF098),'obj x',w16(r,a+0xC),'y',w16(r,a+8))
    if seen and f%50==0: pass
    if seen: break
