import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'; OT=0x06018824
e=Sat(); e.run(2); e.load(open(SAVE+sys.argv[1],'rb').read()); e.run(1)
L=lambda a: (e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v: v-65536 if v>=32768 else v
ns=[int(x) for x in sys.argv[3:]]; pb={}
import collections; vx=collections.defaultdict(collections.Counter); vy=collections.defaultdict(collections.Counter); seq=collections.defaultdict(list)
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8,700>>8); e.poke8(0x060189A9,700&255); e.step([])
    for n in ns:
        b=OT+120*n; br=L(b)
        if pb.get(n)!=br: seq[n].append((f,'%04X'%(br&0xFFFF))); pb[n]=br
        vx[n][s16(e.peek16(b+0x10))]+=1; vy[n][s16(e.peek16(b+0x12))]+=1
for n in ns: print(n, seq[n][:40]); print('  vx',vx[n].most_common(8)); print('  vy min/max', min(vy[n]), max(vy[n]), vy[n].most_common(5))
