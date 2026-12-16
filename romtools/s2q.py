from inject import *
import math
def s16(v): return v-65536 if v>=32768 else v
def s32(r,lo,hi):
    v=rd16(r,hi)*65536+rd16(r,lo); return (v-2**32 if v>=2**31 else v)/65536
e.load(open('st_s2_bossarea.bin','rb').read()); ims=[]; shots={}; segst={}
B=0x1748
for f in range(1500):
    r=R(); w16(0x14d4,256)
    e.step(['B'] if (r[0x3ce]==1 and f%8<4) else []); r=R()
    bx,by=s16(rd16(r,B+0x22)),s16(rd16(r,B+0x26))
    if f in (330,400,470,540,900,1200):
        print(f,'boss',bx,by,'segs rel:',[(s16(rd16(r,s+0x22))-bx,s16(rd16(r,s+0x26))-by,'%04X'%rd16(r,s)) for s in range(0x1578,0x1748,0x3a) if rd16(r,s)])
    for s in range(0x1578,0x1748,0x3a):
        h=rd16(r,s); v=math.hypot(s32(r,s+0x18,s+0x1a),s32(r,s+0x1c,s+0x1e))
        st=(h, v>0.3)
        if st!=segst.get(s) and f>100: print('   f%d seg %04X 処理 %04X pos rel(%d,%d) v(%.2f,%.2f) hp %d 自機scr(%d,%d)'%(f,s,h,s16(rd16(r,s+0x22))-bx,s16(rd16(r,s+0x26))-by,s32(r,s+0x18,s+0x1a),s32(r,s+0x1c,s+0x1e),s16(rd16(r,s+0xa)),rd16(r,0x14ec),rd16(r,0x14f0)))
        segst[s]=st
    for s in range(0x1286,0x14ca,0x3a):
        h=rd16(r,s)
        if h and shots.get(s)!=h:
            print('   f%d 弾 %04X pos(%d,%d) boss(%d,%d) v(%.2f,%.2f) +0A=%d +2A=%04X'%(f,h,s16(rd16(r,s+0x22)),s16(rd16(r,s+0x26)),bx,by,s32(r,s+0x18,s+0x1a),s32(r,s+0x1c,s+0x1e),rd16(r,s+0xa),rd16(r,s+0x2a)))
        shots[s]=h
    h3=rd16(r,0x1782)
    if f%150==0: print(f,'AF07 part: %04X pos(%d,%d) hp %d | boss hp %d handler %04X sub %04X'%(h3,s16(rd16(r,0x1782+0x22)),s16(rd16(r,0x1782+0x26)),s16(rd16(r,0x1782+0xa)),s16(rd16(r,B+0xa)),rd16(r,B),rd16(r,B+0x28)))
open('st_s2_bossfight.bin','wb').write(e.save())
