from s3obs3 import *
e.load(open('st_s3_next.bin','rb').read()); r=R()
print('場面',r[0x19d0],'自機',ppos(r),'cam',rd16(r,0x1bc),rd16(r,0x1be),'処理 %04X'%rd16(r,0x14ca),'grav %04X'%rd16(r,0x1958),'$3ce',r[0x3ce])
L=Log(); ims=[]
for f in range(2400):
    r=R()
    if r[0x3ce]!=64: e.step(['START'] if f%30<4 else [])
    else: w16(0x14d4,256); e.step([])
    r=R(); L.tick(r)
    if f%120==0:
        print(f,'場面',r[0x19d0],'自機',ppos(r),'cam',rd16(r,0x1bc),rd16(r,0x1be),'処理 %04X'%rd16(r,0x14ca),'v(%.2f,%.2f)'%(s32(r,0x14ca+0x18,0x14ca+0x1a),s32(r,0x14ca+0x1c,0x14ca+0x1e)),'grav %04X'%rd16(r,0x1958),'$3ce',r[0x3ce],'19C4-CE',[rd16(r,a) for a in range(0x19c4,0x19d0,2)]); ims.append(e.img().convert('RGB'))
sheet(ims,'/tmp/s4a.png',cols=5,scale=1); open('st_s4_idle.bin','wb').write(e.save())
