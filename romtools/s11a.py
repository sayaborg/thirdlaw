from sv import *
ims=[]; e.load(open('st_sc11_s10x.bin','rb').read())
survey(1300,'場面 11 の始まり',ims,'q',every=650); open('st_sc11_play.bin','wb').write(e.save())
r=R(); print([desc(r,s)+' +08=%04X'%rd16(r,s+8) for s in slots(r)])
watch(900,god=False,every=300,img=60,ims=ims,label='ボス（耐久力 4500）：何もしない 15 秒',shotmax=30)
for i in range(3):
    r=R(); hs=set(rd16(r,s) for s in slots(r) if s16(rd16(r,s+0xa))>=4000); print('  −1：',['%04X'%h for h in hs],setkill(hs))
    survey(1500,'倒したあと %d'%i,ims,'s11k',every=500)
    if R()[0x19d0]!=11: break
survey(2400,'次の場面',ims,'s12',every=600,stopsc=False)
sheet(ims,'/tmp/s11a.png',cols=10,scale=0.5)
