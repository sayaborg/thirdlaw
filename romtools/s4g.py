import os; os.environ['SCENE']='4'
from s3obs3 import *
import numpy as np
e.load(open('st_s4_at_1288_632.bin','rb').read())
ims=[]; F=[0]
def hold(n,kill=False,note=''):
    for f in range(n):
        r=R(); w16(0x14d4,256); cx,cy=rd16(r,0x1bc),rd16(r,0x1be); x,y=ppos(r); wv(0x14ca+0x18,0); wv(0x14ca+0x1c,0); w16(0x14ec,x-cx); w16(0x14f0,y-cy)
        if kill and f==5:
            for sl in range(0x1578,0x17bc,0x3a):
                if rd16(r,sl)==0xF5B3: w16(sl+0xa,0xffff); print('  エンジンの耐久力を −1 に',hex(sl),'世界',cx+s16(rd16(r,sl+0x22)),cy+s16(rd16(r,sl+0x26)))
        e.step([]); F[0]+=1
        if F[0]%40==0: ims.append(e.img().convert('RGB'))
    r=R(); print(note,'自機',ppos(r),'時計',rd16(r,0x19c2),'場面',r[0x19d0],'敵',[('%04X'%rd16(r,sl),s16(rd16(r,sl+0xa)),rd16(r,0x1bc)+s16(rd16(r,sl+0x22)),rd16(r,0x1be)+s16(rd16(r,sl+0x26))) for sl in range(0x1578,0x17bc,0x3a) if rd16(r,sl)],'$19D4-DC',[rd16(r,a) for a in range(0x19d4,0x19de,2)])
def carry(goal,step=3,n=600):
    r=R(); x,y=ppos(r)
    for f in range(n):
        d=math.hypot(goal[0]-x,goal[1]-y)
        if d<step: break
        x+=step*(goal[0]-x)/d; y+=step*(goal[1]-y)/d
        r=R(); cx,cy=rd16(r,0x1bc),rd16(r,0x1be); w16(0x14ec,int(x)-cx); w16(0x14f0,int(y)-cy); wv(0x14ca+0x18,0); wv(0x14ca+0x1c,0); w16(0x14d4,256); e.step([]); F[0]+=1
        if F[0]%40==0: ims.append(e.img().convert('RGB'))
A0=np.load('scenes/scene_04_attr.npy')
hold(60,note='前')
carry((1180,470)); hold(30,note='エンジン 1 の前')
hold(240,kill=True,note='エンジン 1 を壊したあと')
def snap(): r=R(); return bytes(r[0x1900:0x1a40])+bytes(r[0x0:0x100])
for g in [(840,216),(488,88),(88,56)]:
    carry((g[0]+150,max(30,g[1]-40)),n=900); hold(40,note='次のエンジンの前'); a=snap(); hold(240,kill=True,note='壊したあと'); b=snap()
    print('   変わった値',[('%04X'%((0x1900+i) if i<0x140 else i-0x140),a[i],b[i]) for i in range(len(a)) if a[i]!=b[i] and not (0x1900+i in range(0x19c2,0x19c4)) and i<0x140][:24])
hold(600,note='全部のあと 10 秒'); hold(900,note='25 秒')
sheet(ims,'/tmp/s4g.png',cols=10,scale=0.5); open('st_s4_engines_dead.bin','wb').write(e.save())
