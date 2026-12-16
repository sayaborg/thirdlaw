from s3obs import *
e.load(open('st_sc02_15.bin','rb').read())
fly([(700,200),(340,250),(340,472),(470,468)])
st=e.save(); open('st_s3_rail.bin','wb').write(st)
K=(0xBC72,0xBCFF,0xBC7D,0xBCAA,0xBCB3,0xBD32,0xBD35,0xBD42)
ims=observe(st,lambda h:h in K,n=420,label='3A 自機は右上',every=0,img=30)
sheet(ims,'/tmp/s3i.png',cols=7,scale=1)
