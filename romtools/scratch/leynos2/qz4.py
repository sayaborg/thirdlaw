import sys,collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'; OT=0x06018824
e=Sat(); e.run(2); e.load(open(SAVE+sys.argv[1],'rb').read()); e.run(1)
for a in (0x060A19D6,0x060A1A84,0x060A1B30): e.poke8(a,0x80); e.poke8(a+1,0)
L=lambda a: (e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v: v-65536 if v>=32768 else v
want={int(x,16) for x in sys.argv[3].split(',')}
seen={}; out=collections.defaultdict(list)
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8,700>>8); e.poke8(0x060189A9,700&255)
    e.step([])
    for n in range(113,300):
        b=L(OT+120*n); w=L(OT+120*n+4)
        if b in want and w in (0x06035374,0x06035380) and seen.get(n)!=b:
            vx,vy=s16(e.peek16(OT+120*n+0x10)),s16(e.peek16(OT+120*n+0x12))
            out['%08X'%b].append((f,round((vx*vx+vy*vy)**.5/16,2)))
        seen[n]=b if (b in want and w in (0x06035374,0x06035380)) else None
for k,v in out.items(): print(k,len(v),v[:24])
