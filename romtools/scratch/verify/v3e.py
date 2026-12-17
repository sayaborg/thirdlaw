# ステージ3 の種類 $3E（処理 $82:BDAC）の速さの変わり方を記録する（検証 95）
import sys, os, struct, collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
D='/home/user/thirdlaw/assets/original/romdata/states/'
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
def v32(r,b,o): x=rd(r,b+o+2)<<16|rd(r,b+o); return (x-(1<<32) if x>=1<<31 else x)/65536
e=Emu('v'); dvx=collections.Counter(); dvy=collections.Counter(); vmax=[0,0]; n=0; prev={}
for st in sorted(x for x in os.listdir(D) if x.startswith('st_s3')):
    e.load(open(D+st,'rb').read()); prev={}
    for f in range(int(sys.argv[1])):
        e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
        e.step([]); r=e.ram()[0x7e0000]
        for b in range(0x0600,0x1A00,2):
            if rd(r,b)==0xBDAC and rd(r,b+2) in (0x8283,0x8483):
                vx,vy=v32(r,b,0x18),v32(r,b,0x1C); n+=1
                vmax=[max(vmax[0],abs(vx)),max(vmax[1],abs(vy))]
                if b in prev: dvx[round(vx-prev[b][0],4)]+=1; dvy[round(vy-prev[b][1],4)]+=1
                prev[b]=(vx,vy)
        prev={b:v for b,v in prev.items() if rd(e.ram()[0x7e0000],b)==0xBDAC}
print('frames',n,'vmax',vmax); print('dvx',dvx.most_common(8)); print('dvy',dvy.most_common(8))
# 2 回目：撃つ間の数え ＋30 が 0 になって次の値を読んだフレームの ＋12（128 f の中の時刻）と、読んだ値・表の番地 ＋32
ev=[]
for st in sorted(x for x in os.listdir(D) if x.startswith('st_s3')):
    e.load(open(D+st,'rb').read()); p={}
    for f in range(int(sys.argv[1])):
        e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
        e.step([]); r=e.ram()[0x7e0000]
        for b in range(0x0600,0x1A00,2):
            if rd(r,b)==0xBDAC and rd(r,b+2) in (0x8283,0x8483):
                c30=rd(r,b+0x30)
                if b in p and c30>p[b]: ev.append((st,hex(b),'t12',(rd(r,b+0x12)-1)%128,'next',c30,'list',hex(rd(r,b+0x32))))
                p[b]=c30
for x in ev: print(*x)
