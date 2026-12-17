# 配置の種類 0x34（10 進 52。ひな形 $83:A004、処理 $82:B7E3、耐久 360）：横の速さ、爆弾（$82:B8E3）の出る f・数・耐久、上へ逃げる加速（検証 113）
import sys, os, struct, collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
D='/home/user/thirdlaw/assets/original/romdata/states/'
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
s16=lambda v:((v+0x8000)&0xFFFF)-0x8000
def v32(r,b,o): x=rd(r,b+o+2)<<16|rd(r,b+o); return (x-(1<<32) if x>=1<<31 else x)/65536
KEYS=(lambda f:['A'] if f%20<2 else ['RIGHT']) if len(sys.argv)>2 and sys.argv[2]=='walk' else (lambda f:['A'] if f%20<2 else [])
e=Emu('v'); N=int(sys.argv[1]); vx=collections.Counter(); bombs=collections.defaultdict(list); acc=collections.Counter(); hp=set(); bhp=set(); seen=collections.Counter(); bwait=collections.Counter()
for st in sorted(x for x in os.listdir(D) if x.startswith('st_sc07') and (len(sys.argv)<4 or x in sys.argv[3:])):
    e.load(open(D+st,'rb').read()); old=set()
    for f in range(N):
        e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
        r0=e.ram()[0x7e0000]; fl={b:v32(r0,b,0x1C) for b in range(0x600,0x1A00,2) if rd(r0,b+2)==0x8283 and rd(r0,b)==0xB7E3}
        e.step(KEYS(f)); r=e.ram()[0x7e0000]
        for b in fl:
            if rd(r,b)!=0xB7E3: continue
            seen[st]+=1; hp.add(rd(r,b+0x0A)); vx[round(v32(r,b,0x18),4)]+=1
            if rd(r,b+0x2A)&0x8000: acc[round(v32(r,b,0x1C)-fl[b],5)]+=1
        nb={b for b in range(0x600,0x1A00,2) if rd(r,b+2)==0x8283 and rd(r,b) in (0xB8E3,0xB8F0)}
        for b in nb-old:
            if rd(r,b)==0xB8E3: bombs[st].append(f); bhp.add(rd(r,b+0x0A)); bwait[rd(r,b+0x12)]+=1
        old=nb
print('flyer frames',dict(seen)); print('hp',sorted(hp)[:6],'vx',vx.most_common(4),'climb dvy',acc.most_common(3))
print('bomb hp',bhp,'wait',dict(bwait)); [print(k,v[:12]) for k,v in bombs.items()]
