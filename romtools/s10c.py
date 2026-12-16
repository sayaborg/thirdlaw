import os; os.environ['SCENE']='10'
from go import *
ims=[]; e.load(open('st_sc10_tour_end.bin','rb').read())
for g in [(4380,180),(4560,200)]:
    go(g); f=survey(500,'右へ歩く %s'%(g,),ims,'s10x',keys=lambda f:['RIGHT'],every=250)
    if R()[0x19d0]!=10: break
survey(3000,'次の場面',ims,'s11',every=500,stopsc=False)
sheet(ims,'/tmp/s10c.png',cols=10,scale=0.5)
