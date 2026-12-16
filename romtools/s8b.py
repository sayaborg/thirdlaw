from u4 import *
exec(open('s8a.py').read().split("ims=[]; e.load")[0].split("from u4 import *")[1])
ims=[]; e.load(open('st_sc07_after.bin','rb').read())
setkill((0xBAC4,))
for i in range(6):
    survey(200,'部品を順に −1（%d 回目）'%i,ims,'kill'); r=R(); print('   いる敵',[desc(r,s)+' +08=%04X'%rd16(r,s+8) for s in slots(r)])
    if R()[0x19d0]!=8: break
    n=setkill((0xBB5F,)); 
    if n==0: setkill(set(rd16(r,s) for s in slots(r) if s16(rd16(r,s+0xa))>=1000))
survey(1500,'そのあと',ims,'kill'); sheet(ims,'/tmp/s8b.png',cols=8,scale=0.5)
