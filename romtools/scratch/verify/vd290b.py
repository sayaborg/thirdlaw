# 場面 5：母艦の印 $007E・$007A・$007C の動きと、残る機体（枠 $15B2）が E70F に入る時計（検証 103 の問い合わせ）
import sys, struct, collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
D='/home/user/thirdlaw/assets/original/romdata/states/'
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
s16=lambda v:((v+0x8000)&0xFFFF)-0x8000
e=Emu('v'); e.load(open(D+'st_s5_play.bin','rb').read()); last=None; first=None; prev7=None
for f in range(4000):
    e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
    e.step(['A'] if f%20<2 else []); r=e.ram()[0x7e0000]; c=rd(r,0x19C2)
    k=(rd(r,0x7E),s16(rd(r,0x7A)),s16(rd(r,0x7C)))
    cond=k[0]!=0 and k[2]>=0x90
    if c>=2300 and (k!=prev7 and (f%10==0 or cond!=last)): print(f,'clock',c,'7E,7A,7C',k,'cam',s16(rd(r,0x19CC)),s16(rd(r,0x19CE)),'obj',('%04X'%rd(r,0x15B2)),s16(rd(r,0x15B2+0x22)),s16(rd(r,0x15B2+0x26)),'cond',cond)
    if cond and first is None: first=(f,c)
    last=cond; prev7=k
    if rd(r,0x15B2)==0xD328: print('D328 at',f,c); break
print('first cond',first)
# 2 回目：去る 2 機の縦の位置と処理（消える直前）
e.load(open(D+'st_s5_play.bin','rb').read()); prev={}
for f in range(3200):
    e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
    e.step(['A'] if f%20<2 else []); r=e.ram()[0x7e0000]
    for b in (0x1578,0x15EC):
        h=rd(r,b); y=s16(rd(r,b+0x26))
        if b in prev and prev[b][0]!=0 and (h==0 or f%15==0) and prev[b][0] in (0xD330,0xD3C1) or (b in prev and h!=prev[b][0]): print(f,rd(r,0x19C2),hex(b),'%04X'%h,'y',y,'prev y',prev[b][1],'vy',s16(rd(r,b+0x1E)))
        prev[b]=(h,y)
