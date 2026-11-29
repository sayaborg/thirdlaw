from u4 import *
e.load(open('st_sc07_silo.bin','rb').read()); ims=[]
watch(900,keys=lambda f:['RIGHT'] if f<500 else [],god=True,every=150,img=45,ims=ims,label='サイロへ右に歩いて入る',btn_on_stall='B',shotmax=6)
r=R(); print('ほか',[('%04X'%rd16(r,sl),s16(rd16(r,sl+0xa)),s16(rd16(r,sl+0x22)),s16(rd16(r,sl+0x26))) for sl in range(0x17bc,0x1900,0x3a) if rd16(r,sl)])
watch(2400,god=True,every=300,img=120,ims=ims,label='そのまま 40 秒',btn_on_stall='B',shotmax=6)
sheet(ims,'/tmp/s7f.png',cols=10,scale=0.5); open('st_sc07_after.bin','wb').write(e.save())
