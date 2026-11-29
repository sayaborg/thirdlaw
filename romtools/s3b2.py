from s3obs3 import *
e.load(open('st_s3_boss.bin','rb').read())
goto((1690,2850))
ims=obs(n=1200,img=75,label='ボス',every=0,shotlimit=14,only=None)
r=R(); print('cam',rd16(r,0x1bc),rd16(r,0x1be),'固定',rd16(r,0x19c8))
sheet(ims,'/tmp/s3b2.png',cols=4,scale=1); open('st_s3_boss2.bin','wb').write(e.save())
