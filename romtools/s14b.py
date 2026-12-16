from sv import *
ims=[]; e.load(open('st_after14.bin','rb').read())
for keys,lab in ((['RIGHT'],'右'),(['LEFT'],'左'),(['UP'],'上')):
    f=survey(500,'場面 14 の上の階：'+lab,ims,'s15',keys=lambda f,k=keys:k,every=250)
    if R()[0x19d0]!=14: break
for i in range(5):
    sc=R()[0x19d0]; f=survey(4000,'場面 %d：何もしない'%sc,ims,'fin%d'%i,every=800)
    if R()[0x19d0]==sc: break
sheet(ims,'/tmp/s14b.png',cols=10,scale=0.5); open('st_after14b.bin','wb').write(e.save())
