# ステージ2 のボス（枠 $1748）：(1) 向かう点へ寄る速さが岩と同じ式 v←(v＋差/32)/2（$82:E6AB→E6AF）か、
# (2) 輪の段（＋10＝$A6F5）で岩の向かう点のボスからの向き と 表 $83:9EAE の角度＋ボスの ＋2A の関係（検証 153）
import sys, struct, math, collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
s16=lambda v:((v+0x8000)&0xFFFF)-0x8000
def v32(r,b,o): x=rd(r,b+o+2)<<16|rd(r,b+o); return (x-(1<<32) if x>=1<<31 else x)/65536
rom=open('/home/claude/rom/valken/Juusou Kihei Valken (Japan).sfc','rb').read()
tbl=[(rom[3*0x8000+0x1EAE+4*j], rom[3*0x8000+0x1EAE+4*j+2]) for j in range(8)]   # (角度, 半径)
print('表 $83:9EAE（角度, 半径）',tbl)
e=Emu('v'); e.load(open('/home/user/thirdlaw/assets/original/romdata/states/st_s2_bossarea.bin','rb').read())
B=0x1748; ok=collections.Counter(); dang=collections.Counter(); S=[0x1578+0x3A*k for k in range(8)]
for f in range(2400):
    e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
    r0=e.ram()[0x7e0000]; vx,vy=v32(r0,B,0x18),v32(r0,B,0x1C); x,y=s16(rd(r0,B+0x22)),s16(rd(r0,B+0x26)); tx,ty=s16(rd(r0,B+0x36)),s16(rd(r0,B+0x38))
    e.step([]); r=e.ram()[0x7e0000]
    nvx,nvy=v32(r,B,0x18),v32(r,B,0x1C)
    px=(vx+(tx-x)/32)/2; py=(vy+(ty-y)/32)/2
    ok[(abs(nvx-px)<0.01, abs(nvy-py)<0.01)]+=1
    if rd(r,B+0x10)==0xA6F5:
        a=rd(r,B+0x2A)&0xFF; bx,by=s16(rd(r,B+0x22)),s16(rd(r,B+0x26))
        for j,s in enumerate(S):
            if rd(r,s)!=0xB1B4: continue
            dx,dy=s16(rd(r,s+0x36))-bx,s16(rd(r,s+0x38))-by
            if abs(dx)+abs(dy)<20: continue
            g=math.atan2(dy,dx)/(2*math.pi)*256   # 右 0・下向き正
            dang[round(((g-(tbl[j][0]+a))+128)%256-128)]+=1
print('ボスの速さの式（横, 縦）当たり',dict(ok))
print('岩の向き −（表の角度＋＋2A）',sorted(dang.items()))
