from sv import *
ims=[]; e.load(open('st_next_after11.bin','rb').read())
f=survey(900,'右へ歩く',ims,'s12y',keys=lambda f:['RIGHT'],every=300)
if R()[0x19d0]==11: f=survey(900,'左へ歩く',ims,'s12y',keys=lambda f:['LEFT'],every=300)
survey(3000,'次',ims,'s12z',every=500,stopsc=False)
sheet(ims,'/tmp/s11c.png',cols=10,scale=0.5); open('st_after11b.bin','wb').write(e.save())
