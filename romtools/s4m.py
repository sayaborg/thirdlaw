from u4 import *
import numpy as np
A=np.load('scenes/scene_04_attr.npy'); S=np.isin(A,[0x98,0x88,0x8c,0x8a,0x8e])
for ex,ey in ((1080,504),(840,216),(488,88),(88,56)):
    gx=ex//16; col=[gy*16 for gy in range(A.shape[0]) if S[gy,gx]]; 
    top=col[0]; print('エンジン',(ex,ey),'列 x',gx*16,'固い所の上端 y',top,'／その列の空き', [gy*16 for gy in range(0,ey//16+8) if not S[gy,gx]][:6], '幅', [x*16 for x in range(gx-6,gx+7) if S[max(0,ey//16-6),x]])
e.load(open('st_s4_ready.bin','rb').read())
carry((1180,470)); carry((1150,300)); carry((900,120)); carry((600,40)); carry((150,36))
r=R(); n=0
for sl in slots(r):
    if rd16(r,sl)==0xF5B3 and rd16(r,0x1bc)+s16(rd16(r,sl+0x22))==88: w16(sl+0xa,0xffff); n+=1
print('4 基目だけ −1：',n); watch(600,god=True,holdat=(150,36),every=0,quiet=True,label='4 基目だけ壊した',btn_on_stall='B')
r=R(); print('  $19DC',rd16(r,0x19dc),'場面',r[0x19d0],[desc(r,s) for s in slots(r)])
watch(900,god=True,every=0,quiet=True,label='さらに 15 秒',btn_on_stall='B'); r=R(); print('  $19DC',rd16(r,0x19dc),'場面',r[0x19d0])
e.load(open('st_s4_ready.bin','rb').read()); carry((1180,470)); place(1160,470,2)
watch(240,keys=lambda f:['LEFT'],god=False,every=0,label='エンジン 1 の噴射へ右から押しつける')
