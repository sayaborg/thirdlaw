from sv import *
ims=[]; e.load(open('st_sc11_15.bin','rb').read())
survey(1500,'場面 17 の始まり',ims,'q',every=750); open('st_sc17_play.bin','wb').write(e.save())
r=R(); print('自機',P(r),'処理 %04X'%rd16(r,0x14ca),'cam',rd16(r,0x1bc),s16(rd16(r,0x1be)),'範囲',[s16(rd16(r,a)) for a in range(0x19c4,0x19cc,2)],'grav %04X'%rd16(r,0x1958))
print([desc(r,s)+' +08=%04X'%rd16(r,s+8) for s in slots(r)])
watch(900,god=False,every=300,img=60,ims=ims,label='最後の敵：何もしない 15 秒',shotmax=30)
for flags in (0,1):
    e.load(open('st_sc17_play.bin','rb').read())
    if flags: w16(0x19dc,1); w16(0x19de,1)
    r=R(); hs=set(rd16(r,s) for s in slots(r) if s16(rd16(r,s+0xa))>=1000); print('成功の印',flags,' −1：',['%04X'%h for h in hs],setkill(hs))
    for i in range(4):
        sc=R()[0x19d0]; survey(2500,'倒したあと（印 %d）場面 %d'%(flags,sc),ims,'end%d'%flags,every=1250)
        r=R(); hs=set(rd16(r,s) for s in slots(r) if s16(rd16(r,s+0xa))>=1000)
        if R()[0x19d0]!=sc: break
        if hs: print('  まだいる',['%04X'%h for h in hs]); setkill(hs)
    print('  → 場面',R()[0x19d0])
sheet(ims,'/tmp/s17a.png',cols=10,scale=0.5)
