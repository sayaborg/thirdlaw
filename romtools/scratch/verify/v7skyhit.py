# ヴァルケン場面 7 の始めの空：何も押さないで受ける傷の時計と量、切り離したあとに着く所（検証 472 章）。乱数を変えて 6 回。使い方：python3 v7skyhit.py
import sys,struct; sys.path[:0]=['romtools']
from emu import Emu
e=Emu('v'); S=lambda m,a: struct.unpack_from('<h',m,a)[0]
for r in range(6):
    e.load(open('assets/original/romdata/states/st_sc07_7.bin','rb').read()); hp=None; o=[]; n=0; seen=set()
    e.run(r*7) if r else None
    e.data.memory.assign(0x7E19E2,'<u2',(r*7919+1)&0xffff)
    land=None
    for f in range(2000):
        m=bytes(e.ram()[0x7E0000]); c=S(m,0x19C2); h=S(m,0x14FE)
        if hp is not None and h<hp: o.append('%d:%d'%(c,hp-h))
        hp=h
        if h<200: e.data.memory.assign(0x7E14D4,'<u2',256); 
        for b in range(0x600,0x1578,2):
            if m[b+2]==0x83 and m[b+3]==0x82 and S(m,b)&0xffff in(0xB8F0,0xB8C6): seen.add(b); n+=1
        p=S(m,0x14CA)&0xffff
        if c>1200 and p!=land: o.append('時計%d 処理%04X 地図(%d,%d)'%(c,p,S(m,0x14EC)+S(m,0x19CC),S(m,0x14F0)+S(m,0x19CE))); land=p
        e.step(['A'] if S(m,0x1B7A) and f%16<3 else [])
    print(r,' '.join(o)[:600],'終わり 地図',S(m,0x14EC)+S(m,0x19CC),'ミサイルの f',n)
