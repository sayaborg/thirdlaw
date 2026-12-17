# 種類 $3E の目標を遠くへ替えたときの x の速さ（検証 97）。自機の向き $14D8 を 128 f ごとに入れかえ、目標 x を 208 と 48 で行き来させる
import sys, struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
D='/home/user/thirdlaw/assets/original/romdata/states/'
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
def v32(r,b,o): x=rd(r,b+o+2)<<16|rd(r,b+o); return (x-(1<<32) if x>=1<<31 else x)/65536
e=Emu('v'); e.load(open(D+sys.argv[1],'rb').read()); vmax=0; log=[]
for f in range(int(sys.argv[2])):
    e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
    e.data.memory.assign(0x7E14D8,'<u2',0 if (f//128)%2 else 0x4000)
    e.step([]); r=e.ram()[0x7e0000]
    for b in range(0x0600,0x1A00,2):
        if rd(r,b)==0xBDAC and rd(r,b+2) in (0x8283,0x8483):
            vx=v32(r,b,0x18); vmax=max(vmax,abs(vx)); log.append((f,rd(r,b+0x22),rd(r,b+0x36),round(vx,3)))
print('vmax x',vmax,'frames',len(log))
for x in log[::16][:40]: print(x)
print([x[3] for x in log if 240<=x[0]<=300])
