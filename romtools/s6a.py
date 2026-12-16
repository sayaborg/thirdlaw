from u4 import *
e.load(open('st_s5_end.bin','rb').read()); ims=[]
for f in range(240): w16(0x14d4,256); e.step(['DOWN'])
seen={}; lc=None; stall=0; lastsc=R()[0x19d0]; print('場面',lastsc)
for f in range(14000):
    r=R(); w16(0x14d4,256); k=[]
    if stall>300 and stall%8<4: k=['B']
    e.step(k); r=R(); c=rd16(r,0x19c2)
    if c==lc:
        stall+=1
        if stall==100: ims.append(e.img().convert('RGB'))
    else:
        if stall>=60: print(' f',f,'時計',c,'（',stall,'フレーム止まった）')
        stall=0
    lc=c
    for sl in slots(r):
        h=rd16(r,sl)
        if h not in seen: seen[h]=1; print('  f',f,'時計',c,'新しい敵',desc(r,sl))
    if r[0x19d0]!=lastsc:
        print('f',f,'場面',lastsc,'→',r[0x19d0],'時計',c); lastsc=r[0x19d0]; open('st_sc%02d_start.bin'%lastsc,'wb').write(e.save()); ims.append(e.img().convert('RGB'))
    if f%500==0: print(' f',f,'場面',r[0x19d0],'時計',c,'自機',P(r),'処理 %04X'%rd16(r,0x14ca),'cam',rd16(r,0x1bc),s16(rd16(r,0x1be)),'grav %04X'%rd16(r,0x1958),'敵',len(slots(r))); ims.append(e.img().convert('RGB'))
sheet(ims,'/tmp/s6a.png',cols=8,scale=0.5); open('st_s6_late.bin','wb').write(e.save())
