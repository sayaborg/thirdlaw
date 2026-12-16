# レイノス：やられたあと GAME OVER → タイトルの CONTINUE n → 面の始め（mission-rules-proposal.md 1.4）
import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import *
import numpy as np
ST='/home/user/thirdlaw/assets/original/romdata/states/leynos/'
e=Emu('l')
def mem():
    a=np.frombuffer(e.ram()[16711680],np.uint8); b=np.empty_like(a); b[0::2]=a[1::2]; b[1::2]=a[0::2]; return b
w16=lambda m,a:int(m[a])<<8|int(m[a+1])
def p8(a,v): e.data.memory.assign(0xFF0000+a,'|u1',v&255)
name=sys.argv[1]; e.load(open(ST+name,'rb').read()); e.run(60)
m=mem(); print('stage',w16(m,0x805A),'hp',m[0xB044],'task %X'%(w16(m,0x8000)<<16|w16(m,0x8002)))
p8(0xB044,0xFF)
prev=None; imgs=[]; m0=mem()
for f in range(int(sys.argv[2]) if len(sys.argv)>2 else 4000):
    k=['START'] if (f>int(sys.argv[3] if len(sys.argv)>3 else 900) and f%60<4) else []
    e.step(k); m=mem()
    st=(w16(m,0x805A),w16(m,0x8000)<<16|w16(m,0x8002))
    if st!=prev: print(f,'stage',st[0],'task %X'%st[1],'hp',m[0xB044],'scr',w16(m,0xF096),w16(m,0xF098)); prev=st
    if f%120==0 and len(imgs)<32: imgs.append(e.img().convert('RGB'))
sheet(imgs,8,'/tmp/work/l_%s.png'%name[:-4],0.5)
# --- 続き（CONTINUE を選ぶ）
# exec(open('/tmp/work/lcont.py').read().split("name=sys.argv")[0])
# e.load(open(ST+'st_stage3_play.bin','rb').read()); e.run(60)
# ims=[]
# for rnd in range(4):
#     p8(0xB044,0xFF); e.run(2900); ims.append(e.img().convert('RGB'))
#     e.run(4,['START'])
#     for f in range(1500):
#         e.step(['C'] if f%60<3 else []); m=mem()
#         if f>600 and (w16(m,0x8000)<<16|w16(m,0x8002))==0xEA56: break
#     m=mem(); print(rnd,'stage',w16(m,0x805A),'task %X'%(w16(m,0x8000)<<16|w16(m,0x8002)),f)
#     ims.append(e.img().convert('RGB'))
# sheet(ims,4,'/tmp/work/lcount.png',1)
