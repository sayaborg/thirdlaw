import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'; OT=0x06018824
e=Sat(); e.run(2); e.load(open(SAVE+sys.argv[1],'rb').read()); e.run(1)
L=lambda a: (e.peek16(a)<<16)|e.peek16(a+2)
for n in range(81,113):
    b=OT+120*n
    if L(b+4)!=int(sys.argv[2],16): continue
    r10=b-36; print(n,'%08X'%L(b),'fire %08X'%L(r10+24), [e.peek16(r10+k) for k in range(0,24,2)])
