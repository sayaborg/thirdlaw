import sys, os
sys.path[:0]=['/home/claude/thirdlaw/romtools','/home/claude/thirdlaw/romtools/scratch/leynos']
import leynos_lu as lu, leynos_stages; sys.modules['lu']=lu; sys.modules['stages']=leynos_stages
from lspr import grab, draw
import numpy as np
from PIL import Image
e=lu.e
os.chdir('/home/claude/thirdlaw/assets/original/romdata/states/leynos')
e.load(open('st_scene8c.bin','rb').read()); e.run(1)
m=lu.mem(); print('cam', lu.w16(m,0xF096), lu.w16(m,0xF098), 'pl', lu.w16(m,0xB03C), lu.w16(m,0xB038))
def W(a,v): e.data.memory.assign(0xFF0000+a,'|u1',(v>>8)&255); e.data.memory.assign(0xFF0000+a+1,'|u1',v&255)
tx,ty=int(sys.argv[1]),int(sys.argv[2])
seen={}
for f in range(int(sys.argv[3]) if len(sys.argv)>3 else 120):
    px,py=lu.w16(m,0xB03C),lu.w16(m,0xB038); cx,cy=lu.w16(m,0xF096),lu.w16(m,0xF098)
    dx=tx-(cx+px); dy=ty-(cy+py)
    W(0xB03C,px+max(-3,min(3,dx))); W(0xB038,py+max(-3,min(3,dy)))
    e.data.memory.assign(0xFF0000+0xB044,'|u1',16)
    e.step([])
    m=lu.mem()
    if f%10==0:
        hs=[]
        for a in range(0xB3A0,0xB710,0x2C):
            h=lu.w16(m,a)
            if h: hs.append('%04X@%d,%d'%(h,lu.s16(lu.w16(m,a+0xC)),lu.s16(lu.w16(m,a+8))))
        print(f,'pl',lu.w16(m,0xB03C)+lu.w16(m,0xF096),lu.w16(m,0xB038)+lu.w16(m,0xF098),'cam',lu.w16(m,0xF096),lu.w16(m,0xF098),hs[:12])
e.img().save('/tmp/warp.png') if hasattr(e,'img') else None
