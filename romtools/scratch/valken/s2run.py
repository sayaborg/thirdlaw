from inject import *
import numpy as np
A=np.load('scenes/scene_01_attr.npy')
e.load(open('st_stage2_fly.bin','rb').read())
def freey(wx,cy):
    c=(wx//16)%368; best=None
    for sy in range(40,200,8):
        r0=(cy+sy)//16
        if all(A[min(29,max(0,rr)),(c+dc)%368]==0 for rr in range(r0-2,r0+3) for dc in (-2,-1,0,1,2,3)):
            if best is None or abs(sy-112)<abs(best-112): best=sy
    return best
log=[]; ims=[]; last=None
for f in range(9000):
    r=R(); cam=rd16(r,0x1bc); cy=rd16(r,0x1be)
    y=freey(cam+100,cy)
    if y is not None: w16(0x14ec,100); w16(0x14f0,y)
    w16(0x14d4,256)
    dl=(r[0x3ce]==1)
    e.step(['B'] if dl and f%8<4 else []); r=R()
    key=(rd16(r,0x19d0)&0xff, hex(rd16(r,0x14ca)), rd16(r,0x1a50), rd16(r,0x1a4c), rd16(r,0x1a4e), r[0x3ce], rd16(r,0x19c8))
    if key!=last or f%300==0:
        log.append((f,rd16(r,0x1bc),rd16(r,0x1be))+key); last=key
    if f%375==0: ims.append(e.img().convert('RGB'))
    if rd16(r,0x14ca)==0 and f>100: print('player gone at',f); break
for l in log: print(l)
S=Image.new('RGB',(256*6,224*((len(ims)+5)//6)))
for i,sc in enumerate(ims): S.paste(sc,((i%6)*256,(i//6)*224))
S=S.resize((S.width//2,S.height//2)); S.save('/tmp/s2run.png'); open('st_s2_end.bin','wb').write(e.save())
