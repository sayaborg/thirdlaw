from s3obs3 import *
e.load(open('st_s3_next.bin','rb').read())
f=0
while R()[0x19d0]==4 and f<8000: w16(0x14d4,256); e.step([]); f+=1
print('場面 5 に入った f',f); open('st_s5_start.bin','wb').write(e.save())
L=Log(); ims=[]; lc=None; stall=0; lastsc=5; seen={}
for f in range(12000):
    r=R(); w16(0x14d4,256); e.step([]); r=R(); c=rd16(r,0x19c2); L.tick(r,quiet=True)
    if c==lc:
        stall+=1
        if stall==120: ims.append(e.img().convert('RGB'))
    else:
        if stall>=30: print('f',f,'時計',c,'（会話などで',stall,'フレーム止まった）')
        stall=0
    lc=c
    for sl in range(0x1578,0x17bc,0x3a):
        h=rd16(r,sl)
        if h and h not in seen: seen[h]=1; print('  f',f,'時計',c,'新しい処理 %04X hp %d 画面(%d,%d)'%(h,s16(rd16(r,sl+0xa)),s16(rd16(r,sl+0x22)),s16(rd16(r,sl+0x26))))
    if r[0x19d0]!=lastsc: print('f',f,'場面',lastsc,'→',r[0x19d0],'時計',c); lastsc=r[0x19d0]; break
    if f%600==0: print(' f',f,'時計',c,'処理 %04X'%rd16(r,0x14ca),'自機 画面',s16(rd16(r,0x14ec)),s16(rd16(r,0x14f0)),'v(%.2f,%.2f)'%(s32(r,0x14ca+0x18,0x14ca+0x1a),s32(r,0x14ca+0x1c,0x14ca+0x1e)),'cam',rd16(r,0x1bc),rd16(r,0x1be),'grav %04X'%rd16(r,0x1958),'敵',[('%04X'%rd16(r,sl),s16(rd16(r,sl+0xa))) for sl in range(0x1578,0x17bc,0x3a) if rd16(r,sl)]); ims.append(e.img().convert('RGB'))
sheet(ims,'/tmp/s5a.png',cols=8,scale=0.5); open('st_s5_end.bin','wb').write(e.save())
