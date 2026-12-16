from s3obs3 import *
e.load(open('st_s3_preboss.bin','rb').read())
last=None; ims=[]; t=0
for f in range(2600):
    r=R()
    if r[0x3ce]!=64: e.step(['START'] if f%30<4 else []); t+=1
    else: w16(0x14d4,256); e.step(['RIGHT'] if f<1200 else [])
    r=R()
    st=(r[0x19d0],'%04X'%rd16(r,0x14ca),rd16(r,0x19f6),rd16(r,0x1958),tuple(x[1] for x in enemies(r)))
    if st!=last: print(f,ppos(r),'cam',rd16(r,0x1bc),rd16(r,0x1be),st,'固定',rd16(r,0x19c8),'hp',[x[4] for x in enemies(r)]); last=st
    if f%130==0: ims.append(e.img().convert('RGB'))
    if r[0x19d0]!=3: break
sheet(ims,'/tmp/s3b1.png',cols=5,scale=1); open('st_s3_boss.bin','wb').write(e.save())
