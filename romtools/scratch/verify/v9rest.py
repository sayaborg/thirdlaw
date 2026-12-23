# ヴァルケン場面 9 の浮く敵の、縦の位置の分布（検証 454 章。床のますの上の端は 208）。使い方：python3 v9rest.py st_sc09_late
import sys,struct,collections; sys.path[:0]=['romtools']
from emu import Emu
e=Emu('v'); e.load(open('assets/original/romdata/states/%s.bin'%sys.argv[1],'rb').read())
W=lambda m,a: struct.unpack_from('<h',m,a)[0]; U=lambda m,a: struct.unpack_from('<H',m,a)[0]
c=collections.Counter(); y0={}; mx={}
for f in range(3000):
    m=bytes(e.ram()[0x7E0000]); e.data.memory.assign(0x7E14D4,'<u2',400); e.step(['A'] if W(m,0x1B7A) and f%16<3 else [])
    for a in list(range(0x1578,0x17F7,0x3A)):
        h=U(m,a)
        if 0xCB30<=h<=0xCBBA:
            y=W(m,a+0x26)+W(m,0x19CE); c[(h,W(m,a+0x10),y)]+=1; mx[a]=max(mx.get(a,-999),y)
print('自機の縦',W(m,0x14F0)+W(m,0x19CE),c.most_common(12),mx)
