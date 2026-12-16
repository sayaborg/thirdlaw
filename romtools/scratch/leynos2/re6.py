import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'; OT=0x06018824
e=Sat(); e.run(2); e.load(open(SAVE+'l2_m6_lastroom.st','rb').read()); e.run(1)
L=lambda a: (e.peek16(a)<<16)|e.peek16(a+2)
def W(a,v):
    for i in range(4): e.poke8(a+i,(v>>(24-8*i))&255)
s16=lambda v: v-65536 if v>=32768 else v
pos=lambda n: (s16(e.peek16(OT+120*n+0x20))/16-1024, s16(e.peek16(OT+120*n+0x22))/16-1024)
for n,a in ((109,0x060A8448),(110,0x060A85C4),(111,0x060A869A),(112,0x060A8764)): W(OT+120*n+4,a)
e.step([])
e.poke8(0x06018A58,9)
prev=None
for f in range(900):
    e.step([])
    st=tuple('%04X'%(L(OT+120*n+4)&0xFFFF) for n in (109,110,111,112))+(e.peek8(0x06018A58),e.peek8(0x0602F9D0))
    if st!=prev or f%60==0:
        print(f, st, [pos(n) for n in (109,110,111,112)], [ (s16(e.peek16(OT+120*n+0x10)),s16(e.peek16(OT+120*n+0x12))) for n in (109,110,111,112)])
        prev=st
