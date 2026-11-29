from u4 import *
import numpy as np
ims=[]
# (c) 最後のエンジンだけを壊す
e.load(open('st_s4_ready.bin','rb').read())
carry((1180,470)); carry((1150,300)); carry((900,120)); carry((600,40)); carry((150,36))
r=R(); print('着いた',P(r),'時計',rd16(r,0x19c2),[desc(r,s) for s in slots(r)])
print('4 基目だけ −1：',setkill((0xF5B3,))); watch(500,god=True,holdat=(150,36),every=0,quiet=True,img=60,ims=ims,label='4 基目だけ壊した',btn_on_stall='B')
r=R(); print('  $19DC',rd16(r,0x19dc),'場面',r[0x19d0])
# (b) 1 基目の噴射の上に置く
e.load(open('st_s4_ready.bin','rb').read())
carry((1180,470)); r=R(); print([desc(r,s) for s in slots(r)])
for y in (420,380,340,300,200):
    for x in (1080,1040,1120):
        place(x,y,2); h=watch(90,god=False,holdat=(x,y),every=0,quiet=True,label='噴射の上 (%d,%d)'%(x,y))
# 当たりの形：エンジン 1 のまわり
A=np.load('scenes/scene_04_attr.npy')
for gy in range(20,42): print('%4d '%(gy*16)+''.join('#' if A[gy,gx] in (0x98,0x88,0x8c,0x8a,0x8e) else ('/' if A[gy,gx] else '.') for gx in range(56,84)))
sheet(ims,'/tmp/s4l.png',cols=10,scale=0.5)
