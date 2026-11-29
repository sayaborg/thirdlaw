from s3fly import *
def enemies(r):
    out=[]
    for sl in range(0x1578,0x17bc,0x3a):
        h=rd16(r,sl)
        if h: out.append((hex(sl),'%04X'%h,rd16(r,0x1bc)+s16(rd16(r,sl+0x22)),rd16(r,0x1be)+s16(rd16(r,sl+0x26)),rd16(r,sl+0xa)))
    return out
