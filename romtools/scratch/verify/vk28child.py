# ヴァルケン ステージ2 の種類 28 が段 1 で出す子の物（ひな形 $83:9CCC、処理 $82:AEEE）を追う（検証 338 章）
# 使い方：python3 romtools/scratch/verify/vk28child.py [f 数] [耐久を負にする f（子が出てから。省くと触らない）]
import sys; sys.path.insert(0,'romtools')
from emu import Emu
e=Emu('v'); e.load(open('assets/original/romdata/states/st_s2_k28.bin','rb').read())
N=int(sys.argv[1]); K=int(sys.argv[2]) if len(sys.argv)>2 else None; born={}
for t in range(N):
    e.step([]); m=e.ram()[0x7E0000]; W=lambda a:m[a]|m[a+1]<<8; S=lambda a:(W(a)^0x8000)-0x8000
    for s in range(0x0600,0x1A00,2):
        if W(s)==0xAEEE and W(s+2)>>8==0x82 and s not in born: born[s]=t; print('出た f',t,'枠 %04X'%s,' '.join('%04X'%W(s+i) for i in range(0,0x40,2)))
    for s in list(born):
        a=t-born[s]
        if W(s)!=0xAEEE: print('消えた f',t,'出てから',a,'得点 %04X%04X'%(W(0x1F2),W(0x1F4)),'処理 %04X'%W(s)); del born[s]; continue
        if a%8==0 or a<4: print(t,a,'横',S(s+0x22),'縦',S(s+0x26),'速さ',(W(s+0x18)+65536*S(s+0x1A))/65536,(W(s+0x1C)+65536*S(s+0x1E))/65536,'耐久',S(s+0xA),'点 %X'%W(s+0xC),'自機',W(0x14EC),W(0x14F0),W(0x14D4),'得点 %04X'%W(0x1F4))
        if K is not None and a==K: e.data.memory.assign(0x7E0000+s+0xA,'|u1',0xFF); e.data.memory.assign(0x7E0000+s+0xB,'|u1',0xFF)
