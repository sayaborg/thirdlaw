from inject import *
import math
base=open('st_stage2_fly.bin','rb').read()
def s32(r,lo,hi):
    v=rd16(r,hi)*65536+rd16(r,lo); return (v-2**32 if v>=2**31 else v)/65536
def s16(v): return v-65536 if v>=32768 else v
for ppos in ((60,112),(120,190),(200,40)):
    e.load(base); r=R(); slot=[s for s in range(0x1578,0x17bc,0x3a) if rd16(r,s)==0][0]
    inject(slot,0x9a85,230,100,{}); ms=None; out=[]; hp0=None
    for f in range(200):
        w16(0x14ec,ppos[0]); w16(0x14f0,ppos[1]); 
        if f<100: w16(0x14d4,256)
        e.step([]); r=R()
        if ms is None:
            for s in range(0x1286,0x14ca,0x3a):
                if rd16(r,s)==0xb026 and abs(s16(rd16(r,s+0x22))-s16(rd16(r,slot+0x22)))<8: ms=s; t0=f
        if ms is not None:
            h=rd16(r,ms)
            if h==0: out.append('f+%d 消えた（自機の耐久 %d）'%(f-t0,rd16(r,0x14d4))); break
            if (f-t0)%12==0 or h!=lasth: 
                vx,vy=s32(r,ms+0x18,ms+0x1a),s32(r,ms+0x1c,ms+0x1e)
                out.append('f+%d %04X (%d,%d) v(%.2f,%.2f) 速さ%.2f 角%d°'%(f-t0,h,s16(rd16(r,ms+0x22)),s16(rd16(r,ms+0x26)),vx,vy,math.hypot(vx,vy),math.degrees(math.atan2(vy,vx))))
            lasth=h
    print('自機',ppos,'\n   '+'\n   '.join(out))
