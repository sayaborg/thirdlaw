from inject import *
import json,sys
def s16(v): return v-65536 if v>=32768 else v
e.load(open('st_s2_inside.bin','rb').read())
seen={}; spawn=[]; ims=[]; lastk=None
for f in range(2000):
    r=R(); cx=rd16(r,0x1bc)
    w16(0x14ec,83 if cx<5600 else 80); w16(0x14f0,int(sys.argv[1])); w16(0x14d4,256)
    for o in (0x18,0x1a,0x1c,0x1e): w16(0x14ca+o,0)
    e.step(['B'] if (r[0x3ce]==1 and f%8<4) else []); r=R()
    for s in range(0x1578,0x1578+0x3a*24,0x3a):
        h=rd16(r,s)
        if h and not seen.get(s):
            spawn.append((f,rd16(r,0x19cc),rd16(r,0x1bc),rd16(r,0x1be),'%04X'%h,s16(rd16(r,s+0x22)),s16(rd16(r,s+0x26)),rd16(r,s+0xa)))
        seen[s]=h
    k=(hex(rd16(r,0x14ca)),hex(rd16(r,0x1958)),rd16(r,0x19c8),rd16(r,0x1a4c),rd16(r,0x1a4e),rd16(r,0x19d0)&0xff)
    if k!=lastk: print(f,'cam',rd16(r,0x1bc),rd16(r,0x1be),k); lastk=k
    if f%70==0: ims.append(e.img().convert('RGB')); 
    if f%600==0: print('  ',f,'cam',rd16(r,0x1bc),rd16(r,0x1be),flush=True)
json.dump(spawn,open('/tmp/s2n_spawn.json','w'))
for s in spawn: print(s)
S=Image.new('RGB',(256*7,224*4))
for i,sc in enumerate(ims[:28]): S.paste(sc,((i%7)*256,(i//7)*224))
S.save('/tmp/s2n.png'); open('st_s2_bossarea.bin','wb').write(e.save())
