from s3obs3 import *
e.load(open('st_s3_w1.bin','rb').read())
for f in range(230): w16(0x14d4,256); e.step(['RIGHT'])
r=R(); print('入った',ppos(r),'cam',rd16(r,0x1bc),'grav %04X'%rd16(r,0x1958),'処理 %04X'%rd16(r,0x14ca))
X,Y=1600,150; last=None; ims=[]
for f in range(1800):
    r=R(); cx,cy=rd16(r,0x1bc),rd16(r,0x1be)
    w16(0x14ec,X-cx); w16(0x14f0,Y-cy); wv(0x14ca+0x18,0); wv(0x14ca+0x1c,0); w16(0x14d4,256)
    e.step([]); r=R(); cx,cy=rd16(r,0x1bc),rd16(r,0x1be)
    c=0x1578; st=('%04X'%rd16(r,c),'%04X'%rd16(r,c+0x30),'%04X'%rd16(r,c+0x34))
    em=[(cx+s16(rd16(r,s+0x22)),cy+s16(rd16(r,s+0x26)),s16(rd16(r,s+0xa)),'%04X'%rd16(r,s)) for s in (0x15b2,0x15ec)]
    if st!=last or f%30==0:
        print('f%4d 進行役 %s 角度 %04X 角速度 %d 加速 %d +36=%d +38=%d +12=%d | 発射機 %s | grav %04X cam %d,%d hp %d'%(f,st,rd16(r,c+0x2a),s16(rd16(r,c+0x2c)),s16(rd16(r,c+0x2e)),rd16(r,c+0x36),rd16(r,c+0x38),s16(rd16(r,c+0x12)),em,rd16(r,0x1958),cx,cy,rd16(r,0x14d4))); last=st
    if f%100==0: ims.append(e.img().convert('RGB'))
sheet(ims,'/tmp/s3s.png',cols=6,scale=1)
open('st_s3_room.bin','wb').write(e.save())
