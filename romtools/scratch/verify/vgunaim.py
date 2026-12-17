# ステージ1 の最後の敵の砲台：砲の向き ＋2A の回り方と、弾（$A531）の速さ（検証 150）
import sys, struct, math, collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
D='/home/user/thirdlaw/assets/original/romdata/states/'
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
s16=lambda v:((v+0x8000)&0xFFFF)-0x8000
def v32(r,b,o): x=rd(r,b+o+2)<<16|rd(r,b+o); return (x-(1<<32) if x>=1<<31 else x)/65536
e=Emu('v'); e.load(open(D+'st_boss_real.bin','rb').read()); prev=set(); last={}; d=collections.Counter(); far=collections.Counter()
G=(0x1578,0x15B2)
for f in range(1,1500):
    e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
    e.step([] if f<500 else (['LEFT'] if (f//200)%2 else ['RIGHT'])); r=e.ram()[0x7e0000]
    px,py=s16(rd(r,0x14CA+0x22)),s16(rd(r,0x14CA+0x26))
    for g in G:
        a=rd(r,g+0x2A)&0xFF
        if g in last: d[(a-last[g]+128)%256-128]+=1
        last[g]=a
        # 自機への向き（256 等分、こちらの式）との差
        gx,gy=s16(rd(r,g+0x22)),s16(rd(r,g+0x26)); t=(math.atan2(py-gy,px-gx)/(2*math.pi)*256)%256
        far[min(abs(((a-64-t)+128)%256-128)//8*8,64)]+=1   # 弾の向き＝＋2A − 64（実）
    now={b for b in range(0x600,0x1A00,2) if rd(r,b)==0xA531}
    for b in sorted(now-prev):
        vx,vy=v32(r,b,0x18),v32(r,b,0x1C); g=min(G,key=lambda g:abs(rd(r,g+0x12)&0xFF))
        print(f,'shot',hex(b),'v',round(vx,4),round(vy,4),'|v|',round(math.hypot(vx,vy),4),'ang256',round(math.atan2(vy,vx)/(2*math.pi)*256%256,1),'gun2A',[rd(r,g2+0x2A)&0xFF for g2 in G],'2C',[rd(r,g2+0x2C) for g2 in G])
    prev=now
print('2A step per f',dict(d)); print('|2A - 向き| の分布(8 刻み)',sorted(far.items()))
