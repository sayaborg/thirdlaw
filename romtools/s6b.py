from u4 import *
e.load(open('st_s6_late.bin','rb').read()); ims=[]
r=R(); print([desc(r,s)+' +08=%04X'%rd16(r,s+8) for s in slots(r)])
watch(300,god=False,every=100,label='場面 6：残った敵（何もしない 5 秒、傷を受ける）',shotmax=12)
r=R()
for sl in slots(r):
    if 0<s16(rd16(r,sl+0xa))<=1600: w16(sl+0xa,0xffff); print('  −1 に',desc(r,sl))
seen={}; lc=None; stall=0; lastsc=R()[0x19d0]
for f in range(6000):
    r=R(); w16(0x14d4,256); k=[]
    if stall>300 and stall%8<4: k=['B']
    e.step(k); r=R(); c=rd16(r,0x19c2)
    if c==lc:
        stall+=1
        if stall in (100,) or (stall>300 and stall%120==0 and len(ims)<70): ims.append(e.img().convert('RGB'))
    else:
        if stall>=60: print(' f',f,'時計',c,'（',stall,'フレーム止まった）')
        stall=0
    lc=c
    for sl in slots(r):
        h=rd16(r,sl)
        if h not in seen: seen[h]=1; print('  f',f,'時計',c,'新しい敵',desc(r,sl))
    if r[0x19d0]!=lastsc:
        print('f',f,'場面',lastsc,'→',r[0x19d0],'時計',c); lastsc=r[0x19d0]; open('st_sc%02d_start.bin'%lastsc,'wb').write(e.save()); ims.append(e.img().convert('RGB'))
    if f%500==0: print(' f',f,'場面',r[0x19d0],'時計',c,'自機',P(r),'処理 %04X'%rd16(r,0x14ca),'cam',rd16(r,0x1bc),s16(rd16(r,0x1be)),'grav %04X'%rd16(r,0x1958),'敵',len(slots(r)),'$19DC',rd16(r,0x19dc)); ims.append(e.img().convert('RGB'))
sheet(ims,'/tmp/s6b.png',cols=10,scale=0.5); open('st_s7_x.bin','wb').write(e.save())
