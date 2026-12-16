from inject import *
e.load(open('st_s2_inside.bin','rb').read()); last=None
def s16(v): return v-65536 if v>=32768 else v
for f in range(2400):
    w16(0x14d4,256); e.step([]); r=R()
    k=(rd16(r,0x1bc),rd16(r,0x1be))
    if f%120==0: print(f,'cam',k,'scr',s16(rd16(r,0x14ec)),s16(rd16(r,0x14f0)),'virt',rd16(r,0x19cc),'lock',rd16(r,0x19c8),hex(rd16(r,0x14ca)),'limits',rd16(r,0x1a4c),rd16(r,0x1a4e),'198a',rd16(r,0x198a))
    if rd16(r,0x14ca)==0: print('dead',f); break
e.shot('/tmp/s2m.png')
