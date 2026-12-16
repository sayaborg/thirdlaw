import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'; OT=0x06018824
e=Sat(); e.run(2); e.load(open(SAVE+sys.argv[1],'rb').read()); e.run(1)
L=lambda a: (e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v: v-65536 if v>=32768 else v
pos=lambda n: (s16(e.peek16(OT+120*n+0x20))/16-1024, s16(e.peek16(OT+120*n+0x22))/16-1024)
keys=sys.argv[4].split(',')
for f in range(int(sys.argv[3])):
    e.poke8(0x060189A8,700>>8); e.poke8(0x060189A9,700&255)
    e.step(keys)
    if f%60==0: print(f, pos(112), '%08X %08X'%(L(OT+120*112),L(OT+120*112+4)), '%08X'%L(OT+120*109+4))
open(SAVE+sys.argv[2],'wb').write(e.save())
