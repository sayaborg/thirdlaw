from u4 import *
ims=[]
e.load(open('st_s4_ready.bin','rb').read())
watch(60,god=True,holdat=(1100,1904),every=0,quiet=True,label='')
print('腕を −1：',setkill((0xC641,0xC623))); watch(700,god=False,holdat=(1100,1904),every=120,img=30,ims=ims,label='腕（耐久力 1000）を壊したあと')
e.load(open('st_s4_ready.bin','rb').read())
watch(60,god=True,holdat=(1100,1904),every=0,quiet=True,label='')
print('本体を −1：',setkill((0xC709,0xC6EA))); watch(700,god=True,holdat=(1100,1904),every=120,img=30,ims=ims,label='本体（耐久力 4000）を壊したあと')
r=R(); print('得点 $?',[hex(rd16(r,a)) for a in (0x1f0,0x1f2,0x1f4)],'$19DC',rd16(r,0x19dc))
sheet(ims,'/tmp/s4j.png',cols=8,scale=0.5)
