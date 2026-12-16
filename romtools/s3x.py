from s3obs3 import *
e.load(open('st_s3_k42.bin','rb').read())
goto((400,1262))
r=R(); print('cam',rd16(r,0x1bc),rd16(r,0x1be),'上限',rd16(r,0x19c4),'下限',rd16(r,0x19c6))
ims=obs(n=700,img=50,label='通路',only={0xC84B,0xC879,0xC898},every=0,shotlimit=0)
sheet(ims,'/tmp/s3x.png',cols=5,scale=1)
open('st_s3_corr.bin','wb').write(e.save())
