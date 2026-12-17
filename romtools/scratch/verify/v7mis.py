# 場面 7 の飛ぶ敵（種類 52、$82:B880）が出す物（ひな形 $83:A462、処理 $82:B8B4 → B8C6、耐久 12）の動き（検証 107）
import sys, struct, collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
D='/home/user/thirdlaw/assets/original/romdata/states/'
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
s16=lambda v:((v+0x8000)&0xFFFF)-0x8000
def v32(r,b,o): x=rd(r,b+o+2)<<16|rd(r,b+o); return (x-(1<<32) if x>=1<<31 else x)/65536
e=Emu('v'); e.load(open(D+sys.argv[2],'rb').read()); dvx=collections.Counter(); life={}; first={}; mx=[0,0]
for f in range(int(sys.argv[1])):
    e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
    r0=e.ram()[0x7e0000]; bs={b:(rd(r0,b),v32(r0,b,0x18),v32(r0,b,0x1C)) for b in range(0x600,0x1A00,2) if rd(r0,b) in (0xB8B4,0xB8C6,0xB8AF) and rd(r0,b+2)==0x8283}
    e.step([]); r=e.ram()[0x7e0000]
    for b,(h,vx,vy) in bs.items():
        nh=rd(r,b); life.setdefault(b,[f,None,h]); 
        if nh!=h: first.setdefault((b,h,nh),f-life[b][0])
        if nh in (0xB8B4,0xB8C6,0xB8AF): dvx[('%04X'%nh,round(v32(r,b,0x18)-vx,4))]+=1; mx=[max(mx[0],abs(v32(r,b,0x18))),max(mx[1],abs(v32(r,b,0x1C)))]
print('dvx',dvx.most_common(8)); print('switch after f',{('%04X'%k[1],'%04X'%k[2]):v for k,v in first.items()}); print('vmax',mx)
