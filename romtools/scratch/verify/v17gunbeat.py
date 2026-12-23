# ヴァルケン場面 17：砲の撃つ間を、自機の置き場 4 つと状態 2 つで実機で見る（検証 460 章）。使い方：python3 v17gunbeat.py
import sys,struct; sys.path[:0]=['romtools']
from emu import Emu
e=Emu('v'); W=lambda m,a:struct.unpack_from('<h',m,a)[0]; U=lambda m,a:struct.unpack_from('<H',m,a)[0]; ram=lambda:bytes(e.ram()[0x7E0000]); wr=lambda a,v:e.data.memory.assign(0x7E0000+a,'<u2',v&0xFFFF)
for st in('st_sc17_fight','st_sc17_play'):
  for pos in((100,100),(100,60),(60,180),(200,60)):
    e.load(open('assets/original/romdata/states/%s.bin'%st,'rb').read()); p=None; o=[]; b=set()
    for f in range(700):
        m=ram(); wr(0x14D4,400); wr(0x14EC,pos[0]); wr(0x14F0,pos[1]); e.step((['A'] if f%16<3 else []) if W(m,0x1B7A) else []); m=ram()
        n={s for s in range(0x1286,0x14CA,0x3A) if U(m,s)==0xDF38}; new=n-b; b=n
        if new and f>5: o.append(f)
    s=0x16D4; print(st,pos,'カメラ',W(m,0x19CC),W(m,0x19CE),'発',o[:16],'砲の欄',[W(m,s+q) for q in(0x12,0x2A,0x2C,0x2E,0x30,0x32,0x34,0x36,0x38)])
