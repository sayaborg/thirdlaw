from inject import *
e.load(open('st_s2_gate.bin','rb').read()); last=None; ims=[]
for f in range(1500):
    r=R(); w16(0x14d4,256)
    e.step(['B'] if (r[0x3ce]==1 and f%8<4) else []); r=R()
    key=(rd16(r,0x1bc),rd16(r,0x1be),hex(rd16(r,0x14ca)),hex(rd16(r,0x1958)),rd16(r,0x1a4c),rd16(r,0x1a4e),rd16(r,0x19c8))
    if key!=last and (last is None or key[2:]!=last[2:] or f%40==0): print(f,key,'scr',rd16(r,0x14ec),rd16(r,0x14f0))
    last=key
    if f%100==0: ims.append(e.img().convert('RGB'))
S=Image.new('RGB',(256*5,224*3))
for i,sc in enumerate(ims[:15]): S.paste(sc,((i%5)*256,(i//5)*224))
S.save('/tmp/s2e.png'); open('st_s2_inside.bin','wb').write(e.save())
