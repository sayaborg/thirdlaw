from u4 import *
e.load(open('st_sc07_preboss.bin','rb').read()); ims=[]
carry((3200,150),step=3); carry((3400,150),step=2)
watch(260,god=True,every=0,quiet=True,label='入る',btn_on_stall='B')
r=R(); print('自機',P(r),'cam',rd16(r,0x1bc),s16(rd16(r,0x1be)),'範囲',[s16(rd16(r,a)) for a in range(0x19c4,0x19cc,2)],[desc(r,s) for s in slots(r)])
open('st_sc07_boss.bin','wb').write(e.save())
watch(1200,god=False,every=150,img=40,ims=ims,label='場面 7 の中ボス（種類 30）：何もしない 20 秒',shotmax=40,btn_on_stall='B')
sheet(ims,'/tmp/s7b.png',cols=10,scale=0.5)
print('倒す：',setkill(set(rd16(R(),s) for s in slots(R()) if s16(rd16(R(),s+0xa))>2000)))
ims=[]; watch(900,god=True,every=300,img=60,ims=ims,label='倒したあと',btn_on_stall='B')
r=R(); print('自機',P(r),'cam',rd16(r,0x1bc),s16(rd16(r,0x1be)),'範囲',[s16(rd16(r,a)) for a in range(0x19c4,0x19cc,2)]); open('st_sc07_postboss.bin','wb').write(e.save())
sheet(ims,'/tmp/s7c.png',cols=8,scale=0.5)
