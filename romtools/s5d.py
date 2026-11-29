from u4 import *
ims=[]
e.load(open('st_s5_start.bin','rb').read())
watch(560,god=True,every=0,quiet=True,label='説明を送る',btn_on_stall='B')
r=R(); print('自機',P(r),'cam',rd16(r,0x1bc),s16(rd16(r,0x1be)),'カメラの範囲',[s16(rd16(r,a)) for a in range(0x19c4,0x19d0,2)]); open('st_s5_play.bin','wb').write(e.save())
watch(1500,god=False,every=100,img=50,ims=ims,label='場面 5：何もしない 25 秒',btn_on_stall='B',shotmax=30)
sheet(ims,'/tmp/s5d.png',cols=10,scale=0.5)
