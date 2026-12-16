from sv import *
ims=[]; e.load(open('st_sc09_late.bin','rb').read())
watch(600,god=False,every=200,label='場面 9：敵（耐久力 2000）の弾と傷 10 秒',shotmax=16)
for i in range(8):
    r=R(); hs=set(rd16(r,s) for s in slots(r) if s16(rd16(r,s+0xa))>=500); print('  −1 に：',['%04X'%h for h in hs],setkill(hs))
    f=survey(1500,'倒したあと（%d 回目）'%i,ims,'b',every=750)
    if R()[0x19d0]!=9: break
sheet(ims,'/tmp/s9b.png',cols=10,scale=0.5)
