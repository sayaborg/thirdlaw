# ヴァルケン場面 7 の終わり：自機がやられる点は、シャトルの打ち上げの前と後で同じか（検証 459 章）。使い方：python3 vsiloedge.py
import sys,struct; sys.path[:0]=['romtools']
from emu import Emu
e=Emu('v'); W=lambda m,a:struct.unpack_from('<h',m,a)[0]; ram=lambda:bytes(e.ram()[0x7E0000]); wr=lambda a,v:e.data.memory.assign(0x7E0000+a,'<u2',v&0xFFFF)
e.load(open('assets/original/romdata/states/st_sc07_silo.bin','rb').read())
for f in range(1000):
    m=ram(); wr(0x14D4,400); talk=W(m,0x1B7A)
    if not talk and f in(170,240,300,340,380,600,640,700,900):
        st=e.save(); r=[]
        for x,y in((14,190),(14,120),(0,120),(0,60),(100,190),(42,190),(60,200),(120,215)):
            e.load(st); wr(0x14EC,x); wr(0x14F0,y)
            for i in range(4): e.step([])
            q=ram(); r.append((x,y,W(q,0x14D4)))
        e.load(st); print('f',f,'カメラ',W(m,0x19CC),'%04X'%(W(m,0x17BC)&0xFFFF),r)
    e.step((['A'] if f%16<3 else []) if talk else ['RIGHT'])
