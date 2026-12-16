from u4 import *
e.load(open('st_sc07_tour_end.bin','rb').read()); ims=[]
r=R(); print('自機',P(r),'cam',rd16(r,0x1bc),s16(rd16(r,0x1be)),'ほか',[('%04X'%rd16(r,sl),s16(rd16(r,sl+0x22)),s16(rd16(r,sl+0x26))) for sl in range(0x17bc,0x1900,0x3a) if rd16(r,sl)])
watch(300,god=True,every=0,img=60,ims=ims,label='右の端で待つ',btn_on_stall='B')
watch(600,keys=lambda f:['RIGHT'],god=True,every=0,img=60,ims=ims,label='右へ歩く',btn_on_stall='B')
for g in [(5700,600),(5600,400),(5800,120)]:
    carry(g); watch(240,god=True,every=0,img=80,ims=ims,label='運ぶ %s'%(g,),btn_on_stall='B')
sheet(ims,'/tmp/s7d.png',cols=8,scale=0.5)
