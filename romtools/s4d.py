from s3obs3 import *
e.load(open('st_s3_next.bin','rb').read())
ims=[]; last=64; lastsc=4; dl=0
for f in range(16000):
    r=R()
    if r[0x3ce]!=64: e.step(['START'] if f%30<4 else [])
    else: w16(0x14d4,256); e.step([])
    r=R()
    if r[0x3ce]!=last:
        print('f',f,'$3ce',last,'→',r[0x3ce],'時計 $19C2',rd16(r,0x19c2),'場面',r[0x19d0]); last=r[0x3ce]; dl=f
    if r[0x3ce]!=64 and (f-dl)%45==40 and len(ims)<60: ims.append(e.img().convert('RGB'))
    if r[0x19d0]!=lastsc: print('f',f,'場面',lastsc,'→',r[0x19d0],'時計',rd16(r,0x19c2)); lastsc=r[0x19d0]
    if f%1500==0: print(' f',f,'時計',rd16(r,0x19c2),'処理 %04X'%rd16(r,0x14ca),'hp',rd16(r,0x14d4),'$1FE',rd16(r,0x1fe)); ims.append(e.img().convert('RGB'))
sheet(ims,'/tmp/s4d.png',cols=8,scale=1); open('st_s4_late.bin','wb').write(e.save())
