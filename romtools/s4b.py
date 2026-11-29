import os; os.environ['SCENE']='4'
from s3obs3 import *
e.load(open('st_s3_next.bin','rb').read())
class L4(Log):
    def tick(s,r,quiet=False):
        Log.tick(s,r,quiet)
        if s.f%240==0: print('   f',s.f,'自機',ppos(r),'cam',rd16(r,0x1bc),rd16(r,0x1be),'処理 %04X'%rd16(r,0x14ca),'19C4-CE',[rd16(r,a) for a in range(0x19c4,0x19d0,2)],'$3ce',r[0x3ce],'敵',[('%04X'%rd16(r,sl),rd16(r,sl+0xa)) for sl in range(0x1578,0x17bc,0x3a) if rd16(r,sl)])
L=L4(); ims=[]
for g in [(1112,1656),(1176,1512),(1208,1288),(1304,920),(1352,808),(1288,632),(1080,504),(840,216),(488,88),(88,56)]:
    goto(g,log=L,shots=(90,ims),stopdist=64,maxf=2500,label=str(g))
    for f in range(120):
        r=R(); w16(0x14d4,256); cx,cy=rd16(r,0x1bc),rd16(r,0x1be); x,y=ppos(r); wv(0x14ca+0x18,0); wv(0x14ca+0x1c,0); w16(0x14ec,x-cx); w16(0x14f0,y-cy)
        e.step((['START'] if f%30<4 else []) if r[0x3ce]!=64 else []); L.tick(R())
        if f%60==30: ims.append(e.img().convert('RGB'))
    open('st_s4_at_%d_%d.bin'%g,'wb').write(e.save())
sheet(ims,'/tmp/s4b.png',cols=8,scale=0.5)
