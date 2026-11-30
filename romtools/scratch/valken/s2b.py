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
last=None; ims=[]; stopf=None; pc=None
for f in range(4200):
    r=R(); cam=rd16(r,0x1bc); cy=rd16(r,0x1be)
    if cam<4160 and stopf is None:
        y=freey(cam+100,cy)
        if y is not None: w16(0x14ec,100); w16(0x14f0,y)
    elif stopf is None: stopf=f; print('scroll stop at frame',f); open('st_s2_gate.bin','wb').write(e.save())
    w16(0x14d4,256)
    keys=['B'] if (r[0x3ce]==1 and f%8<4) else []
    if stopf: 
        t=f-stopf
        keys=['RIGHT'] if t%600<400 else ['RIGHT','DOWN']
        if t%3==0: keys=keys+['B'] if (t//60)%2 else keys
    e.step(keys); r=R()
    key=(rd16(r,0x19d0)&0xff, hex(rd16(r,0x14ca)), hex(rd16(r,0x1958)), rd16(r,0x19c8), rd16(r,0x1a4c),rd16(r,0x1a4e))
    if key!=last or (stopf and (f-stopf)%200==0):
        print(f,'cam',rd16(r,0x1bc),rd16(r,0x1be),'scr',rd16(r,0x14ec),rd16(r,0x14f0),key); last=key
    if stopf and (f-stopf)%160==0 and len(ims)<24: ims.append(e.img().convert('RGB'))
S=Image.new('RGB',(256*6,224*((len(ims)+5)//6)))
for i,sc in enumerate(ims): S.paste(sc,((i%6)*256,(i//6)*224))
S.save('/tmp/s2b.png')
