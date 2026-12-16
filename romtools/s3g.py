from s3fly import *
e.load(open('st_s3_dome.bin','rb').read())
def enemies(r):
    out=[]
    for sl in range(0x1578,0x17bc,0x3a):
        h=rd16(r,sl)
        if h: out.append((hex(sl),'%04X'%h,rd16(r,0x1bc)+s16(rd16(r,sl+0x22)),rd16(r,0x1be)+s16(rd16(r,sl+0x26)),rd16(r,sl+0xa)))
    return out
r=R(); print(enemies(r))
import numpy as np
def attr():
    r=R(); ram=np.frombuffer(r,np.uint8); W=112;H=62;N=W*H
    lo=ram[0x12b92-0x10000+0x10000:0x12b92+N] if False else None
    full=e.ram()
    return full
ims=[]
def grid():
    b=e.ram(); r7e=np.frombuffer(b[0x7e0000],np.uint8); 
    ram=np.concatenate([r7e, np.frombuffer(b[0x7f0000],np.uint8)]) if 0x7f0000 in b else r7e
    W=112;H=62;N=W*H
    lo=ram[0x12b92:0x12b92+N].astype(int); bits=np.unpackbits(ram[0x11312:0x11312+(N+7)//8])[:N].astype(int)
    raw=(lo|(bits<<8)).reshape(H,W); return ram[0x11112:0x11312].astype(int)[raw]
print({k:len(v) for k,v in e.ram().items()})
g0=grid()
for f in range(900):
    r=R(); w16(0x14d4,256); wv(0x14ca+0x18,0); wv(0x14ca+0x1c,0)
    e.step(['Y','RIGHT'] if f%2==0 else ['RIGHT'])
    r=R()
    if f%60==0:
        print(f,ppos(r),[x for x in enemies(r) if x[1]=='F5F5']); ims.append(e.img().convert('RGB'))
    g=grid()
    if (g!=g0).any():
        ys,xs=np.nonzero(g!=g0); print('  f',f,'地形が変わった 行',ys.min(),ys.max(),'列',xs.min(),xs.max(),'→',sorted(set(g[g!=g0].tolist()))); g0=g
sheet(ims,'/tmp/s3g.png')
open('st_s3_dome2.bin','wb').write(e.save())
