from sv import *
ims=[]; e.load(open('st_sc11_play.bin','rb').read())
r=R(); x,y=P(r); killed=0
for f in range(1500):
    r=R()
    for sl in slots(r):
        if rd16(r,sl) in (0xF71B,0xF5F5) and s16(rd16(r,sl+0xa))>0 and abs(s16(rd16(r,sl+0x22))-128)<150: w16(sl+0xa,0xffff); killed+=1
    if x<1450: x+=1.5
    place(int(x),int(y),1)
    if f%300==0: r=R(); print(' f',f,'自機',P(r),'時計',rd16(r,0x19c2),'壊した数',killed,[('%04X'%rd16(r,s),s16(rd16(r,s+0xa))) for s in slots(r)]); ims.append(e.img().convert('RGB'))
    if R()[0x19d0]!=11: print('場面が変わった f',f); break
r=R(); print('ボスを −1：',setkill(set(rd16(r,s) for s in slots(r) if s16(rd16(r,s+0xa))>=4000)))
survey(2500,'そのあと',ims,'s11ok',every=500,stopsc=True)
survey(3000,'次の場面',ims,'s12x',every=500,stopsc=False); open('st_next_after11.bin','wb').write(e.save())
sheet(ims,'/tmp/s11b.png',cols=10,scale=0.5)
