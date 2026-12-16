from s3obs3 import *
e.load(open('st_s3_in.bin','rb').read())
for f in range(400):
    w16(0x14d4,256); e.step(['RIGHT']); r=R()
    if f%25==0:
        print(f,ppos(r),'v %.2f'%s32(r,0x14ca+0x18,0x14ca+0x1a),[(x[1],x[2],x[3],x[4],rd16(r,int(x[0],16)+0x12)) for x in enemies(r) if x[1]=='BF52'])
e.img().save('/tmp/s3q.png')
print('撃つ')
for f in range(200):
    w16(0x14d4,256); e.step(['RIGHT','Y'] if f%2 else ['RIGHT']); r=R()
    if f%25==0: print(f,ppos(r),[(x[1],x[2],x[3],x[4]) for x in enemies(r) if x[1]=='BF52'])
