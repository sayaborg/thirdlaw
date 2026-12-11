import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_play_m5c_24000.st','rb').read()); e.run(1)
def L(a): return (e.peek16(a)<<16)|e.peek16(a+2)
for t in range(3000):
    e.poke8(0x060189A8,2); e.poke8(0x060189A9,0xBC); k=[]
    if t%8<4: k.append('B')
    if t%240<10: k.append('C')
    if 2000<t<4000: k.append('LEFT' if (t//300)%2 else 'RIGHT')
    e.step(k)
print('自機 x y', '%08X %08X'%(L(0x060189FC),L(0x06018A00)))
for n in range(81,113):
    a=0x06018824+n*120
    if e.peek16(a+4)==0x060A:
        print(n,' '.join('%08X'%L(a+i) for i in range(0,120,4)))
open('/home/claude/rom/saturn_save/l2_m5_wave.st','wb').write(e.save())
