import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'; OT=0x06018824
e=Sat(); e.run(2); e.load(open(SAVE+sys.argv[1],'rb').read()); e.run(1)
L=lambda a: (e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v: v-65536 if v>=32768 else v
pos=lambda n: (s16(e.peek16(OT+120*n+0x20))/16-1024, s16(e.peek16(OT+120*n+0x22))/16-1024)
prev=None
for f in range(int(sys.argv[2])):
    e.step([])
    st=(e.peek8(0x06018A58), e.peek8(0x0602F9D0), '%08X'%L(OT+120*112+4), [ '%08X'%L(OT+120*n+4) for n in (109,110,111)], e.peekL8(0x2FFC4C) if False else 0)
    if st!=prev or f%100==0:
        print(f, st, pos(112), s16(e.peek16(OT+120*112+0x12)), [pos(n) for n in (109,110,111)], 'hp', [e.peek16(OT+120*n+28) for n in (109,110,111,112)])
        prev=st
