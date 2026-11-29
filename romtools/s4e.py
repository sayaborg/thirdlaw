from s3obs3 import *
e.load(open('st_s3_next.bin','rb').read())
ims=[]; lastsc=4; lc=None; stall=0
for f in range(14000):
    r=R(); w16(0x14d4,256); e.step([]); r=R(); c=rd16(r,0x19c2)
    if c==lc:
        stall+=1
        if stall in (5,200) : print('f',f,'時計が止まった',c); ims.append(e.img().convert('RGB'))
        if stall>600 and stall%8<4: e.step(['B'])
    else:
        if stall>=5: print('f',f,'時計が動いた',c,'止まっていた',stall)
        stall=0
    lc=c
    if r[0x19d0]!=lastsc: print('f',f,'場面',lastsc,'→',r[0x19d0],'時計',c); lastsc=r[0x19d0]; ims.append(e.img().convert('RGB'))
    if f%1000==0: print(' f',f,'時計',c,'処理 %04X'%rd16(r,0x14ca),'cam',rd16(r,0x1bc),rd16(r,0x1be),'敵',[('%04X'%rd16(r,sl),rd16(r,sl+0xa)) for sl in range(0x1578,0x17bc,0x3a) if rd16(r,sl)]); ims.append(e.img().convert('RGB'))
sheet(ims,'/tmp/s4e.png',cols=6,scale=1); open('st_s4_late.bin','wb').write(e.save())
