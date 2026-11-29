from s3obs3 import *
e.load(open('st_s3_w1.bin','rb').read())
ims=obs(n=420,img=35,label='4E 手前（位置を固定しない）',every=0,shotlimit=12,holdpos=False)
r=R(); print(ppos(r),'cam',rd16(r,0x1bc),rd16(r,0x1be),'処理 %04X'%rd16(r,0x14ca),'hp',rd16(r,0x14d4),'$3ce',r[0x3ce])
sheet(ims,'/tmp/s3_4E.png',cols=4,scale=1)
