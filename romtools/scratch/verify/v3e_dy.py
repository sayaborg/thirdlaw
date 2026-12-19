# 種類 $3E の縦の速度の −0.1875 の変わりが、どんな時に出るか（検証 283）
import sys, os, struct, collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
D='/home/user/thirdlaw/assets/original/romdata/states/'
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
s16=lambda v: v-65536 if v>=32768 else v
def v32(r,b,o): x=rd(r,b+o+2)<<16|rd(r,b+o); return (x-(1<<32) if x>=1<<31 else x)/65536
e=Emu('v'); C=collections.Counter(); ex=[]
for st in sorted(x for x in os.listdir(D) if x.startswith('st_s3')):
    e.load(open(D+st,'rb').read()); p={}
    for f in range(int(sys.argv[1])):
        e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
        e.step([]); r=e.ram()[0x7e0000]; q={}
        for b in range(0x0600,0x1A00,2):
            if rd(r,b)==0xBDAC and rd(r,b+2) in (0x8283,0x8483):
                vy=v32(r,b,0x1C); y=s16(rd(r,b+0x26)); ty=s16(rd(r,b+0x38)); q[b]=(vy,y,ty)
                if b in p:
                    d=round(vy-p[b][0],4); pvy,py,pty=p[b]
                    key=(d, 'y==ty' if py==pty else ('y<ty' if py<pty else 'y>ty'), 'int0' if int(pvy)==0 and pvy>=0 else ('neg' if pvy<0 else 'pos'))
                    C[key]+=1
                    if d==-0.1875 and len(ex)<12: ex.append((st,f,hex(b),pvy,py,pty,vy,y))
        p=q
for k,v in sorted(C.items(),key=lambda t:-t[1]): print(v,k)
for x in ex: print(*x)
