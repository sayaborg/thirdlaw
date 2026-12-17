# ヴァルケン ステージ2 のボス（処理 $82:B060）の目標の点 ＋36・＋38 を、自機の位置（$14EC・$14F0）と比べる（検証 90）
import sys, struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
D='/home/user/thirdlaw/assets/original/romdata/states/'
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]; s16=lambda v: v-65536 if v>=32768 else v
e=Emu('v'); e.load(open(D+sys.argv[1],'rb').read()); prev=None; n={'A65A':[0,0],'A66B':[0,0]}
for f in range(int(sys.argv[2])):
    e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
    r0=e.ram()[0x7e0000]; px,py=s16(rd(r0,0x14EC)),s16(rd(r0,0x14F0))
    e.step([]); r=e.ram()[0x7e0000]
    for b in range(0x0600,0x1A00,2):
        if rd(r,b)==0xB060 and rd(r,b+2) in (0x8283,0x8483):
            st='%04X'%rd(r,b+0x28); clk=rd(r,0x19C2)-1; t=(s16(rd(r,b+0x36)),s16(rd(r,b+0x38)))
            if st in n and clk%(64 if st=='A65A' else 32)==0:
                dx,dy=t[0]-px,t[1]-py
                okx=(dx==152) if st=='A65A' else (232<=dx<=296)
                oky=-65<=dy<=64
                ch=t!=prev; n[st][0]+=1; n[st][1]+=okx and oky
                print(f,st,'clk',clk,'player',px,py,'target',t,'dx',dx,'dy',dy,'changed' if ch else 'kept(外)', 'ok' if okx and oky else '')
            prev=t
print(n)
