from inject import *
def s16(v): return v-65536 if v>=32768 else v
e.load(open('st_s2_bossarea.bin','rb').read()); ims=[]; last=None; B=0x1748
for f in range(1900):
    r=R(); w16(0x14d4,256)
    if f==400: w16(B+0xa,0xffff)
    e.step(['B'] if (r[0x3ce]==1 and f%8<4) else []); r=R()
    k=('%04X'%rd16(r,B),'%04X'%rd16(r,0x14ca),rd16(r,0x19d0)&0xff,rd16(r,0x7a))
    if k!=last: print(f,k,'cam',rd16(r,0x1bc),rd16(r,0x1be),'boss',s16(rd16(r,B+0x22)),s16(rd16(r,B+0x26)),'nobj',sum(1 for s in range(0x1578,0x1748,0x3a) if rd16(r,s))); last=k
    if f>=400 and f%75==0: ims.append(e.img().convert('RGB'))
S=Image.new('RGB',(256*5,224*4))
for i,sc in enumerate(ims[:20]): S.paste(sc,((i%5)*256,(i//5)*224))
S=S.resize((S.width*3//4,S.height*3//4)); S.save('/tmp/s2r.png')
