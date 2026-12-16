import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'; OT=0x06018824
e=Sat(); e.run(2); e.load(open(SAVE+sys.argv[1],'rb').read()); e.run(1)
L=lambda a: (e.peek16(a)<<16)|e.peek16(a+2)
for n in range(81,113):
    b=OT+120*n
    if L(b+4)==0: continue
    r10=b-36
    print(n,'brain %08X move %08X gun %08X'%(L(b),L(b+4),L(r10+28)),'shots',e.peek8(r10+1),'type',e.peek8(r10+2),'wait',e.peek16(r10+22),'hp',e.peek16(b+8+20), 'r10+0',e.peek8(r10),'r10+3',e.peek8(r10+3))
