import sys,collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'; OT=0x06018824
e=Sat(); e.run(2); e.load(open(SAVE+sys.argv[1],'rb').read()); e.run(1)
L=lambda a: (e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v: v-65536 if v>=32768 else v
pos=lambda n: (s16(e.peek16(OT+120*n+0x20))/16-1024, s16(e.peek16(OT+120*n+0x22))/16-1024)
T=18; seen={}; shots=[]; pg=None
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8,700>>8); e.poke8(0x060189A9,700&255)
    for n in (13,14,15,16,17,18):
        if e.peek16(OT+120*n+28): e.poke8(OT+120*n+28,0x02); e.poke8(OT+120*n+29,0x58)   # 600 に保つ（壊れないように）
    tx,ty=pos(T); k=[]
    if tx>-120: k=['RIGHT']
    elif tx<-220: k=['LEFT']
    e.step(k)
    g=L(OT+120*T-36+28)
    if g!=pg: print(f,'gun %08X'%g,'truck rel',round(tx),round(ty)); pg=g
    for n in range(113,300):
        b=L(OT+120*n)
        if b==0x060392CC and seen.get(n)!=b:
            x,y=pos(n); shots.append((f,n,round(x-tx),round(y-ty),s16(e.peek16(OT+120*n+0x10)),s16(e.peek16(OT+120*n+0x12))))
        seen[n]=b
print(len(shots)); [print(s) for s in shots[:40]]
open(SAVE+'l2_m4_escort.st','wb').write(e.save())
