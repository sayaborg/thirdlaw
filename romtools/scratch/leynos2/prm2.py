import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'; OT=0x06018824
e=Sat(); e.run(2); e.load(open(SAVE+sys.argv[1],'rb').read()); e.run(1)
L=lambda a: (e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v: v-65536 if v>=32768 else v
lo,hi=int(sys.argv[2]),int(sys.argv[3])
for n in range(lo,hi):
    b=OT+120*n
    if L(b+4)==0: continue
    print(n,'brain %08X move %08X'%(L(b),L(b+4)),'hp',e.peek16(b+28),'pos',s16(e.peek16(b+0x20))/16-1024, s16(e.peek16(b+0x22))/16-1024,'v',s16(e.peek16(b+0x10)),s16(e.peek16(b+0x12)))
print('FC48',e.peekL8(0x2FFC48) if hasattr(e,'peekL8') else '')
