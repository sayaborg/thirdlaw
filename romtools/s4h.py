import os; os.environ['SCENE']='4'
from s3obs3 import *
import numpy as np
e.load(open('st_s4_engines_dead.bin','rb').read())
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


def killc(which):
    r=R()
    for sl in range(0x1578,0x17bc,0x3a):
        if rd16(r,sl) in which: w16(sl+0xa,0xffff); print('  耐久力を −1 に %04X'%rd16(r,sl))
carry((150,36),n=900); hold(40,note='エンジン 4 の前'); hold(240,kill=True,note='エンジン 4 を壊したあと 4 秒'); hold(240,note='8 秒')
killc((0xC641,0xC623)); hold(300,note='大型機の本体を −1 にして 5 秒')
killc((0xC709,0xC6EA)); hold(300,note='大型機の部品を −1 にして 5 秒'); hold(600,note='さらに 10 秒')
sheet(ims,'/tmp/s4h.png',cols=10,scale=0.5)
