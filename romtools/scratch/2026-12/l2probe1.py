import sys,struct,json,numpy as np
sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
m=int(sys.argv[1]); x0=int(sys.argv[2]); x1=int(sys.argv[3]); YT=sys.argv[4]; step=int(sys.argv[5]); ymax=int(sys.argv[6])
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/'+(sys.argv[8] if len(sys.argv)>8 else 'l2_begin_m%d.st'%m),'rb').read()); e.run(1)
for k in range(400): e.step(['B'] if k%20<4 else [])
base=e.save()
def p16(a,v): e.poke8(a,(v>>8)&255); e.poke8(a+1,v&255)
def p32(a,v): p16(a,(v>>16)&0xFFFF); p16(a+2,v&0xFFFF)
out=[]
for x in range(x0,x1,step):
    ytop=int(eval(YT))
    e.load(base); e.run(1)
    p32(0x060189FC,x*16); p32(0x06018A00,ytop*16); p16(0x0601899C,0); p16(0x0601899E,0)
    last=None; same=0; y=None
    for t in range(420):
        p32(0x060189FC,x*16); p16(0x0601899C,0); p16(0x060189A8,700)
        e.step(['B'] if t%16<3 else [])
        y=((e.peek16(0x06018A00)<<16)|e.peek16(0x06018A02))//16
        if y==last: same+=1
        else: same=0
        last=y
        if same>=12 and t>20 and y!=ytop: break
        if y>ymax: break
    out.append((x,y,t)); 
    if len(out)%20==0: print(out[-20:],flush=True)
json.dump(out,open('/tmp/l2s/terr%d_%s.json'%(m,sys.argv[7]),'w')); print('done')
