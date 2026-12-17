# 種類 52：止まる段の何 f 目に弾が出るか、弾の出る所（機体の位置からのずれ）（検証 113）
import sys, struct, collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
D='/home/user/thirdlaw/assets/original/romdata/states/'
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
s16=lambda v:((v+0x8000)&0xFFFF)-0x8000
e=Emu('v'); res=collections.Counter(); offs=collections.Counter()
for st in sys.argv[2:]:
    e.load(open(D+st,'rb').read()); start={}; prev={}; known=set()
    for f in range(int(sys.argv[1])):
        e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
        r0=e.ram()[0x7e0000]; pos={b:(s16(rd(r0,b+0x22)),s16(rd(r0,b+0x26)),rd(r0,b+0x0E)) for b in range(0x600,0x1A00,2) if rd(r0,b+2)==0x8283 and rd(r0,b) in (0xC217,0xC233)}
        before={b for b in range(0x600,0x1A00,2) if rd(r0,b+2)==0x8283 and rd(r0,b)==0xA550}
        e.step([]); r=e.ram()[0x7e0000]
        for b in pos:
            h=rd(r,b)
            if h==0xC233 and prev.get(b)!=0xC233: start[b]=f
            prev[b]=h
        new=[b for b in range(0x600,0x1A00,2) if rd(r,b+2)==0x8283 and rd(r,b)==0xA550 and b not in before]
        for n in new:
            sx,sy=s16(rd(r,n+0x22)),s16(rd(r,n+0x26))
            # いちばん近い種類 52 を撃った物とする
            b=min(pos,key=lambda b:abs(pos[b][0]-sx)+abs(pos[b][1]-sy)) if pos else None
            if b is None or b not in start: continue
            t=f-start[b]; res[t]+=1; vx=s16(rd(r,n+0x1A)); offs[(sx-pos[b][0], sy-pos[b][1], 'L' if pos[b][2]&0x4000 else 'R')]+=1
print('止まる段の f（0＝最初の止まる f）:',sorted(res.items())); print('弾の出る所（横,縦,向き）:',offs.most_common(6))
