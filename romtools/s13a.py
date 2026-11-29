from sv import *
ims=[]; e.load(open('st_sc13_tour_end.bin','rb').read())
r=R(); setkill(set(rd16(r,s) for s in slots(r)))
for keys,lab in ((['RIGHT'],'右'),(['UP'],'上'),(['RIGHT','B'],'右＋跳ぶ')):
    f=survey(500,'場面 13 の右の端：'+lab,ims,'s14',keys=lambda f,k=keys:k,every=250)
    if R()[0x19d0]!=13: break
for i in range(4):
    sc=R()[0x19d0]; f=survey(3000,'場面 %d：何もしない'%sc,ims,'auto%d'%i,every=750)
    if R()[0x19d0]==sc: break
sheet(ims,'/tmp/s13a.png',cols=10,scale=0.5); open('st_after13.bin','wb').write(e.save())
ims=[]; e.load(open('st_sc16_play.bin','rb').read())
survey(3600,'場面 16：何もしない 60 秒',ims,'s16',every=600,stopsc=False); sheet(ims,'/tmp/s16a.png',cols=10,scale=0.5)
