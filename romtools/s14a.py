from sv import *
ims=[]; e.load(open('st_sc14_s14.bin','rb').read())
survey(900,'場面 14 の始まり',ims,'q',every=450); open('st_sc14_play.bin','wb').write(e.save())
r=R(); print([desc(r,s)+' +08=%04X'%rd16(r,s+8) for s in slots(r)])
watch(900,god=False,every=300,img=60,ims=ims,label='場面 14 のボス（耐久力 5500）：何もしない 15 秒',shotmax=24)
r=R(); hs=set(rd16(r,s) for s in slots(r) if s16(rd16(r,s+0xa))>=5000); print('  −1：',['%04X'%h for h in hs],setkill(hs))
for i in range(5):
    sc=R()[0x19d0]; f=survey(3600,'場面 %d：そのあと'%sc,ims,'chain%d'%i,every=900)
    if R()[0x19d0]==sc: break
sheet(ims,'/tmp/s14a.png',cols=10,scale=0.5); open('st_after14.bin','wb').write(e.save())
