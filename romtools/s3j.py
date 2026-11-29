from s3obs import *
e.load(open('st_s3_rail.bin','rb').read())
fly([(300,400)])
K=(0xBC72,0xBCFF,0xBC7D,0xBCAA,0xBCB3)
for f in range(400):
    r=R()
    for sl in range(0x1578,0x17bc,0x3a):
        if rd16(r,sl) and rd16(r,sl) not in K: w16(sl,0)
    wv(0x14ca+0x18,0); wv(0x14ca+0x1c,0); w16(0x14d4,256); e.step([]); r=R(); cx,cy=rd16(r,0x1bc),rd16(r,0x1be); px,py=ppos(r)
    for s in range(0x1286,0x14ca,0x3a):
        h=rd16(r,s)
        if h in (0xBD35,0xBD42) and f%6==0: print(f,'%04X'%h,'世界(%d,%d) 自機から(%d,%d) v(%.2f,%.2f) 速さ %.2f 向き %02X 目標 %02X +10=%d +12=%d'%(cx+s16(rd16(r,s+0x22)),cy+s16(rd16(r,s+0x26)),cx+s16(rd16(r,s+0x22))-px,cy+s16(rd16(r,s+0x26))-py,s32(r,s+0x18,s+0x1a),s32(r,s+0x1c,s+0x1e),math.hypot(s32(r,s+0x18,s+0x1a),s32(r,s+0x1c,s+0x1e)),rd16(r,s+0x28)&0xff,rd16(r,s+0x2a)&0xff,s16(rd16(r,s+0x10)),s16(rd16(r,s+0x12))))
    if rd16(r,0x14d4)!=256: print(f,'被弾',rd16(r,0x14d4)-256)
