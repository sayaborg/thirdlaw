# ヴァルケン ステージ2 の種類 28 の子の物を、自機の弾の所へ置き、弾で減り、倒すと得点が入るかを見る（検証 338 章）
import sys; sys.path.insert(0,'romtools')
from emu import Emu
e=Emu('v'); e.load(open('assets/original/romdata/states/st_s2_k28.bin','rb').read()); s=None; h0=None
def P(a,v): e.data.memory.assign(0x7E0000+a,'|u1',v&255); e.data.memory.assign(0x7E0000+a+1,'|u1',v>>8&255)
for t in range(300):
    e.step(['Y'] if t>30 else []); m=e.ram()[0x7E0000]; W=lambda a:m[a]|m[a+1]<<8
    if s is None: s=next((q for q in range(0x1578,0x17BC,0x3A) if W(q)==0xAEEE),None)
    if s is None: continue
    if W(s)!=0xAEEE: print('消えた f',t,'得点 %04X'%W(0x1F4)); break
    if W(s+10)!=h0: h0=W(s+10); print('f',t,'耐久',h0,'得点 %04X'%W(0x1F4))
    b=next((q for q in range(0x10F0,0x1286,0x3A) if W(q) and 0<W(q+0x22)<256),None)
    P(s+0x18,0); P(s+0x1A,0)
    if b: P(s+0x22,W(b+0x22)); P(s+0x26,W(b+0x26))
    elif W(s+0x22)>250 or W(s+0x22)<20: P(s+0x22,128)
