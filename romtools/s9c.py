from sv import *
ims=[]; e.load(open('st_sc09_late.bin','rb').read())
for i in range(4):
    r=R(); setkill(set(rd16(r,s) for s in slots(r) if s16(rd16(r,s+0xa))>=500)); survey(1500,'',[],'c',every=5000)
open('st_sc09_ground.bin','wb').write(e.save())
for i in range(6):
    r=R(); setkill(set(rd16(r,s) for s in slots(r)))
    f=survey(400,'右へ歩く %d'%i,ims,'c',keys=lambda f:['RIGHT'],every=200)
    if R()[0x19d0]!=9: break
survey(2400,'次の場面',ims,'c2',every=600,stopsc=False)
sheet(ims,'/tmp/s9c.png',cols=10,scale=0.5)
