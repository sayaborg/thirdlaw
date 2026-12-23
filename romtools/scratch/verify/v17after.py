# ヴァルケン場面 17：芯を倒したあとの、縦穴の上がる速さ（$19AC・$19AA）を実機で見る（検証 460 章）。使い方：python3 v17after.py
import sys,struct; sys.path[:0]=['romtools']
from emu import Emu
e=Emu('v'); W=lambda m,a:struct.unpack_from('<h',m,a)[0]; U=lambda m,a:struct.unpack_from('<H',m,a)[0]; ram=lambda:bytes(e.ram()[0x7E0000]); wr=lambda a,v:e.data.memory.assign(0x7E0000+a,'<u2',v&0xFFFF)
e.load(open('assets/original/romdata/states/st_sc17_play.bin','rb').read()); d=None; ex=set(); X=[]
for f in range(4000):
    m=ram(); wr(0x14D4,400); wr(0x14EC,60); wr(0x14F0,60)
    if f==300: wr(0x16D4+0xA,-1)
    if W(m,0x84)==1 and U(m,0x15EC)==0xDED7: wr(0x15EC+0xA,-1)
    if d is None and U(m,0x169A)==0xDDC9 and W(m,0x169A+0x2E)==4: wr(0x169A+0xA,-1); d=f
    e.step((['A'] if f%16<3 else []) if W(m,0x1B7A) else []); m=ram()
    v=W(m,0x19AC)+U(m,0x19AA)/65536
    if d is None and (f<5 or f%400==0): print(f,'上がる速さ',v)
    if d is not None:
        n=f-d
        if n%30==0: print('倒して',n,'上がる速さ %.3f'%v)
        if n>300: break
