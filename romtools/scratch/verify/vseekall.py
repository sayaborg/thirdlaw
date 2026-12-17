# 寄せる式 $82:E6AF（v←(v+差/32)/2、縦横）で次の f の速さが決まる物を、全部の状態から探す（検証 102）
# 物ごとに、処理（＋0）・組（＋2A）を鍵にして、式が横・縦とも合った f を数える。目標（＋36・＋38）は f のあとの値
import sys, os, struct, collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
D='/home/user/thirdlaw/assets/original/romdata/states/'
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
s16=lambda v:((v+0x8000)&0xFFFF)-0x8000
def v32(r,b,o): x=rd(r,b+o+2)<<16|rd(r,b+o); return (x-(1<<32) if x>=1<<31 else x)/65536
def objs(r): return [b for b in range(0x600,0x1A00,2) if rd(r,b+2) in (0x8283,0x8483) and rd(r,b)>=0x8000]
e=Emu('v'); N=int(sys.argv[1]); tot=collections.Counter(); hit=collections.Counter(); where=collections.defaultdict(set)
for st in sorted(x for x in os.listdir(D) if x.startswith('st_')):
    e.load(open(D+st,'rb').read())
    for f in range(N):
        e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
        r0=e.ram()[0x7e0000]; bs={b:(rd(r0,b),v32(r0,b,0x18),v32(r0,b,0x1C),rd(r0,b+0x22),rd(r0,b+0x26)) for b in objs(r0)}
        e.step([]); r=e.ram()[0x7e0000]
        for b,(h,vx,vy,x,y) in bs.items():
            if rd(r,b)!=h or rd(r,b+2) not in (0x8283,0x8483): continue
            tx,ty=rd(r,b+0x36),rd(r,b+0x38); nx,ny=v32(r,b,0x18),v32(r,b,0x1C)
            if nx==vx and ny==vy: continue          # 動かない f は数えない
            k='%02X:%04X'%(rd(r,b+2)>>8,h); tot[k]+=1
            if abs(nx-(vx+s16(tx-x)/32)/2)<0.002 and abs(ny-(vy+s16(ty-y)/32)/2)<0.002: hit[k]+=1; where[k].add(st[3:-4])
for k in sorted(hit,key=lambda k:-hit[k]):
    if hit[k]>=3: print(k, hit[k],'/',tot[k], sorted(where[k])[:8])
