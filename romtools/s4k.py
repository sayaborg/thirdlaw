from u4 import *
ims=[]
e.load(open('st_s4_ready.bin','rb').read())
watch(60,god=True,holdat=(1100,1904),every=0,quiet=True,label='')
setkill((0xC709,0xC6EA)); watch(1500,god=True,every=0,img=50,ims=ims,label='本体を壊したあと（止まったら B）',btn_on_stall='B')
r=R(); print('$19DC',rd16(r,0x19dc),'$19D4-DA',[rd16(r,a) for a in range(0x19d4,0x19dc,2)])
sheet(ims,'/tmp/s4k.png',cols=10,scale=0.5)
