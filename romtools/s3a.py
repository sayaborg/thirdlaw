from inject import *
import glob
def s16(v): return v-65536 if v>=32768 else v
for sc in ('02','03','04'):
    for nm in sorted(glob.glob('st_sc%s_*.bin'%sc), key=lambda s:int(s.split('_')[2][:-4])):
        e.load(open(nm,'rb').read()); r=R()
        print(nm,'scene',rd16(r,0x19d0)&0xff,'handler %04X'%rd16(r,0x14ca),'grav %04X'%rd16(r,0x1958),'cam',rd16(r,0x1bc),rd16(r,0x1be),'scr',s16(rd16(r,0x14ec)),s16(rd16(r,0x14f0)),'hp',rd16(r,0x14d4),'lim',rd16(r,0x1a4c),rd16(r,0x1a4e),'virt',rd16(r,0x19cc),'lock',rd16(r,0x19c8),'W',rd16(r,0x1a50))
