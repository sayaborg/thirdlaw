# ステージ2 のボスの岩 8 個（処理 $82:B1B4）の目標の点 ＋36・＋38 を、ボス（枠 $1748）からの差で記録する（検証 92）
import sys, struct, math, collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
D='/home/user/thirdlaw/assets/original/romdata/states/'
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]; s16=lambda v: v-65536 if v>=32768 else v
e=Emu('v'); e.load(open(D+'st_s2_bossarea.bin','rb').read()); out=collections.defaultdict(set); ring=[]
for f in range(int(sys.argv[1])):
    e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
    e.step([]); r=e.ram()[0x7e0000]; form=rd(r,0x177A); bx,by=s16(rd(r,0x1748+0x22)),s16(rd(r,0x1748+0x26))
    for b in range(0x0600,0x1A00,2):
        if rd(r,b)==0xB1B4 and rd(r,b+2) in (0x8283,0x8483):
            dx,dy=s16(rd(r,b+0x36))-bx,s16(rd(r,b+0x38))-by
            if form in (0x9E6E,0x9E8E): out[hex(form)].add((dx,dy))
            elif form==0x7A: ring.append((f,b,round(math.hypot(dx,dy),1),math.atan2(dy,dx)))
for k,v in out.items(): print(k,sorted(v))
rs=[x[2] for x in ring]; print('ring radius',min(rs),max(rs))
b0=ring[0][1]; a=[x for x in ring if x[1]==b0][:60]
da=[(a[i+1][3]-a[i][3])%(2*math.pi) for i in range(len(a)-1)]; print('ring deg/f',round(sum(da)/len(da)*180/math.pi,4))
import statistics
print('ring radius median',statistics.median(rs),'n',len(rs))
print('quantiles',statistics.quantiles(rs,n=10))
# 輪の角度はボスの ＋2A（256 で 1 周）。輪の段で 1 f にいくつ増えるか
e.load(open(D+'st_s2_bossarea.bin','rb').read()); inc=collections.Counter(); p=None
for f in range(int(sys.argv[1])):
    e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
    e.step([]); r=e.ram()[0x7e0000]; a=rd(r,0x1748+0x2A)
    if rd(r,0x177A)==0x7A and p is not None: inc[(a-p)&0xFFFF]+=1
    p=a
print('boss +2A per f in ring',inc)
