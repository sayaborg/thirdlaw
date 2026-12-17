# E70F（目標へ一定の加速、離れる向きなら強い加速）で次の f の速さが決まる物を、全部の状態から探す（検証 105）
# 表は E70F を呼ぶ 13 か所が LDY で渡す 8 つ。物ごとに（処理）、どの表で横・縦とも当たるかを数える
import sys, os, struct, collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
D='/home/user/thirdlaw/assets/original/romdata/states/'
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
s16=lambda v:((v+0x8000)&0xFFFF)-0x8000
def v32(r,b,o): x=rd(r,b+o+2)<<16|rd(r,b+o); return (x-(1<<32) if x>=1<<31 else x)/65536
T={'8450':(0xE00,0x2800,0x1800,0x3000),'932A':(0xA00,0x2000,0x500,0x1000),'9B3A':(0xC00,0x1800,0x1800,0x3000),'9CC4':(0xC00,0x1800,0xF00,0x2800),
   'B0B4':(0x1800,0x3800,0x1800,0x6000),'BB05':(0x800,0x2000,0,0),'C09D':(0x900,0x2800,0x900,0x2800),'BF51':(0x500,0x1200,0x500,0x1800)}
def e70f(v,p,t,tw,aw):
    if p==t and 0<=v<1: return 0.0
    if p<t: return v+(aw if v<0 else tw)/65536
    return v-(aw if v>=0 else tw)/65536
def objs(r): return [b for b in range(0x600,0x1A00,2) if rd(r,b+2) in (0x8283,0x8483) and rd(r,b)>=0x8000]
e=Emu('v'); N=int(sys.argv[1]); tot=collections.Counter(); hit=collections.Counter(); where=collections.defaultdict(set)
for st in sorted(x for x in os.listdir(D) if x.startswith('st_')):
    e.load(open(D+st,'rb').read())
    for f in range(N):
        e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
        r0=e.ram()[0x7e0000]; bs={b:(rd(r0,b),v32(r0,b,0x18),v32(r0,b,0x1C),s16(rd(r0,b+0x22)),s16(rd(r0,b+0x26))) for b in objs(r0)}
        e.step([]); r=e.ram()[0x7e0000]
        for b,(h,vx,vy,x,y) in bs.items():
            if rd(r,b)!=h: continue
            nx,ny=v32(r,b,0x18),v32(r,b,0x1C)
            if nx==vx and ny==vy: continue
            tx,ty=s16(rd(r,b+0x36)),s16(rd(r,b+0x38)); k='%04X'%h; tot[k]+=1
            for name,(a,b2,c,d2) in T.items():
                if abs(nx-e70f(vx,x,tx,a,b2))<0.002 and abs(ny-e70f(vy,y,ty,c,d2))<0.002: hit[(k,name)]+=1; where[(k,name)].add(st[3:-4])
for (k,n) in sorted(hit,key=lambda q:-hit[q]):
    if hit[(k,n)]>=5 and hit[(k,n)]>=0.3*tot[k]: print(k,n,hit[(k,n)],'/',tot[k],sorted(where[(k,n)])[:6])
