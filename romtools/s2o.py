from inject import *
def s16(v): return v-65536 if v>=32768 else v
e.load(open('st_s2_inside.bin','rb').read()); ims=[]
seq=[(['RIGHT'],8),([],150),(['DOWN'],6),([],120),(['LEFT'],10),([],140),(['UP','RIGHT'],8),([],200)]
f=0
for keys,n in seq:
    for i in range(n):
        r=R(); w16(0x14d4,256); e.step(keys+(['B'] if (r[0x3ce]==1 and f%8<4) else [])); r=R(); f+=1
        if f%30==0: print(f,keys,'cam',rd16(r,0x1bc),rd16(r,0x1be),'scr',s16(rd16(r,0x14ec)),s16(rd16(r,0x14f0)),'face',hex(rd16(r,0x14ca+0x28)),hex(rd16(r,0x14ca+0x0e)),hex(rd16(r,0x14ca)))
        if f%90==0: ims.append(e.img().convert('RGB'))
S=Image.new('RGB',(256*4,224*2))
for i,sc in enumerate(ims[:8]): S.paste(sc,((i%4)*256,(i//4)*224))
S.save('/tmp/s2o.png')
