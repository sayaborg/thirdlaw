import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_play_m5c_24000.st','rb').read()); e.run(1)
def L(a): return (e.peek16(a)<<16)|e.peek16(a+2)
last=None
for t in range(6000):
    e.poke8(0x060189A8,2); e.poke8(0x060189A9,0xBC)
    k=[]
    if t%8<4: k.append('B')
    if t%240<10: k.append('C')
    if 2000<t<4000: k.append('LEFT' if (t//300)%2 else 'RIGHT')
    e.step(k)
    if t%20==0:
        o=[]
        for n in range(81,113):
            a=0x06018824+n*120
            if e.peek16(a+4)==0x060A: o.append('%04X%04X/%d'%(e.peek16(a+4),e.peek16(a+6),e.peek16(a+0x1C)))
        cur=(e.peek8(0x06018A58),tuple(L(0x060202E0+k*4)//16-1024 for k in range(4)),tuple(o),'%08X'%L(0x0601882C+3*120-8+4))
        if cur!=last: print(t,'会話 %02X'%cur[0],'範囲',cur[1],'自機 x',L(0x060189FC)//16,'敵',cur[2][:4],flush=True); last=cur
e.img().save('/tmp/b5b.png')
