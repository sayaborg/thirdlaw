from s3obs3 import *
e.load(open('st_s3_room_clear.bin','rb').read())
for f in range(300):
    w16(0x14d4,256); e.step([]); r=R()
    if f%60==0: print(f,'lock',rd16(r,0x19c8),'cam',rd16(r,0x1bc),rd16(r,0x1be),ppos(r),[(x[1],x[2],x[3]) for x in enemies(r)],'$3ce',r[0x3ce])
open('st_s3_room_clear2.bin','wb').write(e.save()); e.img().save('/tmp/s3u.png')
