from s3fly import *
from s3g_util import enemies
e.load(open('st_s3_dome2.bin','rb').read())
L=Log(); ims=[]
fly([(1640,850)],log=L,shots=(60,ims))
r=R(); print(ppos(r),enemies(r),'cam',rd16(r,0x1bc),rd16(r,0x1be))
last=None
for f in range(1500):
    r=R(); w16(0x14d4,256)
    if rd16(r,0x14ca)==0x88e5: wv(0x14ca+0x18,0); wv(0x14ca+0x1c,0)
    e.step(['Y','RIGHT'] if f%2==0 else ['RIGHT']); r=R(); L.tick(r)
    st=(r[0x19d0],'%04X'%rd16(r,0x14ca),[x[1:] for x in enemies(r) if x[1] in ('BE43','BE5A') or x[2]>1700], r[0x3ce])
    key=(st[0],st[1],st[3],tuple(x[0] for x in st[2]))
    if key!=last or f%120==0: print(f,ppos(r),st); last=key
    if f%50==0: ims.append(e.img().convert('RGB'))
    if r[0x19d0]!=2: break
sheet(ims,'/tmp/s3h.png'); open('st_s3_after_hatch.bin','wb').write(e.save())
