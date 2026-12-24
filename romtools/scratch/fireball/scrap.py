import sys;sys.path[:0]=['/home/user/thirdlaw/romtools']
from emu import Emu
from collections import Counter
e=Emu('v');e.load(open('/home/user/thirdlaw/assets/original/romdata/states/st_boss_real.bin','rb').read());A=e.data.memory
born=Counter();last={}
for _ in range(200): A.assign(0x7E14D4,'<u2',232);e.step([])
for f in range(330):
    A.assign(0x7E14D4,'<u2',232)
    if f in(5,150): A.assign(0x7E15EC+10,'<u2',0xffff)
    e.step([]);r=e.ram();k=max(x for x in r if x<=0x7E1578);R=r[k];o=0x7E0000-k;W=lambda a:R[a+o]|R[a+o+1]<<8
    if f in (100,205,214,230,260,300,329):
        c=Counter('%02X:%04X'%(W(s+2)&255,W(s)) for s in range(0x88E,0x17BD,0x3A) if W(s)>=0x8000)
        print(f,dict(c.most_common(9)))
print('cam',W(0x19CC),W(0x19CE),[ (W(s+0x22),W(s+0x26),hex(W(s+6)),hex(W(s+0x1a)),hex(W(s+0x1e))) for s in range(0x88E,0x17BD,0x3A) if W(s)==0x9AF3][:12])
sg=lambda v:v-65536 if v>32767 else v
print([(hex(s),hex(W(s)),sg(W(s+0x22)),sg(W(s+0x26)),hex(W(s+6))) for s in range(0x88E,0x17BD,0x3A) if W(s)>=0x8000 and -20<sg(W(s+0x22))<276])
e.img().convert('RGB').resize((768,672),0).save('/tmp/w/sbz.png')
