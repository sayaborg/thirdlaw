import sys,struct,numpy as np
sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
st=sys.argv[1]; N=int(sys.argv[2]); lo=int(sys.argv[3],16); hi=int(sys.argv[4],16)
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/'+st,'rb').read()); e.run(1)
H=0x100000; prev=None; chg={}
def L(a): return (e.peek16(a)<<16)|e.peek16(a+2)
for t in range(N):
    e.poke8(0x060189A8,2); e.poke8(0x060189A9,0xBC)
    if t%4==0:
        for i in range(81,113):
            a=0x06018824+i*120
            if e.peek16(a)==0x060A and 0<e.peek16(a+0x1C)<31000: e.poke8(a+0x1C,0); e.poke8(a+0x1D,0)
    keys=['RIGHT']
    if t%8<4: keys.append('B')
    e.step(keys)
    r=np.frombuffer(e.ram(),dtype='<u2').astype('>u2').tobytes()[H+lo:H+hi]
    if prev is not None:
        for k in range(len(r)):
            if r[k]!=prev[k]: chg.setdefault(k,[]).append((t,prev[k],r[k]))
    prev=r
    if L(0x060189FC)>0x0FFFFFF0: print('ended at',t); break
for k,v in sorted(chg.items()):
    if len(v)<=6: print('%X'%(0x06000000+lo+k),[(t,'%02X>%02X'%(a,b)) for t,a,b in v])
