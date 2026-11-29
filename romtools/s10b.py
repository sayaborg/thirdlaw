import os; os.environ['SCENE']='10'
from go import *
ims=[]; e.load(open('st_sc10_tour_end.bin','rb').read())
go((3900,400)); survey(600,'種類 5E の場所で待つ',ims,'x',every=300)
r=R(); print([desc(r,s)+' +08=%04X'%rd16(r,s+8) for s in slots(r)])
watch(500,god=False,every=250,label='傷と弾',shotmax=14)
for i in range(4):
    r=R(); hs=set(rd16(r,s) for s in slots(r) if s16(rd16(r,s+0xa))>=1000); print('  −1：',['%04X'%h for h in hs],setkill(hs))
    survey(900,'倒したあと %d'%i,ims,'s10b',every=450)
    if R()[0x19d0]!=10: break
survey(1500,'次の場面',ims,'s10c',every=500,stopsc=False)
sheet(ims,'/tmp/s10b.png',cols=10,scale=0.5)
