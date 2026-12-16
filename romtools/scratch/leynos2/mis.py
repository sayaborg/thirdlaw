import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'; OT=0x06018824
e=Sat(); e.run(2); e.load(open(SAVE+'l2_m5_wave.st','rb').read()); e.run(1)
L=lambda a: (e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v: v-65536 if v>=32768 else v
for f in range(57): e.step([])
for f in range(200):
    e.step([])
    if f%3==0 or f<6:
        n=115; b=OT+120*n
        print(f, '%08X %08X'%(L(b),L(b+4)), 'v', s16(e.peek16(b+0x10)), s16(e.peek16(b+0x12)), 'pos', s16(e.peek16(b+0x20))/16-1024, s16(e.peek16(b+0x22))/16-1024, 'life', s16(e.peek16(b-36+24+36)) )
