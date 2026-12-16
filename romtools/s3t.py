from s3obs3 import *
e.load(open('st_s3_room.bin','rb').read())
w16(0x15b2+0xa,0xffff); w16(0x15ec+0xa,0xffff)
for f in range(400):
    r=R()
    if r[0x3ce]!=64: e.step(['START'] if f%30<4 else []); continue
    w16(0x14d4,256); e.step([]); r=R()
    if f%50==0 or rd16(r,0x1958): 
        print(f,'grav %04X'%rd16(r,0x1958),'lock',rd16(r,0x19c8),'$19F6',rd16(r,0x19f6),[(x[1],x[2],x[3],x[4]) for x in enemies(r)],ppos(r))
        if rd16(r,0x1958): break
open('st_s3_room_clear.bin','wb').write(e.save()); e.img().save('/tmp/s3t.png')
