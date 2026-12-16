import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'; OT=0x06018824
e=Sat(); e.run(2); e.load(open(SAVE+sys.argv[1],'rb').read()); e.run(1)
L=lambda a: (e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v: v-65536 if v>=32768 else v
pos=lambda n: (s16(e.peek16(OT+120*n+0x20))/16-1024, s16(e.peek16(OT+120*n+0x22))/16-1024)
fl=[n for n in range(81,113) if L(OT+120*n+4)==0x060A0708]; print('fliers',fl,[pos(n) for n in fl], ['%08X'%L(OT+120*n-36+28) for n in fl])
F=fl[0]; force=len(sys.argv)>2
prev={n:L(OT+120*n+4) for n in range(113,300)}; tr={}
for f in range(1500):
    e.poke8(0x060189A8,700>>8); e.poke8(0x060189A9,700&255)
    if force:
        v=int((0+1024)*16)
        e.poke8(OT+120*F+0x20,(v>>8)&255); e.poke8(OT+120*F+0x21,v&255)
    e.step([])
    for n in range(113,300):
        w=L(OT+120*n+4)
        if w and w!=prev[n] and (w&0xFFFF0000)==0x060A0000:
            print(f,'new',n,'%08X %08X'%(w,L(OT+120*n)),'rel to flier',[round(a-b) for a,b in zip(pos(n),pos(F))]); tr[n]=f
        prev[n]=w
    for n,f0 in list(tr.items()):
        if f-f0 in (1,5,10,20,30,40,60,80): print('   ',n,f-f0,'v',s16(e.peek16(OT+120*n+0x10)),s16(e.peek16(OT+120*n+0x12)),'%08X'%L(OT+120*n+4))
