import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_play_m5c_24000.st','rb').read()); e.run(1)
print('敵の数', [hex(e.peek8(0x06032900+i)) for i in range(4)], '最後の敵の印', [hex(e.peek8(0x0602F9D0+i)) for i in range(4)])
al=[]
for n in range(81,113):
    a=0x06018824+n*120
    if e.peek16(a+4)==0x060A: al.append('%d:%04X%04X/%d(%d,%d)'%(n,e.peek16(a+4),e.peek16(a+6),e.peek16(a+0x1C),(e.peek16(a+0x20)-0x4000)//16,(e.peek16(a+0x22)-0x4000)//16))
print(al)
al=[]
for n in range(0,160):
    a=0x06018824+n*120
    h=(e.peek16(a+4)<<16)|e.peek16(a+6)
    if h: al.append('%d:%08X/%d(%d,%d)'%(n,h,e.peek16(a+0x1C),(e.peek16(a+0x20)-0x4000)//16,(e.peek16(a+0x22)-0x4000)//16))
print(al)
x=((e.peek16(0x060189FC)<<16)|e.peek16(0x060189FE))//16; print('自機 x',x,'範囲',[(((e.peek16(0x060202E0+k*4)<<16)|e.peek16(0x060202E2+k*4))//16-1024) for k in range(4)])
