import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_run_m1_3000.st','rb').read()); e.run(1)
def L(a): return (e.peek16(a)<<16)|e.peek16(a+2)
def W32(a,v):
    for i in range(4): e.poke8(a+i,(v>>(24-8*i))&255)
def W16(a,v): e.poke8(a,(v>>8)&255); e.poke8(a+1,v&255)
tbl=[L(0x060A0000+i*4) for i in range(24)]; print(['%08X'%x for x in tbl])
r1=0x0601ADF8; W32(r1+32,0); W32(r1+44+32,0); W16(r1+44+24,0x4000+120*16); W16(r1+44+26,0x4000); W16(r1+16,1); W32(r1+40,0x060A4924)
a=0x06018824+81*120
for t in range(120):
    e.step([])
    if t%10==0: print(t,'%08X %08X'%(L(a),L(a+4)),e.peek16(a+0x1C),(e.peek16(a+0x20)-0x4000)//16,(e.peek16(a+0x22)-0x4000)//16)
