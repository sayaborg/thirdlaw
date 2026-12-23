# ヴァルケン場面 17：飛ぶ弾の出る間を実機で見る（胸の部品を残したまま。検証 460 章）。使い方：python3 v17flybeat.py
import sys,struct; sys.path[:0]=['romtools']
from emu import Emu
e=Emu('v'); W=lambda m,a:struct.unpack_from('<h',m,a)[0]; U=lambda m,a:struct.unpack_from('<H',m,a)[0]; ram=lambda:bytes(e.ram()[0x7E0000]); wr=lambda a,v:e.data.memory.assign(0x7E0000+a,'<u2',v&0xFFFF)
e.load(open('assets/original/romdata/states/st_sc17_fight.bin','rb').read()); k=0; b=set(); t88=0
for f in range(2200):
    m=ram(); wr(0x14D4,400); wr(0x14EC,100); wr(0x14F0,100)
    if f==700: wr(0x16D4+0xA,-1)
    e.step((['A'] if f%16<3 else []) if W(m,0x1B7A) else []); m=ram()
    if W(m,0x88)!=t88: t88=W(m,0x88); print(f,'$88',t88,'芯の数え',W(m,0x169A+0x30),'胸の数え',W(m,0x15EC+0x30))
    n={s for s in range(0x1286,0x14CA,0x3A) if U(m,s)==0xDFA4}
    if n-b: print(f,'飛ぶ弾',[(W(m,s+0x22),W(m,s+0x26)) for s in n-b],'空き枠',sum(U(m,s)==0 for s in range(0x1286,0x14CA,0x3A)))
    b=n
