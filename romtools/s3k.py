from s3fly import *
e.load(open('st_sc02_7.bin','rb').read())
last=None; ims=[]
for f in range(2500):
    e.step(["START"] if (f%40<4 and R()[0x3ce]!=64) else []); r=R(); h=rd16(r,0x14ca)
    st=(h,r[0x3ce])
    if st!=last or f%120==0:
        print(f,'処理 %04X'%h,'$3CE',r[0x3ce],'cam',rd16(r,0x1bc),rd16(r,0x1be),'画面',s16(rd16(r,0x14ec)),s16(rd16(r,0x14f0)),'v(%.3f,%.3f)'%(s32(r,0x14ca+0x18,0x14ca+0x1a),s32(r,0x14ca+0x1c,0x14ca+0x1e)),'hp',rd16(r,0x14d4)); last=st
    if f%45==0: ims.append(e.img().convert('RGB'))
    if h==0x88e5 and f>100:
        if not globals().get("t0"): t0=f
        if f>t0+120: break
sheet(ims,'/tmp/s3k.png',cols=7)
