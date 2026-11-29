from inject import *
import math
base=open('st_stage2_fly.bin','rb').read()
def s32(r,lo,hi):
    v=rd16(r,hi)*65536+rd16(r,lo); return (v-2**32 if v>=2**31 else v)/65536
def s16(v): return v-65536 if v>=32768 else v
for ppos in ((60,112),(120,190)):
    e.load(base); r=R(); slot=[s for s in range(0x1578,0x17bc,0x3a) if rd16(r,s)==0][0]
    inject(slot,0x9a85,230,100,{}); print('自機',ppos)
    for f in range(150):
        w16(0x14ec,ppos[0]); w16(0x14f0,ppos[1]); w16(0x14d4,256) if f<90 else None
        e.step([]); r=R()
        if f%8==0 or f>88:
            L=[]
            for s in range(0x1286,0x14ca,0x3a):
                h=rd16(r,s)
                if h in (0xb026,0xb045):
                    vx,vy=s32(r,s+0x18,s+0x1a),s32(r,s+0x1c,s+0x1e)
                    L.append('%04X(%d,%d)v(%.2f,%.2f)a=%02X t=%d'%(h,s16(rd16(r,s+0x22)),s16(rd16(r,s+0x26)),vx,vy,rd16(r,s+0x2a)&0xff,s16(rd16(r,s+0x12))))
            if f%8==0 or rd16(r,0x14d4)!=256: print('  f%3d 敵(%d,%d) HP自機%d | %s'%(f,s16(rd16(r,slot+0x22)),s16(rd16(r,slot+0x26)),rd16(r,0x14d4),' ; '.join(L)))
