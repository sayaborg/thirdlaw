# 種類 52（ひな形 $83:AC7F、組 $83:AC9A、処理 $82:C217 歩く ↔ $82:C233 止まって撃つ）：段の長さ、歩く速さ、弾（ひな形 $83:9281）の速さ・傷・間（検証 112）
import sys, struct, collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
D='/home/user/thirdlaw/assets/original/romdata/states/'
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
s16=lambda v:((v+0x8000)&0xFFFF)-0x8000
def v32(r,b,o): x=rd(r,b+o+2)<<16|rd(r,b+o); return (x-(1<<32) if x>=1<<31 else x)/65536
e=Emu('v'); seg=collections.Counter(); vx=collections.Counter(); shots=[]; 
for st in sys.argv[2:]:
    e.load(open(D+st,'rb').read()); since={}; prevh={}; known=set()
    for f in range(int(sys.argv[1])):
        e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1); e.step([]); r=e.ram()[0x7e0000]
        for b in range(0x600,0x1A00,2):
            if rd(r,b+2)!=0x8283: continue
            h=rd(r,b)
            if h in (0xC217,0xC233,0xC204):
                if prevh.get(b)!=h:
                    if b in prevh and prevh[b] in (0xC217,0xC233): seg[('%04X'%prevh[b],f-since[b])]+=1
                    since[b]=f; prevh[b]=h
                if h==0xC217: vx[round(abs(v32(r,b,0x18)),3)]+=1
            if h in (0x0000,): continue
            if rd(r,b+0x2A)==0 and b not in known and h not in (0xC217,0xC233,0xC204) and rd(r,b+0x0A)==8 and 0<abs(v32(r,b,0x18))+abs(v32(r,b,0x1C)):
                known.add(b); shots.append((st[3:-4],f,'%04X'%h,round(v32(r,b,0x18),3),round(v32(r,b,0x1C),3),round((v32(r,b,0x18)**2+v32(r,b,0x1C)**2)**.5,3)))
        known={k for k in known if rd(r,k)!=0}
print('segments',sorted(seg.items())[:12]); print('walk |vx|',vx.most_common(6)); print('shots',shots[:12])
