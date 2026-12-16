from s3obs3 import *
e.load(open('st_s3_k0E.bin','rb').read())
def allslots(r):
    out=[]; cx,cy=rd16(r,0x1bc),rd16(r,0x1be)
    for sl in range(0x0800,0x1c00,0x3a):
        pass
    for base,n in ((0x1578,10),):
        for i in range(n):
            sl=base+i*0x3a; h=rd16(r,sl)
            if h: out.append(('%04X'%h,cx+s16(rd16(r,sl+0x22)),cy+s16(rd16(r,sl+0x26)),s16(rd16(r,sl+0xa))))
    return out
ims=[]
goto((1700,925),shots=(40,ims)); r=R(); print(allslots(r),'cam',rd16(r,0x1bc),rd16(r,0x1be))
ims2=obs(n=500,img=62,label='48',every=0,shotlimit=4,only={0xC0D0,0xC0DC,0xC0EB,0xC104})
r=R(); print(allslots(r),'cam',rd16(r,0x1bc),rd16(r,0x1be),'$7A',rd16(r,0x7a),'$7C',rd16(r,0x7c))
sheet(ims[-2:]+ims2,'/tmp/s3y.png',cols=5,scale=1)
