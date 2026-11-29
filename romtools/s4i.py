from u4 import *
e.load(open('st_s3_next.bin','rb').read()); ims=[]
for _ in range(400): w16(0x14d4,256); e.step([])
open('st_s4_ready.bin','wb').write(e.save())
watch(1500,holdat=(1100,1904),every=0,img=20,ims=ims,label='大型機：自機を (1100,1904) に止めて 25 秒（傷を受ける）')
sheet(ims[:64],'/tmp/s4i.png',cols=8,scale=0.5)
