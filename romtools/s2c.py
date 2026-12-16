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
prev=None; same=0; ims=[]; virt=0
for f in range(3200):
    r=R(); cam=rd16(r,0x1bc); cy=rd16(r,0x1be)
    y=freey(cam+100,cy)
    if y is not None: w16(0x14ec,100); w16(0x14f0,y)
    w16(0x14d4,256)
    e.step(['B'] if (r[0x3ce]==1 and f%8<4) else []); r=R()
    c2=rd16(r,0x1bc); d=c2-cam
    if d not in (3,0) or f%100==0: print(f,'cam',cam,'->',c2,'cy',rd16(r,0x1be),'d',d,'handler',hex(rd16(r,0x14ca)),'nextobj',[rd16(r,0xdea0+i) for i in (0,2,4,6)], 'ptrs',hex(rd16(r,0x19c8)))
    same=same+1 if d==0 else 0
    if same==30: open('st_s2_gate.bin','wb').write(e.save()); print('STOP at',f,'cam',c2); break
    if f%200==0: ims.append(e.img().convert('RGB'))
S=Image.new('RGB',(256*6,224*((len(ims)+5)//6)))
for i,sc in enumerate(ims): S.paste(sc,((i%6)*256,(i//6)*224))
S=S.resize((S.width//2,S.height//2)); S.save('/tmp/s2c.png')
