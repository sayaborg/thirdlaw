import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'; OT=0x06018824
e=Sat(); e.run(2); e.load(open(SAVE+'l2_run_m2_1500.st','rb').read()); e.run(1)
L=lambda a: (e.peek16(a)<<16)|e.peek16(a+2)
def W16(a,v): e.poke8(a,(v>>8)&255); e.poke8(a+1,v&255)
def W32(a,v):
    for i in range(4): e.poke8(a+i,(v>>(24-8*i))&255)
r1=0x0601ADF8
W32(r1+32,0); W32(r1+44+32,0); W16(r1+44+24,0x4000+int(sys.argv[1])*16); W16(r1+44+26,0x4000-40*16); W16(r1+16,1); W32(r1+40,0x060A4190)
e.step([])
print([ (n,'%08X'%L(OT+120*n),'%08X'%L(OT+120*n+4)) for n in range(81,113) if 0x060A4190<=L(OT+120*n+4)<0x060A4700])
open(SAVE+'l2_m2_gate.st','wb').write(e.save())
