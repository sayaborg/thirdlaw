import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'; OT=0x06018824
e=Sat(); e.run(2); e.load(open(SAVE+'l2_begin_m7.st','rb').read()); e.run(1)
L=lambda a: (e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v: v-65536 if v>=32768 else v
W=[106,107,112]; pb={}
for f in range(int(sys.argv[1])):
    e.poke8(0x060189A8,700>>8); e.poke8(0x060189A9,700&255)
    e.step([])
    for n in W:
        r10=OT+120*n-36; b=L(OT+120*n)
        if pb.get(n)!=b: print(f,n,'brain %08X'%b,'hp',e.peek16(OT+120*n+28),'anim',e.peek8(OT+120*n+8+2)); pb[n]=b
