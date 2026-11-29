from sv import *
e.load(open('st_sc11_play.bin','rb').read()); ims=[]
def st(f): r=R(); print(' f',f,'時計',rd16(r,0x19c2),'$020A',rd16(r,0x20a),'$0212',rd16(r,0x212),'$0216',rd16(r,0x216),'$0218',rd16(r,0x218),'$01FE',rd16(r,0x1fe),'場面',r[0x19d0],'敵',[('%04X'%rd16(r,s),s16(rd16(r,s+0xa))) for s in slots(r)][:5])
for f in range(600):
    w16(0x14d4,256); e.step([])
    if f%150==0: st(f)
print('$0212 を 0 に'); w16(0x212,0)
for f in range(900):
    w16(0x14d4,256); e.step([])
    if f%150==0: st(f)
r=R(); print('ボスを −1：',setkill(set(rd16(r,s) for s in slots(r) if s16(rd16(r,s+0xa))>=3000)))
for f in range(900):
    w16(0x14d4,256); e.step(['B'] if f%300>290 else [])
    if f%150==0: st(f)
    if f%100==0: ims.append(e.img().convert('RGB'))
if R()[0x19d0]==11:
    print('$0218 を 1 に'); w16(0x218,1)
    for f in range(900):
        w16(0x14d4,256); e.step([])
        if f%150==0: st(f)
        if f%100==0: ims.append(e.img().convert('RGB'))
survey(2500,'そのあと',ims,'s11win',every=500,stopsc=False)
sheet(ims,'/tmp/p3.png',cols=10,scale=0.5)
