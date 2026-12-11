import sys,struct,numpy as np
sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
st=sys.argv[1]; kill=int(sys.argv[2]); N=int(sys.argv[3])
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/'+st,'rb').read()); e.run(1)
def L(a): return (e.peek16(a)<<16)|e.peek16(a+2)
out=[]
for t in range(N):
    e.poke8(0x060189A8,2); e.poke8(0x060189A9,0xBC)
    if kill and t%4==0:
        for i in range(81,113):
            a=0x06018824+i*120
            if e.peek16(a)==0x060A and e.peek16(a+0x1C)>0 and e.peek16(a+0x1C)<20000: e.poke8(a+0x1C,0); e.poke8(a+0x1D,0)
    keys=['RIGHT']
    if t%8<4: keys.append('B')
    e.step(keys)
    if t%150==0:
        n=sum(1 for i in range(81,113) if e.peek16(0x06018824+i*120)==0x060A)
        out.append((t,L(0x060189FC)//16,[L(0x060202E0+k*4)//16-1024 for k in range(4)],n,'%02X'%e.peek8(0x06018A58),'%04X %04X'%(e.peek16(0x06060654+2),e.peek16(0x06060658+2))))
for o in out: print(o)
