# ヴァルケン：敵の枠ごとに、処理の番地と「箱が空（$8026）か」が替わった f を並べる（検証 478 章）。使い方：python3 romtools/scratch/verify/vboxseq.py 状態 f数 キー [処理の始め,終わり]
import sys; sys.path[:0]=['romtools']
from emu import Emu; import struct
st,n,key,hs=sys.argv[1],int(sys.argv[2]),[k for k in sys.argv[3].split('+') if k!='-'],[int(x,16) for x in sys.argv[4].split(',')] if len(sys.argv)>4 else None
e=Emu('v'); e.load(open('assets/original/romdata/states/%s.bin'%st,'rb').read()); L={}
for f in range(n):
    m=bytes(e.ram()[0x7E0000]); H=lambda a:struct.unpack_from('<H',m,a)[0]; S=lambda a:struct.unpack_from('<h',m,a)[0]; e.data.memory.assign(0x7E14D4,'<u2',250)
    for b in range(0x1578,0x17BD,0x3A):
        if m[b+3]!=0x82 or (hs and not hs[0]<=H(b)<=hs[1]): continue
        t=(H(b),H(b+8)==0x8026)
        if L.get(b)!=t: print(f,'%X'%b,'%04X'%t[0],'箱 %04X'%H(b+8),'縦横',S(b+0x26),S(b+0x22),'耐久',S(b+10)); L[b]=t
    e.step((['A'] if f%16<3 else []) if H(0x1B7A) else key+(['Y'] if f%8<4 else []))
