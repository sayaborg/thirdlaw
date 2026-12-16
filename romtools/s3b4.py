from s3obs3 import *
e.load(open('st_s3_end.bin','rb').read()); r=R()
print('$19CA',rd16(r,0x19ca),'自機',ppos(r),'cam',rd16(r,0x1bc))
print('終わりの物体',[('%04X'%a) for a in range(0x400,0x1c00,2) if rd16(r,a)==0xA3E7 and rd16(r,a+2)==0x8483])
ims=[]
for f in range(900):
    r=R(); cx,cy=rd16(r,0x1bc),rd16(r,0x1be)
    if r[0x3ce]!=64: e.step(['START'] if f%30<4 else [])
    else:
        x,y=ppos(r)
        if f<60: w16(0x14ec,min(x+2,2044)-cx); wv(0x14ca+0x18,0)
        w16(0x14d4,256); e.step([])
    r=R()
    if f%60==0: print(f,'場面',r[0x19d0],'自機',ppos(r),'処理 %04X'%rd16(r,0x14ca),'grav %04X'%rd16(r,0x1958),'$3ce',r[0x3ce],'$1FE',rd16(r,0x1fe)); ims.append(e.img().convert('RGB'))
sheet(ims,'/tmp/s3b4.png',cols=5,scale=1); open('st_s3_next.bin','wb').write(e.save())
